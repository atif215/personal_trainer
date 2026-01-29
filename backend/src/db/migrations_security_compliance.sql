-- Phase 9: Security, Backup, & Compliance
-- Database schema extensions

-- ============================================================================
-- 1. ENCRYPTION KEY MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS encryption_keys (
    id SERIAL PRIMARY KEY,
    key_version INTEGER NOT NULL UNIQUE,
    key_hash VARCHAR(64) NOT NULL,
    algorithm VARCHAR(20) DEFAULT 'AES-256-GCM',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    rotated_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    key_metadata JSONB,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_encryption_keys_version ON encryption_keys(key_version);
CREATE INDEX idx_encryption_keys_active ON encryption_keys(is_active);

-- ============================================================================
-- 2. TWO-FACTOR AUTHENTICATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS two_factor_setup (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    totp_secret VARCHAR(32) NOT NULL,
    backup_codes TEXT NOT NULL, -- Encrypted JSON array
    method VARCHAR(20) NOT NULL DEFAULT 'totp', -- 'totp', 'sms', 'both'
    phone_number VARCHAR(20),
    enabled BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    setup_verified_at TIMESTAMP,
    last_used_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS two_factor_attempts (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    attempt_type VARCHAR(20) NOT NULL, -- 'totp', 'sms', 'backup'
    success BOOLEAN DEFAULT false,
    ip_address INET,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_two_factor_setup_user ON two_factor_setup(user_id);
CREATE INDEX idx_two_factor_attempts_user ON two_factor_attempts(user_id);
CREATE INDEX idx_two_factor_attempts_created ON two_factor_attempts(created_at);

-- ============================================================================
-- 3. AUDIT LOGGING
-- ============================================================================
-- Note: audit_logs table is already defined in core schema.sql

-- ============================================================================
-- 4. BACKUP MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS backup_jobs (
    id SERIAL PRIMARY KEY,
    backup_type VARCHAR(50) NOT NULL, -- 'full', 'incremental', 'export'
    export_format VARCHAR(20), -- 'csv', 'json', 'encrypted'
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'failed'
    size_bytes BIGINT,
    file_path TEXT,
    encryption_enabled BOOLEAN DEFAULT false,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT,
    retention_days INTEGER DEFAULT 30,
    expiry_date TIMESTAMP,
    backup_metadata JSONB
);

CREATE TABLE IF NOT EXISTS backup_restore_logs (
    id SERIAL PRIMARY KEY,
    backup_id INTEGER NOT NULL REFERENCES backup_jobs(id),
    restore_target_date TIMESTAMP,
    restored_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL, -- 'pending', 'in_progress', 'completed', 'failed'
    records_restored INTEGER,
    duration_seconds INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT
);

CREATE INDEX idx_backup_jobs_created ON backup_jobs(created_at);
CREATE INDEX idx_backup_jobs_status ON backup_jobs(status);
CREATE INDEX idx_backup_jobs_type ON backup_jobs(backup_type);
CREATE INDEX idx_backup_restore_logs_backup ON backup_restore_logs(backup_id);
CREATE INDEX idx_backup_restore_logs_status ON backup_restore_logs(status);

-- ============================================================================
-- 5. GDPR COMPLIANCE
-- ============================================================================

CREATE TABLE IF NOT EXISTS gdpr_consents (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consent_type VARCHAR(50) NOT NULL, -- 'marketing', 'analytics', 'third_party', 'data_processing'
    given BOOLEAN DEFAULT false,
    consent_version VARCHAR(20),
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS data_deletion_requests (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    request_type VARCHAR(50) DEFAULT 'full', -- 'full', 'partial'
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'failed'
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    records_deleted INTEGER,
    error_message TEXT,
    deletion_details JSONB
);

CREATE INDEX idx_gdpr_consents_user ON gdpr_consents(user_id);
CREATE INDEX idx_gdpr_consents_type ON gdpr_consents(consent_type);
CREATE INDEX idx_data_deletion_user ON data_deletion_requests(user_id);
CREATE INDEX idx_data_deletion_status ON data_deletion_requests(status);

-- ============================================================================
-- 6. BACKUP SCHEDULES (Automated)
-- ============================================================================

CREATE TABLE IF NOT EXISTS backup_schedules (
    id SERIAL PRIMARY KEY,
    schedule_name VARCHAR(100) NOT NULL,
    backup_type VARCHAR(50) NOT NULL DEFAULT 'full', -- 'full', 'incremental'
    frequency VARCHAR(20) NOT NULL, -- 'daily', 'weekly', 'monthly'
    time_of_day TIME,
    day_of_week INTEGER, -- 0-6 (Sunday-Saturday) for weekly
    day_of_month INTEGER, -- 1-31 for monthly
    encryption_enabled BOOLEAN DEFAULT false,
    retention_days INTEGER DEFAULT 30,
    enabled BOOLEAN DEFAULT true,
    last_run_at TIMESTAMP,
    next_run_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_backup_schedules_enabled ON backup_schedules(enabled);
CREATE INDEX idx_backup_schedules_next_run ON backup_schedules(next_run_at);

-- ============================================================================
-- 7. SECURITY EVENTS (Anomaly Detection)
-- ============================================================================

CREATE TABLE IF NOT EXISTS security_events (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(100) NOT NULL, -- 'suspicious_login', 'brute_force', 'unusual_access', etc
    severity VARCHAR(20) NOT NULL, -- 'low', 'medium', 'high', 'critical'
    ip_address INET,
    description TEXT,
    event_context JSONB,
    resolved BOOLEAN DEFAULT false,
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_security_events_user ON security_events(user_id);
CREATE INDEX idx_security_events_severity ON security_events(severity);
CREATE INDEX idx_security_events_created ON security_events(created_at);
CREATE INDEX idx_security_events_resolved ON security_events(resolved);

-- ============================================================================
-- 8. PASSWORD HISTORY (Prevent Reuse)
-- ============================================================================

CREATE TABLE IF NOT EXISTS password_history (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    password_hash VARCHAR(255) NOT NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reason VARCHAR(100) DEFAULT 'user_requested'
);

CREATE INDEX idx_password_history_user ON password_history(user_id);
CREATE INDEX idx_password_history_changed ON password_history(changed_at);

-- ============================================================================
-- 9. SESSION MANAGEMENT (Enhanced Security)
-- ============================================================================

CREATE TABLE IF NOT EXISTS security_sessions (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) NOT NULL UNIQUE,
    ip_address INET,
    user_agent TEXT,
    two_factor_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    terminated_at TIMESTAMP,
    termination_reason VARCHAR(100)
);

CREATE INDEX idx_security_sessions_user ON security_sessions(user_id);
CREATE INDEX idx_security_sessions_token ON security_sessions(session_token);
CREATE INDEX idx_security_sessions_expires ON security_sessions(expires_at);
CREATE INDEX idx_security_sessions_active ON security_sessions(terminated_at);

-- ============================================================================
-- 10. API KEY MANAGEMENT (For Third-party Integrations)
-- ============================================================================

CREATE TABLE IF NOT EXISTS api_keys (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key_name VARCHAR(100) NOT NULL,
    key_hash VARCHAR(255) NOT NULL UNIQUE,
    permissions TEXT[], -- Array of permission scopes
    rate_limit INTEGER DEFAULT 1000, -- requests per hour
    enabled BOOLEAN DEFAULT true,
    last_used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    ip_whitelist INET[]
);

CREATE INDEX idx_api_keys_user ON api_keys(user_id);
CREATE INDEX idx_api_keys_enabled ON api_keys(enabled);
CREATE INDEX idx_api_keys_expires ON api_keys(expires_at);

-- ============================================================================
-- 11. COMPLIANCE & GDPR EXPORT LOGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS gdpr_export_logs (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    export_type VARCHAR(50) NOT NULL, -- 'data_portability', 'deletion_proof', 'audit_trail'
    file_path TEXT,
    file_size BIGINT,
    encrypted BOOLEAN DEFAULT true,
    exported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    accessed_at TIMESTAMP,
    expiry_date TIMESTAMP,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_gdpr_export_logs_user ON gdpr_export_logs(user_id);
CREATE INDEX idx_gdpr_export_logs_exported ON gdpr_export_logs(exported_at);
CREATE INDEX idx_gdpr_export_logs_expiry ON gdpr_export_logs(expiry_date);

-- ============================================================================
-- ALTER USERS TABLE (Add encrypted password field)
-- ============================================================================

-- Note: These columns should already exist but are included for reference
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_encrypted_key_id INTEGER REFERENCES encryption_keys(id);
ALTER TABLE users ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS account_locked BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS locked_until TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_password_change TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_users_locked ON users(account_locked);
CREATE INDEX IF NOT EXISTS idx_users_locked_until ON users(locked_until);
CREATE INDEX IF NOT EXISTS idx_users_2fa ON users(two_factor_enabled);

-- ============================================================================
-- Grants and Permissions (Example)
-- ============================================================================

-- For audit data, restrict to specific users
-- GRANT SELECT ON audit_logs TO audit_viewer_role;
-- GRANT DELETE ON audit_logs TO audit_admin_role;
-- GRANT UPDATE ON backup_jobs TO backup_admin_role;

-- ============================================================================
-- Summary
-- ============================================================================
/*
PHASE 9 SCHEMA ADDITIONS:
- 11 new tables for security, audit, backup, and compliance
- Encryption key management
- 2FA setup and attempts tracking
- Comprehensive audit logging
- Backup and restore tracking
- GDPR consent and data deletion management
- Security event tracking
- Password history for reuse prevention
- Enhanced session management
- API key management
- GDPR export logs

INDICES: 25+ indices for optimal query performance
*/
