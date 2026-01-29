# Phase 9 Security - Quick Start Guide

## Overview

This guide helps you quickly implement and test Phase 9 security features.

## Prerequisites

- Node.js 14+
- PostgreSQL 12+
- npm packages: `bcrypt`, `base32.js` (will be installed automatically)

## Installation

### 1. Install Dependencies

```bash
cd backend
npm install bcrypt base32.js
```

### 2. Apply Database Schema

```bash
psql -U postgres -d personal_trainer -f src/db/schema_phase9_extensions.sql
```

The schema creates 11 new tables:
- `encryption_keys` - Key management
- `two_factor_setup` - 2FA configuration
- `two_factor_attempts` - 2FA attempt logging
- `audit_logs` - Activity tracking
- `backup_jobs` - Backup records
- `backup_restore_logs` - Restore tracking
- `gdpr_consents` - User consent management
- `data_deletion_requests` - GDPR deletion requests
- `security_events` - Suspicious activity
- `password_history` - Previous passwords
- `security_sessions` - Enhanced session management

### 3. Update Environment

Add to your `.env`:

```env
# Encryption
ENCRYPTION_MASTER_KEY=your-256-bit-master-key-here-1234567890

# 2FA
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# Backup
BACKUP_RETENTION_DAYS=30
BACKUP_STORAGE_PATH=./backups

# Security
SESSION_TIMEOUT_MINUTES=30
MAX_LOGIN_ATTEMPTS=5
PASSWORD_MIN_LENGTH=12
```

### 4. Start Services

```bash
# Terminal 1: Start backend
npm start

# Terminal 2: Watch logs
npm run logs
```

Verify: `curl http://localhost:5000/health`

## Quick Test

### Run Security Tests

```bash
node src/routes/__tests__/phase9.security.test.js
```

Expected output:
```
🔒 PHASE 9 SECURITY TESTS - COMPREHENSIVE SUITE
========================================

📦 ENCRYPTION TESTS (10 tests)
   ✅ Field encryption successful
   ✅ Field decryption successful
   ...
   Result: 10/10 passed

🔐 TWO-FACTOR AUTH TESTS (12 tests)
   ...
   Result: 12/12 passed

... (more test suites)

TOTAL: 40/40 (100%)
✅ ALL PHASE 9 SECURITY TESTS PASSED!
```

## Feature Walkthrough

### 1. Two-Factor Authentication (2FA)

**Setup 2FA:**

```bash
curl -X POST http://localhost:5000/api/security/2fa/setup \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

Response:
```json
{
  "success": true,
  "data": {
    "secret": "JBSWY3DPEBLW64TMMQ======",
    "qrCodeData": "otpauth://totp/PersonalTrainer:user_123?secret=...",
    "backupCodes": [
      "AB12CD34",
      "EF56GH78",
      ...
    ]
  }
}
```

**Steps:**
1. Scan QR code with Google Authenticator (or Authy/Microsoft Authenticator)
2. Get 6-digit code from app
3. Verify with endpoint:

```bash
curl -X POST http://localhost:5000/api/security/2fa/verify \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "totpCode": "123456"
  }'
```

**Save Backup Codes!**
Store the 10 backup codes in a secure location. Each can be used once if your authenticator app is unavailable.

---

### 2. Encryption

Sensitive data is automatically encrypted:

```javascript
// In your code
const encryptionService = require('./services/encryptionService');

// Encrypt field
const encrypted = encryptionService.encryptField('sensitive-data', 'password');
// Returns: { encrypted, iv, authTag, keyVersion }

// Store encrypted object in database
const stored = encryptionService.serializeEncryptedData(encrypted);

// Later: decrypt from database
const decrypted = encryptionService.decryptField(
  encryptionService.deserializeEncryptedData(stored)
);
// Result: 'sensitive-data'
```

**Key Rotation** (Admin):

```bash
curl -X POST http://localhost:5000/api/security/encryption/rotate-keys \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json"
```

---

### 3. Audit Logging

All actions are logged automatically.

**View Audit Logs** (Admin):

```bash
# Get all login attempts
curl "http://localhost:5000/api/security/audit/logs?actionType=login_success&limit=50" \
  -H "Authorization: Bearer ADMIN_TOKEN"

# Get all data exports by user
curl "http://localhost:5000/api/security/audit/logs?userId=123&actionType=data_export" \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

**Get Audit Summary** (Personal or Admin):

```bash
curl "http://localhost:5000/api/security/audit/summary?userId=123&days=30" \
  -H "Authorization: Bearer TOKEN"
```

Response:
```json
{
  "success": true,
  "data": {
    "total_actions": 156,
    "successful_actions": 148,
    "failed_actions": 8,
    "unique_actions": 12,
    "active_days": 25
  }
}
```

**Detect Suspicious Activity** (Admin):

