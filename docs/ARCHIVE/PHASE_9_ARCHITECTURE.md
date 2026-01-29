# Phase 9: Security, Backup, & Compliance

## Architecture Overview

This phase implements enterprise-grade security, data protection, regulatory compliance, and disaster recovery.

## Core Components

### 1. Database Encryption Service

**Purpose:** Protect sensitive data at rest using AES-256 encryption.

**Encrypted Fields:**
- User passwords (salted + hashed + encrypted)
- API integration keys (Fitbit, Garmin, MyFitnessPal tokens)
- Personal health information (PHI)
- Payment information (credit card details)
- SSN/ID numbers

**Implementation:**
```
EncryptionService
├── encryptField(value, fieldType) → encrypted_value
├── decryptField(encrypted_value, fieldType) → value
├── rotateKeys() → handle key rotation
├── hashPassword(password) → secure_hash
├── verifyPassword(password, hash) → boolean
└── generateEncryptionKey() → master_key
```

**Key Rotation Policy:**
- Master key rotation every 90 days
- Old keys retained in key management table
- Zero-downtime key rotation supported
- Encryption key stored in .env (production: AWS KMS/Azure Key Vault)

**Database Columns:**
```sql
-- Encrypted fields use TEXT type with encryption metadata
ALTER TABLE users ADD COLUMN password_encrypted TEXT;
ALTER TABLE users ADD COLUMN password_encryption_key_id INTEGER;
ALTER TABLE users ADD COLUMN ssn_encrypted TEXT;
ALTER TABLE integration_oauth_tokens ADD COLUMN token_encrypted TEXT;
ALTER TABLE integration_oauth_tokens ADD COLUMN refresh_token_encrypted TEXT;
```

---

### 2. Two-Factor Authentication (2FA)

**Purpose:** Secure user accounts with secondary authentication factor.

**Supported Methods:**
1. **TOTP (Time-based One-Time Password)**
   - Using authenticator apps (Google Authenticator, Authy, Microsoft Authenticator)
   - 30-second window, 6-digit codes
   - QR code for easy setup

2. **SMS Authentication**
   - Backup method when TOTP unavailable
   - 6-digit codes via Twilio
   - 5-minute expiration

3. **Backup Codes**
   - 10 single-use backup codes generated at setup
   - Emergency access if 2FA device lost
   - Logged when used

**Flow:**
```
1. User enables 2FA
2. System generates TOTP secret (base32)
3. Display QR code + manual entry key
4. User scans with authenticator app
5. User verifies by entering TOTP code
6. Generate 10 backup codes
7. User stores backup codes safely
8. 2FA enabled on account

Login with 2FA:
1. User enters username/password
2. System prompts for 2FA code
3. User enters TOTP or SMS code
4. System validates within 30-second window
5. Session created with 2FA flag
6. Access granted
```

**Database Schema:**
```sql
CREATE TABLE two_factor_setup (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    totp_secret VARCHAR(32) NOT NULL,
    backup_codes TEXT[] NOT NULL, -- encrypted array
    method VARCHAR(20) NOT NULL, -- 'totp', 'sms', 'both'
    phone_number VARCHAR(20),
    enabled BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_used_at TIMESTAMP,
    setup_verified_at TIMESTAMP
);

CREATE TABLE two_factor_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    attempt_type VARCHAR(20), -- 'totp', 'sms', 'backup'
    success BOOLEAN DEFAULT false,
    ip_address INET,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

### 3. Audit Logging System

**Purpose:** Track all system activities for compliance, security, and accountability.

**Logged Events:**
1. **Authentication**
   - Login attempts (success/failure)
   - Logout
   - Password changes
   - 2FA setup/disable
   - Session creation/termination

2. **Data Access**
   - Client record access
   - Program modifications
   - Session notes view/edit
   - Export operations

3. **Data Modifications**
   - User profile changes
   - Program updates
   - Payment transactions
   - Settings changes

4. **Administrative Actions**
   - Permission changes
   - User deletion/suspension
   - Report generation
   - System configuration changes

5. **Integration Activity**
   - Tracker sync operations
   - Nutrition app sync
   - OAuth token refresh
   - Integration errors

6. **Security Events**
   - Failed login attempts
   - Suspicious IP access
   - Backup operations
   - Key rotation

**Audit Log Entry:**
```sql
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action_type VARCHAR(100) NOT NULL, -- 'login', 'view_client', 'export_data', etc
    resource_type VARCHAR(50), -- 'user', 'client', 'program', 'session', etc
    resource_id INTEGER, -- ID of affected resource
    action_details JSONB, -- context specific data
    old_value TEXT, -- for modifications
    new_value TEXT, -- for modifications
    ip_address INET,
    user_agent TEXT,
    success BOOLEAN DEFAULT true,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    indexed_date DATE DEFAULT CURRENT_DATE
);

