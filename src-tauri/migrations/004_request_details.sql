-- 新建 request_details 表
CREATE TABLE IF NOT EXISTS request_details (
  request_id INTEGER PRIMARY KEY,
  request_body TEXT,
  response_body TEXT,
  request_headers TEXT,
  response_headers TEXT,
  task_type TEXT,
  backend_url TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_details_created_at ON request_details(created_at);

-- 新建 request_attempts 表
CREATE TABLE IF NOT EXISTS request_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL,
  attempt_order INTEGER NOT NULL,
  backend_name TEXT NOT NULL,
  backend_url TEXT NOT NULL,
  status_code INTEGER,
  latency_ms INTEGER,
  error_body TEXT,
  success INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_attempts_request_id ON request_attempts(request_id);