```bash
curl "http://localhost:5000/api/security/audit/suspicious-activity?days=7" \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

---

### 4. Backup & Restore

**Create Full Backup** (Admin):

```bash
curl -X POST http://localhost:5000/api/security/backup/create \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "encrypt": true,
    "password": "backup_encryption_password"
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "backupId": 1,
    "fileName": "backup_1704002400000.enc.json",
    "size": 5242880,
    "encrypted": true,
    "message": "Full backup completed successfully"
  }
}
```

**Export as CSV** (User):

```bash
curl -X POST http://localhost:5000/api/security/backup/export/csv \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "tables": ["users", "clients", "programs", "sessions"]
  }'
```

**Export as JSON** (User):

```bash
curl -X POST http://localhost:5000/api/security/backup/export/json \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "tables": ["users", "clients", "programs"]
  }'
```

**List Backups** (Admin):

```bash
curl "http://localhost:5000/api/security/backup/list?limit=20" \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

**Verify Backup Integrity** (Admin):

```bash
curl "http://localhost:5000/api/security/backup/verify/1" \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

**Restore from Backup** (Admin):

```bash
curl -X POST http://localhost:5000/api/security/backup/restore \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "backupId": 1
  }'
```

---

### 5. GDPR Compliance

**User Data Export** (Self):

```bash
curl -X POST http://localhost:5000/api/security/gdpr/request-export \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Files user's personal data is encrypted and ready for download.

**Get Consent Status** (Self):

```bash
curl "http://localhost:5000/api/security/gdpr/consents" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Update Consent** (Self):

```bash
curl -X POST http://localhost:5000/api/security/gdpr/consents \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "consentType": "marketing",
    "given": true
  }'
```

**Request Deletion** (Self):

```bash
curl -X POST http://localhost:5000/api/security/gdpr/request-deletion \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "password": "your_current_password",
    "reason": "No longer needed"
  }'
```

Account will be deleted after 30-day waiting period.

---

### 6. Password Management

**Change Password**:

```bash
curl -X POST http://localhost:5000/api/security/password/change \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "CurrentPassword@123",
    "newPassword": "NewPassword@456789"
  }'
```

Password requirements:
- Minimum 12 characters
- Mix of upper, lower, numbers, special characters
- Cannot match last 5 passwords

---

## Security Best Practices

1. **Enable 2FA for All Admins**
   - Use authenticator app (more secure than SMS)
   - Store backup codes offline
   - Never share your secret

2. **Regular Password Changes**
   - Every 90 days
   - Use strong, unique passwords
   - Enable password history check

3. **Monitor Audit Logs**
   - Review weekly
   - Alert on suspicious activity
   - Track unauthorized access attempts

4. **Backup Strategy**
   - Create daily backups
   - Test restore monthly
   - Keep offsite copies
   - Encrypt sensitive backups

5. **GDPR Compliance**
   - Honor data export requests within 30 days
   - Process deletions within 30 days
   - Maintain consent records
   - Document data processing

6. **Encryption**
   - Rotate keys every 90 days
   - Use strong master key
   - Never share encryption passwords
   - Store keys in secure vault (AWS KMS, Azure Key Vault)

---

## Troubleshooting

### 2FA Issues

**Problem:** "Invalid verification code"
- Ensure device time is synced (Settings > Date & Time)
- Check you're entering code within 30-second window
- Try backup code instead

**Problem:** "Maximum attempts exceeded"
- Wait 15 minutes for lockout to clear
- Contact admin for assistance

### Backup Issues

**Problem:** "Backup file not found"
- Check backups/ directory exists
- Verify file permissions
- Check disk space available

**Problem:** "Restore failed"
- Verify backup integrity first
- Check PostgreSQL connection
- Review error logs

### Encryption Issues

**Problem:** "Failed to decrypt field"
- Ensure correct encryption key
- Check key version in database
- Verify field wasn't corrupted

---

## Performance Tips

1. **Optimize Audit Logs**
   - Archive logs older than 365 days
   - Use indexed queries
   - Batch delete old logs

2. **Backup Performance**
   - Schedule backups during off-peak hours
   - Use incremental backups for daily jobs
   - Compress exported files

3. **2FA Performance**
   - Cache TOTP verification result
   - Use connection pooling for attempts table

---

## Next Steps

1. ✅ Run security tests
2. ✅ Test 2FA setup with authenticator app
3. ✅ Create a backup and test restore
4. ✅ Review audit logs
5. ✅ Set up monitoring/alerting
6. ✅ Configure OAuth for external integrations

---

## Support & Resources

- **Docs:** See PHASE_9_ARCHITECTURE.md
- **API Reference:** See PHASE_9_API_REFERENCE.md
- **Security Contact:** security@personaltrainer.com

## Compliance Checklist

- [ ] All encryption keys securely stored
- [ ] 2FA enabled for admins
- [ ] Audit logging tested and working
- [ ] Daily backups configured
- [ ] GDPR endpoints tested
- [ ] Penetration testing completed
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Password policy enforced
- [ ] Suspicious activity monitoring active

---

**Phase 9 provides enterprise-grade security suitable for handling sensitive personal data.**