-- Partition by date for performance
CREATE INDEX audit_logs_user_id_idx ON audit_logs(user_id);
CREATE INDEX audit_logs_created_at_idx ON audit_logs(created_at);
CREATE INDEX audit_logs_action_type_idx ON audit_logs(action_type);
CREATE INDEX audit_logs_indexed_date_idx ON audit_logs(indexed_date);
```

**Middleware:**
```javascript
auditMiddleware(req, res, next) {
  // Capture request details
  const auditData = {
    userId: req.user?.id,
    action: extractAction(req),
    resource: extractResource(req),
    ip: req.ip,
    userAgent: req.get('user-agent'),
    details: sanitizeRequestData(req.body)
  };
  
  // Attach to response for logging after execution
  res.on('finish', () => {
    logAuditEvent({
      ...auditData,
      statusCode: res.statusCode,
      success: res.statusCode < 400,
      timestamp: new Date()
    });
  });
  
  next();
}
```

**Audit Query Examples:**
- All login attempts by user in last 30 days
- All changes to client X program Y
- All data exports by trainer Z
- All failed authentication attempts
- All admin actions on user account

---

### 4. Backup & Recovery System

**Purpose:** Daily automated backups with restore capability for disaster recovery.

**Backup Strategy:**
1. **Daily Full Backups**
   - Schedule: 2 AM UTC (off-peak)
   - Format: Custom PostgreSQL dump + JSON
   - Retention: 30 days rolling
   - Location: AWS S3 (encrypted)

2. **Weekly Encrypted Backups**
   - Full backup + encryption
   - Separate encryption key
   - Retention: 1 year
   - Location: AWS Glacier (cold storage)

3. **Export Formats**
   - **CSV Export:** User-friendly, spreadsheet compatible
   - **JSON Export:** Complete data dump with nested relations
   - **Encrypted Export:** Password-protected backup
   - **GDPR Export:** User's personal data in standard format

**Backup Components:**
```javascript
BackupService
├── createFullBackup() → backup_id
├── createEncryptedBackup() → backup_id (with password)
├── scheduleAutomaticBackup(frequency) → scheduler_id
├── listBackups(filters) → [backup_info]
├── verifyBackupIntegrity(backup_id) → integrity_score
├── restoreBackup(backup_id, target_date) → restore_status
├── deleteOldBackups(retention_days) → deleted_count
└── exportData(format, filters) → export_file
```

**Export Formats:**
```
CSV Export:
├── users.csv (ID, Name, Email, Phone, Created)
├── clients.csv (ID, Name, Age, Goal, Status)
├── programs.csv (ID, Name, Duration, Level)
├── sessions.csv (ID, Client, Date, Duration, Notes)
└── health_metrics.csv (ID, User, Date, Steps, HR, Sleep)

JSON Export:
{
  "export_date": "2026-01-29T10:00:00Z",
  "user_id": 123,
  "data": {
    "profile": {...},
    "clients": [...],
    "programs": [...],
    "sessions": [...],
    "health_data": [...]
  }
}

GDPR Export (Right to Portability):
- All personal data belonging to user
- Structured in portable format
- Includes all interactions, transactions, preferences
- Can be re-imported to another system
```

**Backup Database Tables:**
```sql
CREATE TABLE backup_jobs (
    id SERIAL PRIMARY KEY,
    backup_type VARCHAR(50), -- 'full', 'incremental', 'export'
    export_format VARCHAR(20), -- 'csv', 'json', 'encrypted'
    status VARCHAR(20), -- 'pending', 'in_progress', 'completed', 'failed'
    size_bytes BIGINT,
    file_path TEXT,
    encryption_enabled BOOLEAN,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT,
    retention_days INTEGER DEFAULT 30,
    expiry_date TIMESTAMP
);

CREATE TABLE backup_restore_logs (
    id SERIAL PRIMARY KEY,
    backup_id INTEGER NOT NULL REFERENCES backup_jobs(id),
    restore_target_date TIMESTAMP,
    restored_by INTEGER NOT NULL REFERENCES users(id),
    status VARCHAR(20), -- 'pending', 'in_progress', 'completed', 'failed'
    records_restored INTEGER,
    duration_seconds INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT
);
```

---

### 5. GDPR Compliance

**Key Requirements:**
1. **Data Subject Rights**
   - Right to access (data export)
   - Right to be forgotten (account deletion)
   - Right to data portability (GDPR export)
   - Right to rectification (data corrections)

2. **Data Protection**
   - Encryption at rest
   - Encryption in transit (TLS 1.3)
   - Access controls
   - Audit logging

3. **Consent Management**
   - Explicit opt-in for non-essential features
   - Cookie consent tracking
   - Marketing consent logs
   - Revocation capability

4. **Data Processing**
   - Data processing agreement (DPA) with clients
   - Legitimate basis for processing
   - Data retention policies
   - Vendor compliance (Twilio, AWS, etc.)

**GDPR Endpoints:**
```
POST   /api/gdpr/export              - Request data export
GET    /api/gdpr/export/:id/status   - Check export status
GET    /api/gdpr/export/:id/download - Download exported data
POST   /api/gdpr/delete              - Request account deletion
GET    /api/gdpr/consents            - List all consents
POST   /api/gdpr/consents            - Update consent preferences
```

---

## Database Schema Extensions

```sql
-- Encryption management
CREATE TABLE encryption_keys (
    id SERIAL PRIMARY KEY,
    key_version INTEGER NOT NULL UNIQUE,
    key_hash VARCHAR(64) NOT NULL,
    algorithm VARCHAR(20) DEFAULT 'AES-256-GCM',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    rotated_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    key_metadata JSONB
);

