mod sidecar;

use sidecar::{get_proxy_status, start_proxy, stop_proxy, SidecarState};
use tauri_plugin_sql::{Migration, MigrationKind};

#[tauri::command]
fn greet(name: &str) -> String {
  format!("Hello, {}! You've been greeted from Rust!", name)
}

pub fn run() {
  tauri::Builder::default()
    .manage(SidecarState::default())
    .plugin(tauri_plugin_notification::init())
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .plugin(tauri_plugin_shell::init())
    .plugin(
      tauri_plugin_sql::Builder::default()
        .add_migrations(
          "sqlite:flowpilot.db",
          vec![
            Migration {
              version: 1,
              description: "initial",
              sql: include_str!("../migrations/001_initial.sql"),
              kind: MigrationKind::Up,
            },
            Migration {
              version: 2,
              description: "add_provider",
              sql: include_str!("../migrations/002_add_provider.sql"),
              kind: MigrationKind::Up,
            },
            Migration {
              version: 3,
              description: "proxy_metrics_schema",
              sql: include_str!("../migrations/003_proxy_metrics_schema.sql"),
              kind: MigrationKind::Up,
            },
            Migration {
              version: 4,
              description: "request_details",
              sql: include_str!("../migrations/004_request_details.sql"),
              kind: MigrationKind::Up,
            },
            Migration {
              version: 5,
              description: "account_mode_models",
              sql: include_str!("../migrations/005_account_mode_models.sql"),
              kind: MigrationKind::Up,
            },
          ],
        )
        .build(),
    )
    .invoke_handler(tauri::generate_handler![greet, get_proxy_status, start_proxy, stop_proxy])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
