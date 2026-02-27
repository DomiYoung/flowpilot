-- Phase 1: 扩展表结构以承接代理运行数据

-- 扩展 proxy_requests 表
ALTER TABLE proxy_requests ADD COLUMN backend TEXT;
ALTER TABLE proxy_requests ADD COLUMN route_type TEXT;
ALTER TABLE proxy_requests ADD COLUMN reason TEXT;
ALTER TABLE proxy_requests ADD COLUMN tool_names TEXT;
ALTER TABLE proxy_requests ADD COLUMN ttfb_ms INTEGER DEFAULT 0;
ALTER TABLE proxy_requests ADD COLUMN success INTEGER DEFAULT 1;
ALTER TABLE proxy_requests ADD COLUMN stream INTEGER DEFAULT 0;
ALTER TABLE proxy_requests ADD COLUMN cache_write_tokens INTEGER DEFAULT 0;
ALTER TABLE proxy_requests ADD COLUMN cache_read_tokens INTEGER DEFAULT 0;
ALTER TABLE proxy_requests ADD COLUMN cost_usd REAL DEFAULT 0;
ALTER TABLE proxy_requests ADD COLUMN request_id TEXT;
ALTER TABLE proxy_requests ADD COLUMN actual_model TEXT;
ALTER TABLE proxy_requests ADD COLUMN task_type TEXT DEFAULT 'default';
ALTER TABLE proxy_requests ADD COLUMN requested_at TEXT;

-- 扩展 accounts 表
ALTER TABLE accounts ADD COLUMN tags TEXT DEFAULT '[]';
ALTER TABLE accounts ADD COLUMN failure_count INTEGER DEFAULT 0;
ALTER TABLE accounts ADD COLUMN priority INTEGER DEFAULT 100;

-- 新建 sessions 表
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL UNIQUE,
  project TEXT NOT NULL,
  slug TEXT,
  model TEXT,
  total_input_tokens INTEGER DEFAULT 0,
  total_output_tokens INTEGER DEFAULT 0,
  total_cache_write_tokens INTEGER DEFAULT 0,
  total_cache_read_tokens INTEGER DEFAULT 0,
  total_cost_usd REAL DEFAULT 0,
  message_count INTEGER DEFAULT 0,
  start_ts TEXT,
  end_ts TEXT,
  version TEXT,
  imported_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_session_id ON sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_sessions_project ON sessions(project);
CREATE INDEX IF NOT EXISTS idx_proxy_requests_backend ON proxy_requests(backend);
CREATE INDEX IF NOT EXISTS idx_proxy_requests_request_id ON proxy_requests(request_id);
CREATE INDEX IF NOT EXISTS idx_proxy_requests_requested_at ON proxy_requests(requested_at);