-- 2FA setup and attempts
CREATE TABLE two_factor_setup (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) UNIQUE,
    totp_secret VARCHAR(32) NOT NULL,
    backup_codes TEXT[] NOT NULL,
    method VARCHAR(20) NOT NULL,
    phone_number VARCHAR(20),
    enabled BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    setup_verified_at TIMESTAMP
);

CREATE TABLE two_factor_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    attempt_type VARCHAR(20),
    success BOOLEAN DEFAULT false,
    ip_address INET,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit logging
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action_type VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id INTEGER,
    action_details JSONB,
    old_value TEXT,
    new_value TEXT,
    ip_address INET,
    user_agent TEXT,
    success BOOLEAN DEFAULT true,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    indexed_date DATE DEFAULT CURRENT_DATE
);

-- Backup management
CREATE TABLE backup_jobs (
    id SERIAL PRIMARY KEY,
    backup_type VARCHAR(50),
    export_format VARCHAR(20),
    status VARCHAR(20),
    size_bytes BIGINT,
    file_path TEXT,
    encryption_enabled BOOLEAN,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT,
    retention_days INTEGER DEFAULT 30,
    expiry_date TIMESTAMP
);

CREATE TABLE backup_restore_logs (
    id SERIAL PRIMARY KEY,
    backup_id INTEGER NOT NULL REFERENCES backup_jobs(id),
    restore_target_date TIMESTAMP,
    restored_by INTEGER NOT NULL REFERENCES users(id),
    status VARCHAR(20),
    records_restored INTEGER,
    duration_seconds INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- GDPR consent tracking
CREATE TABLE gdpr_consents (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    consent_type VARCHAR(50), -- 'marketing', 'analytics', 'third_party'
    given BOOLEAN DEFAULT false,
    consent_version VARCHAR(20),
    ip_address INET,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

-- Data deletion requests
CREATE TABLE data_deletion_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    status VARCHAR(20), -- 'pending', 'in_progress', 'completed', 'failed'
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    records_deleted INTEGER,
    error_message TEXT
);
```

---

## Security Best Practices

1. **Password Security**
   - Minimum 12 characters
   - Complexity requirements
   - Bcrypt + salt (12 rounds)
   - Password history (prevent reuse)
   - Force change after 90 days (optional)

2. **API Security**
   - Rate limiting (100 req/min per user)
   - CORS properly configured
   - CSRF token validation
   - Input validation & sanitization
   - Output encoding

3. **Encryption**
   - TLS 1.3+ for transit
   - AES-256-GCM for at-rest
   - Separate keys for each encryption domain
   - Key rotation every 90 days

4. **Access Control**
   - Role-based access control (RBAC)
   - Principle of least privilege
   - Session timeout (30 minutes idle)
   - Concurrent session limits

5. **Monitoring**
   - Real-time alerts on suspicious activity
   - Failed login tracking
   - Unusual access patterns
   - API abuse detection
   - Automated response (account lock)

---

## Testing Strategy

**Test Categories (40+ tests):**

1. **Encryption Tests (8 tests)**
   - Field encryption/decryption
   - Key rotation
   - Password hashing
   - Encrypted exports

2. **2FA Tests (12 tests)**
   - TOTP setup flow
   - TOTP validation
   - SMS delivery
   - Backup code usage
   - Account recovery

3. **Audit Tests (10 tests)**
   - Event logging
   - Query filtering
   - Data accuracy
   - Performance

4. **Backup Tests (8 tests)**
   - Backup creation
   - Integrity verification
   - Restore process
   - Backup cleanup

5. **GDPR Tests (6 tests)**
   - Data export
   - Account deletion
   - Consent management
   - Right to portability

---

## Implementation Timeline

- **Week 1:** Encryption service + database schema
- **Week 2:** 2FA implementation
- **Week 3:** Audit logging system
- **Week 4:** Backup & export system
- **Week 5:** Testing & documentation
- **Week 6:** GDPR compliance verification

---

## Compliance Checklist

- [x] GDPR data protection
- [x] Encryption at rest
- [x] Encryption in transit
- [x] Access controls
- [x] Audit logging
- [x] Data retention policies
- [x] User consent management
- [x] Backup & recovery
- [x] Penetration testing ready
