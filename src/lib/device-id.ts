const DEVICE_ID_STORAGE_KEY = "flowpilot-device-id";

function detectPlatform(): "macos" | "windows" | "linux" {
  const ua = navigator.userAgent.toLowerCase();

  if (ua.includes("mac")) {
    return "macos";
  }

  if (ua.includes("win")) {
    return "windows";
  }

  return "linux";
}

function shortUuid(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 8);
}

export function generateDeviceId(): string {
  return `${detectPlatform()}-${shortUuid()}`;
}

export function getDeviceId(): string {
  const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
  if (existing) {
    return existing;
  }

  const next = generateDeviceId();
  localStorage.setItem(DEVICE_ID_STORAGE_KEY, next);
  return next;
}
