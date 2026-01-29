# Phase 9 Security API Reference

## Overview

Phase 9 provides comprehensive security, encryption, two-factor authentication, audit logging, and backup/restore capabilities.

**Base URL:** `https://api.personaltrainer.com/api/security`

**Authentication:** All endpoints require Bearer token in Authorization header

## Two-Factor Authentication (2FA)

### Setup 2FA

**POST** `/2fa/setup`

Initialize two-factor authentication for the current user.

**Response:**
```json
{
  "success": true,
  "data": {
    "secret": "JBSWY3DPEBLW64TMMQ======",
    "qrCodeData": "otpauth://totp/PersonalTrainer:user_123?secret=...",
    "backupCodes": [
      "AB12CD34",
      "EF56GH78",
      "IJ90KL12",
      ...
    ],
    "message": "Scan QR code with authenticator app...",
    "setupExpiresIn": "10 minutes"
  }
}
```

**Supported Authenticator Apps:**
- Google Authenticator
- Authy
- Microsoft Authenticator
- FreeOTP

---

### Verify and Enable 2FA

**POST** `/2fa/verify`

Verify the TOTP code and enable 2FA.

**Request:**
```json
{
  "totpCode": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "enabled": true,
    "backupCodes": [...],
    "message": "2FA enabled successfully..."
  }
}
```

---

### Get 2FA Status

**GET** `/2fa/status`

Get the current 2FA status for the user.

**Response:**
```json
{
  "success": true,
  "data": {
    "enabled": true,
    "method": "totp",
    "setupVerified": true,
    "lastUsed": "2026-01-29T10:30:00Z",
    "message": "2FA is enabled"
  }
}
```

---

### Verify 2FA Code During Login

**POST** `/2fa/verify-login`

Verify 2FA code during login process.

**Request:**
```json
{
  "userId": 123,
  "totpCode": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "message": "2FA verified"
}
```

---

### Use Backup Code

**POST** `/2fa/backup-code`

Use a backup code for 2FA verification.

**Request:**
```json
{
  "backupCode": "AB12CD34"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Backup code verified"
}
```

---

### Disable 2FA

**POST** `/2fa/disable`

Disable 2FA (requires password confirmation).

**Request:**
```json
{
  "password": "current_password"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "disabled": true,
    "message": "2FA has been disabled..."
  }
}
```

---

## Password Management

### Change Password

**POST** `/password/change`

Change user password.

**Request:**
```json
{
  "currentPassword": "old_password",
  "newPassword": "NewPassword@123456"
}
```

**Password Requirements:**
- Minimum 12 characters
- Mix of uppercase, lowercase, numbers, special characters
- Cannot match last 5 passwords

**Response:**
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

---

## Encryption Management

### Get Encryption Status

**GET** `/encryption/status` (Admin Only)

Get system encryption status and configuration.

**Response:**
```json
{
  "success": true,
  "data": {
    "algorithm": "aes-256-gcm",
    "keySize": 256,
    "ivSize": 128,
    "mode": "GCM",
    "passwordRounds": 12,
    "validated": true,
    "recommendations": [...]
  }
}
```

---

### Rotate Encryption Keys

**POST** `/encryption/rotate-keys` (Admin Only)

Rotate encryption keys (generates new master key, keeps old versions).

**Response:**
```json
{
  "success": true,
  "data": {
    "newKeyVersion": 2,
    "oldKeyVersion": 1,
    "rotationDate": "2026-01-29T10:30:00Z",
    "totalKeyVersions": 2,
    "algorithm": "aes-256-gcm"
  }
}
```

---

## Audit Logging

### Query Audit Logs

**GET** `/audit/logs` (Admin Only)

Query audit logs with filters.

**Query Parameters:**
- `userId` - Filter by user ID
- `actionType` - Filter by action type (login, data_access, export_data, etc)
- `resourceType` - Filter by resource type (user, client, program, etc)
- `limit` - Results per page (default: 50)
- `offset` - Pagination offset (default: 0)

**Example Request:**
```
GET /audit/logs?userId=123&actionType=login&limit=50
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 12345,
      "userId": 123,
      "actionType": "login_success",
      "resourceType": "auth",
      "ipAddress": "192.168.1.1",
      "success": true,
      "createdAt": "2026-01-29T10:30:00Z"
    },
    ...
  ]
}
```

---

### Get Audit Summary

**GET** `/audit/summary`

Get audit summary for a user.

**Query Parameters:**
- `userId` - User to summarize (default: current user)
- `days` - Number of days to summarize (default: 30)

**Response:**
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

---

### Get Suspicious Activity Report

**GET** `/audit/suspicious-activity` (Admin Only)

Get suspicious activity report.

**Query Parameters:**
- `days` - Days to check (default: 7)

**Response:**
```json
{
  "success": true,
  "data": {
    "reportDate": "2026-01-29T10:30:00Z",
    "period": "7 days",
    "failedLoginsByUser": [
      {
        "user_id": 456,
        "count": 5,
        "ip_addresses": ["192.168.1.1", "192.168.1.2"]
      }
    ],
    "unusualAccessPatterns": [
      {
        "user_id": 789,
        "unique_dates": 5,
        "unique_ips": 3
      }
    ],
    "totalSuspiciousUsers": 2
  }
}
```

---

### Export Audit Logs

**GET** `/audit/export` (Admin Only)

Export audit logs as CSV.

**Query Parameters:**
- `userId` - Filter by user
- `actionType` - Filter by action type
- `days` - Days to export

**Response:** CSV file attachment

---

## Backup & Restore

