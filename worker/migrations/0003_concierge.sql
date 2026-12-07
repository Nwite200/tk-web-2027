-- TK AI Concierge — knowledge, conversations and human handovers.
-- The local demo currently stores this data in the browser. This schema is the
-- production persistence model for the secure Worker API.

CREATE TABLE IF NOT EXISTS knowledge_entries (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT '[]',
  url TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1,
  source TEXT,
  service_key TEXT,
  industry_slug TEXT,
  updated_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS concierge_config (
  id TEXT PRIMARY KEY DEFAULT 'default',
  enabled INTEGER NOT NULL DEFAULT 1,
  greeting TEXT,
  greeting_delay_seconds INTEGER NOT NULL DEFAULT 5,
  business_start TEXT NOT NULL DEFAULT '09:00',
  business_end TEXT NOT NULL DEFAULT '18:00',
  timezone TEXT NOT NULL DEFAULT 'Africa/Lagos',
  business_days TEXT NOT NULL DEFAULT '[1,2,3,4,5]',
  lead_capture_enabled INTEGER NOT NULL DEFAULT 1,
  handover_enabled INTEGER NOT NULL DEFAULT 1,
  support_enabled INTEGER NOT NULL DEFAULT 1,
  scheduling_enabled INTEGER NOT NULL DEFAULT 1,
  calendar_configured INTEGER NOT NULL DEFAULT 0,
  provider_configured INTEGER NOT NULL DEFAULT 0,
  provider_mode TEXT NOT NULL DEFAULT 'grounded-local',
  max_messages_per_conversation INTEGER NOT NULL DEFAULT 80,
  retention_days INTEGER NOT NULL DEFAULT 180,
  show_sources INTEGER NOT NULL DEFAULT 1,
  escalation_triggers TEXT NOT NULL DEFAULT '[]',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS concierge_conversations (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  visitor_ref TEXT NOT NULL,
  page TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  facts_json TEXT NOT NULL DEFAULT '{}',
  summary TEXT,
  score INTEGER,
  classification TEXT,
  lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL,
  handover_id TEXT,
  support_request_id TEXT,
  feedback TEXT,
  reviewed INTEGER NOT NULL DEFAULT 0,
  unanswered INTEGER NOT NULL DEFAULT 0,
  provider TEXT NOT NULL DEFAULT 'grounded-local',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS concierge_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES concierge_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  sources_json TEXT,
  action TEXT,
  intent TEXT,
  low_confidence INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS concierge_handovers (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES concierge_conversations(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  urgency TEXT NOT NULL DEFAULT 'normal',
  department TEXT NOT NULL DEFAULT 'general',
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  summary TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  assigned_to TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_knowledge_active ON knowledge_entries(active, type);
CREATE INDEX IF NOT EXISTS idx_knowledge_updated ON knowledge_entries(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_session ON concierge_conversations(session_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_status ON concierge_conversations(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON concierge_messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_handovers_status ON concierge_handovers(status, created_at DESC);

CREATE TABLE IF NOT EXISTS knowledge_versions (
  id TEXT NOT NULL,
  version INTEGER NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT '[]',
  url TEXT,
  service_key TEXT,
  industry_slug TEXT,
  source TEXT,
  updated_by TEXT,
  archived_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (id, version)
);
