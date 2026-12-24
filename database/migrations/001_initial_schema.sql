-- Privacy Protector — PostgreSQL / Supabase Compatible Migration Schema
-- Copyright (c) Deswartha Group — Your Privacy, Our Priority.
-- Enforces strict foreign keys, constraints, indexes, and Row Level Security (RLS).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_uid TEXT NOT NULL UNIQUE,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(32) DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(120) NOT NULL,
  photo_url TEXT DEFAULT '',
  language VARCHAR(2) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'id')),
  theme VARCHAR(5) NOT NULL DEFAULT 'dark' CHECK (theme IN ('light', 'dark')),
  auto_lock_minutes INTEGER NOT NULL DEFAULT 15 CHECK (auto_lock_minutes BETWEEN 1 AND 120),
  clipboard_clear_seconds INTEGER NOT NULL DEFAULT 30 CHECK (clipboard_clear_seconds BETWEEN 5 AND 300),
  notify_new_login BOOLEAN NOT NULL DEFAULT TRUE,
  notify_security_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  notify_backup_reminder BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_security (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  kdf_algorithm VARCHAR(20) NOT NULL DEFAULT 'argon2id',
  kdf_salt TEXT NOT NULL,
  kdf_memory INTEGER NOT NULL DEFAULT 32768,
  kdf_iterations INTEGER NOT NULL DEFAULT 3,
  kdf_parallelism INTEGER NOT NULL DEFAULT 1,
  wrapped_dek_ciphertext TEXT NOT NULL,
  wrapped_dek_iv TEXT NOT NULL,
  recovery_wrapped_dek_ciphertext TEXT NOT NULL,
  recovery_wrapped_dek_iv TEXT NOT NULL,
  recovery_key_hint VARCHAR(64) NOT NULL,
  recovery_key_hash VARCHAR(128) NOT NULL,
  pin_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  pin_salt TEXT DEFAULT '',
  pin_failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (pin_failed_attempts >= 0),
  pin_locked_until BIGINT NOT NULL DEFAULT 0,
  biometric_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  two_factor_secret_ciphertext TEXT DEFAULT '',
  two_factor_secret_iv TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vault_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(60) NOT NULL,
  icon VARCHAR(40) NOT NULL DEFAULT 'folder',
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS vault_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_name VARCHAR(160) NOT NULL,
  category VARCHAR(64) NOT NULL,
  account_type VARCHAR(64) NOT NULL,
  website_url VARCHAR(512) DEFAULT '',
  favorite BOOLEAN NOT NULL DEFAULT FALSE,
  folder VARCHAR(64) NOT NULL DEFAULT 'General',
  tags TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(tags) <= 10),
  logo_data_url TEXT DEFAULT '',
  encrypted_payload TEXT NOT NULL,
  iv VARCHAR(128) NOT NULL,
  strength_category VARCHAR(20) NOT NULL CHECK (strength_category IN ('very_weak', 'weak', 'medium', 'strong', 'very_strong')),
  strength_score INTEGER NOT NULL CHECK (strength_score BETWEEN 0 AND 100),
  password_fingerprint VARCHAR(64) DEFAULT '',
  password_changed_at BIGINT NOT NULL DEFAULT 0,
  last_used_at BIGINT NOT NULL DEFAULT 0,
  deleted_at BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS secure_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(64) NOT NULL,
  encrypted_content TEXT NOT NULL,
  iv VARCHAR(128) NOT NULL,
  has_attachment BOOLEAN NOT NULL DEFAULT FALSE,
  attachment_name VARCHAR(160) DEFAULT '',
  require_reauth BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vault_item_id UUID NOT NULL REFERENCES vault_items(id) ON DELETE CASCADE,
  account_name VARCHAR(160) NOT NULL,
  version INTEGER NOT NULL CHECK (version >= 1),
  encrypted_password TEXT NOT NULL,
  iv VARCHAR(128) NOT NULL,
  changed_at BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_key VARCHAR(128) NOT NULL,
  device_name VARCHAR(120) NOT NULL,
  device_type VARCHAR(16) NOT NULL CHECK (device_type IN ('desktop', 'mobile', 'tablet')),
  browser VARCHAR(80) NOT NULL,
  trusted BOOLEAN NOT NULL DEFAULT TRUE,
  status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  last_active_at BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, device_key)
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  token_hash VARCHAR(128) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action VARCHAR(40) NOT NULL,
  target_label VARCHAR(160) NOT NULL,
  device_name VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS security_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  overall_score INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  total_count INTEGER NOT NULL DEFAULT 0,
  very_weak_count INTEGER NOT NULL DEFAULT 0,
  weak_count INTEGER NOT NULL DEFAULT 0,
  medium_count INTEGER NOT NULL DEFAULT 0,
  strong_count INTEGER NOT NULL DEFAULT 0,
  very_strong_count INTEGER NOT NULL DEFAULT 0,
  reused_count INTEGER NOT NULL DEFAULT 0,
  aged_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS backup_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  backup_type VARCHAR(16) NOT NULL CHECK (backup_type IN ('manual', 'scheduled')),
  schedule_cadence VARCHAR(16) NOT NULL CHECK (schedule_cadence IN ('off', 'daily', 'weekly', 'monthly')),
  item_count INTEGER NOT NULL DEFAULT 0,
  note_count INTEGER NOT NULL DEFAULT 0,
  checksum VARCHAR(128) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recovery_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key_hint VARCHAR(64) NOT NULL,
  key_hash VARCHAR(128) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_name VARCHAR(120) NOT NULL,
  contact_email VARCHAR(254) NOT NULL,
  waiting_period_days INTEGER NOT NULL CHECK (waiting_period_days BETWEEN 1 AND 30),
  status VARCHAR(24) NOT NULL CHECK (status IN ('invited', 'accepted', 'access_requested', 'approved', 'cancelled')),
  access_level VARCHAR(16) NOT NULL CHECK (access_level IN ('read', 'takeover')),
  requested_at BIGINT NOT NULL DEFAULT 0,
  unlocks_at BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel VARCHAR(16) NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  recipient VARCHAR(254) NOT NULL,
  otp_hmac VARCHAR(128) NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_vault_items_user_active ON vault_items(user_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_vault_items_category ON vault_items(user_id, category);
CREATE INDEX IF NOT EXISTS idx_secure_notes_user ON secure_notes(user_id);
CREATE INDEX IF NOT EXISTS idx_password_history_item ON password_history(user_id, vault_item_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON activity_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_devices_user ON devices(user_id, status);
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_user ON emergency_contacts(user_id);

-- Row Level Security Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_security ENABLE ROW LEVEL SECURITY;
ALTER TABLE vault_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE vault_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE secure_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE backup_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE recovery_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY users_owner_policy ON users
  USING (auth_uid = current_setting('request.jwt.claim.sub', true));

CREATE POLICY vault_items_owner_policy ON vault_items
  USING (user_id IN (SELECT id FROM users WHERE auth_uid = current_setting('request.jwt.claim.sub', true)))
  WITH CHECK (user_id IN (SELECT id FROM users WHERE auth_uid = current_setting('request.jwt.claim.sub', true)));

CREATE POLICY secure_notes_owner_policy ON secure_notes
  USING (user_id IN (SELECT id FROM users WHERE auth_uid = current_setting('request.jwt.claim.sub', true)))
  WITH CHECK (user_id IN (SELECT id FROM users WHERE auth_uid = current_setting('request.jwt.claim.sub', true)));