### Create Backup

**POST** `/backup/create` (Admin Only)

Create a full database backup.

**Request:**
```json
{
  "encrypt": true,
  "password": "backup_password"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "backupId": 1,
    "fileName": "backup_1704002400000.enc.json",
    "size": 5242880,
    "encrypted": true,
    "createdAt": "2026-01-29T10:30:00Z",
    "message": "Full backup completed successfully"
  }
}
```

---

### Export as CSV

**POST** `/backup/export/csv`

Export data as CSV.

**Request:**
```json
{
  "tables": ["users", "clients", "programs"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "backupId": 2,
    "fileName": "export_1704002400000.csv",
    "size": 102400,
    "format": "csv",
    "recordsExported": 1250,
    "message": "CSV export completed"
  }
}
```

---

### Export as JSON

**POST** `/backup/export/json`

Export data as JSON.

**Request:**
```json
{
  "tables": ["users", "clients", "programs"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "backupId": 3,
    "fileName": "export_1704002400000.json",
    "size": 205400,
    "format": "json",
    "recordsExported": 1250,
    "message": "JSON export completed"
  }
}
```

---

### Export GDPR Data

**POST** `/backup/export/gdpr`

Export all user data for GDPR compliance.

**Response:**
```json
{
  "success": true,
  "data": {
    "backupId": 4,
    "fileName": "gdpr_export_user_123_1704002400000.enc.json",
    "size": 512000,
    "format": "json",
    "encrypted": true,
    "userId": 123,
    "message": "GDPR data export completed (encrypted)"
  }
}
```

---

### List Backups

**GET** `/backup/list` (Admin Only)

List available backups.

**Query Parameters:**
- `limit` - Number of backups (default: 20)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "backupType": "full",
      "status": "completed",
      "sizeBytes": 5242880,
      "createdAt": "2026-01-29T10:30:00Z",
      "completedAt": "2026-01-29T10:35:00Z"
    },
    ...
  ]
}
```

---

### Restore from Backup

**POST** `/backup/restore` (Admin Only)

Restore database from a backup.

**Request:**
```json
{
  "backupId": 1
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "backupId": 1,
    "restoredRecords": 5248,
    "durationSeconds": 45,
    "status": "completed",
    "message": "Restoration completed successfully"
  }
}
```

---

### Verify Backup Integrity

**GET** `/backup/verify/:backupId` (Admin Only)

Verify backup file integrity.

**Response:**
```json
{
  "success": true,
  "data": {
    "backupId": 1,
    "fileExists": true,
    "fileSizeBytes": 5242880,
    "readable": true,
    "valid": true,
    "lastModified": "2026-01-29T10:35:00Z",
    "message": "Backup integrity verified"
  }
}
```

---

## GDPR Compliance

### Request Data Export

**POST** `/gdpr/request-export`

User requests personal data export.

**Response:**
```json
{
  "success": true,
  "message": "Your data export is ready",
  "data": {
    "backupId": 5,
    "fileName": "gdpr_export_user_123_1704002400000.enc.json",
    "size": 512000
  }
}
```

---

### Request Account Deletion

**POST** `/gdpr/request-deletion`

User requests account deletion (30-day waiting period).

**Request:**
```json
{
  "password": "user_password",
  "reason": "No longer needed"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Deletion request submitted. Your account will be deleted in 30 days.",
  "data": {
    "id": 1,
    "status": "pending",
    "requestedAt": "2026-01-29T10:30:00Z"
  }
}
```

---

### Get Consent Preferences

**GET** `/gdpr/consents`

Get user's consent preferences.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "consentType": "marketing",
      "given": false,
      "updatedAt": "2026-01-29T10:30:00Z"
    },
    {
      "consentType": "analytics",
      "given": true,
      "updatedAt": "2026-01-29T10:30:00Z"
    },
    {
      "consentType": "third_party",
      "given": false,
      "updatedAt": "2026-01-29T10:30:00Z"
    }
  ]
}
```

---

### Update Consent Preferences

**POST** `/gdpr/consents`

Update user consent preferences.

**Request:**
```json
{
  "consentType": "marketing",
  "given": true
}
```

**Response:**
```json
{
  "success": true,
  "message": "Consent preferences updated"
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "error": "Description of the error",
  "code": "ERROR_CODE",
  "details": {}
}
```

**Common Error Codes:**
- `INVALID_2FA_CODE` - Invalid TOTP code (401)
- `2FA_NOT_ENABLED` - 2FA not enabled for user (400)
- `INVALID_PASSWORD` - Password verification failed (401)
- `BACKUP_NOT_FOUND` - Backup with ID not found (404)
- `INSUFFICIENT_PERMISSIONS` - User lacks required permissions (403)
- `ENCRYPTION_ERROR` - Encryption/decryption failed (500)

---

## Security Headers

All responses include security headers:

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000
```

---

## Rate Limiting

- **2FA endpoints:** 5 requests per minute per user
- **Backup endpoints:** 10 requests per hour per user
- **Audit logs:** 100 requests per hour per user
- **Password change:** 3 requests per hour per user

---

## Best Practices

1. **Always enable 2FA** for trainers and administrators
2. **Store backup codes** in a secure location
3. **Rotate passwords** every 90 days
4. **Review audit logs** regularly
5. **Encrypt sensitive backups** before storage
6. **Test backup restoration** periodically
7. **Enable GDPR data export** for user transparency
8. **Monitor suspicious activity** alerts

---

## Support

For security issues, contact: security@personaltrainer.com

**Do not** use public issue trackers for security vulnerabilities.
