use serde::Serialize;
use std::net::TcpListener;
use std::process::{Child, Command};
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};

const DEFAULT_PORT: u16 = 18765;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProxyStatus {
    pub running: bool,
    pub port: u16,
    pub mode: String,
    pub message: String,
}

pub struct SidecarState {
    pub child: Mutex<Option<Child>>,
    pub port: Mutex<u16>,
}

impl Default for SidecarState {
    fn default() -> Self {
        Self {
            child: Mutex::new(None),
            port: Mutex::new(DEFAULT_PORT),
        }
    }
}

/// Resolve the SQLite database path used by tauri-plugin-sql.
/// The plugin resolves "sqlite:flowpilot.db" to `<app_data_dir>/flowpilot.db`.
fn resolve_db_path(app: &AppHandle) -> Result<String, String> {
    let data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?;
    let db_path = data_dir.join("flowpilot.db");
    db_path
        .to_str()
        .map(|s| s.to_string())
        .ok_or_else(|| "DB path contains invalid UTF-8".to_string())
}

/// Find the project root's src-proxy/server.ts relative to the Tauri resource dir.
/// In dev mode we walk up from the binary to the project root.
fn resolve_server_script(app: &AppHandle) -> Result<String, String> {
    // In dev mode, the binary is at src-tauri/target/debug/flowpilot
    // In production, we bundle src-proxy alongside the binary via tauri resources.
    // Try resource dir first (production), then fall back to project root (dev).
    if let Ok(resource_dir) = app.path().resource_dir() {
        let prod_path = resource_dir.join("src-proxy").join("server.ts");
        if prod_path.exists() {
            return prod_path
                .to_str()
                .map(|s| s.to_string())
                .ok_or_else(|| "Server script path contains invalid UTF-8".to_string());
        }
    }

    // Dev mode: walk up from the executable to find project root
    if let Ok(exe) = std::env::current_exe() {
        // exe is typically at src-tauri/target/debug/flowpilot
        let mut dir = exe.parent().map(|p| p.to_path_buf());
        for _ in 0..5 {
            if let Some(ref d) = dir {
                let candidate = d.join("src-proxy").join("server.ts");
                if candidate.exists() {
                    return candidate
                        .to_str()
                        .map(|s| s.to_string())
                        .ok_or_else(|| "Path invalid UTF-8".to_string());
                }
                dir = d.parent().map(|p| p.to_path_buf());
            }
        }
    }

    // Last resort: current working directory
    let cwd_path = std::env::current_dir()
        .map_err(|e| format!("Cannot get cwd: {e}"))?
        .join("src-proxy")
        .join("server.ts");
    if cwd_path.exists() {
        return cwd_path
            .to_str()
            .map(|s| s.to_string())
            .ok_or_else(|| "Path invalid UTF-8".to_string());
    }

    Err("Cannot find src-proxy/server.ts".to_string())
}

fn is_running(state: &SidecarState) -> bool {
    let mut child_lock = state.child.lock().expect("sidecar child lock");
    if let Some(ref mut child) = *child_lock {
        // try_wait returns Ok(Some(_)) if exited, Ok(None) if still running
        match child.try_wait() {
            Ok(Some(_)) => {
                // Process has exited
                *child_lock = None;
                false
            }
            Ok(None) => true,
            Err(_) => {
                *child_lock = None;
                false
            }
        }
    } else {
        false
    }
}

fn is_port_available(port: u16) -> bool {
    TcpListener::bind(("127.0.0.1", port)).is_ok()
}

#[tauri::command]
pub fn get_proxy_status(state: State<'_, SidecarState>) -> ProxyStatus {
    let running = is_running(&state);
    let port = *state.port.lock().expect("port lock");
    ProxyStatus {
        running,
        port,
        mode: "bun-sidecar".to_string(),
        message: if running {
            format!("Proxy running on port {port}")
        } else {
            "Proxy stopped".to_string()
        },
    }
}

#[tauri::command]
pub fn start_proxy(
    app: AppHandle,
    state: State<'_, SidecarState>,
) -> Result<ProxyStatus, String> {
    // Already running?
    if is_running(&state) {
        let port = *state.port.lock().expect("port lock");
        return Ok(ProxyStatus {
            running: true,
            port,
            mode: "bun-sidecar".to_string(),
            message: format!("Proxy already running on port {port}"),
        });
    }

    let db_path = resolve_db_path(&app)?;
    let server_script = resolve_server_script(&app)?;
    let preferred_port = *state.port.lock().expect("port lock");
    if !is_port_available(preferred_port) {
        return Err(format!(
            "Port {preferred_port} is already in use. Please stop the existing process before starting FlowPilot proxy."
        ));
    }

    let child = Command::new("bun")
        .arg("run")
        .arg(&server_script)
        .arg("--db")
        .arg(&db_path)
        .arg("--port")
        .arg(preferred_port.to_string())
        .spawn()
        .map_err(|e| format!("Failed to start bun sidecar: {e}"))?;

    *state.child.lock().expect("sidecar child lock") = Some(child);

    Ok(ProxyStatus {
        running: true,
        port: preferred_port,
        mode: "bun-sidecar".to_string(),
        message: format!("Proxy started on port {preferred_port}"),
    })
}

#[tauri::command]
pub fn stop_proxy(state: State<'_, SidecarState>) -> ProxyStatus {
    let mut child_lock = state.child.lock().expect("sidecar child lock");
    if let Some(ref mut child) = *child_lock {
        let _ = child.kill();
        let _ = child.wait();
    }
    *child_lock = None;

    let port = *state.port.lock().expect("port lock");
    ProxyStatus {
        running: false,
        port,
        mode: "bun-sidecar".to_string(),
        message: "Proxy stopped".to_string(),
    }
}
