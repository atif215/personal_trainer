/**
 * Security Routes - Phase 9
 * 
 * Endpoints for:
 * - 2FA setup and verification
 * - Encryption and key management
 * - Audit log queries
 * - Backup and restore operations
 * - GDPR compliance requests
 */

const express = require('express');
const router = express.Router();
const TwoFactorAuthService = require('../services/twoFactorAuthService');
const AuditService = require('../services/auditService');
const BackupService = require('../services/backupService');
const encryptionService = require('../services/encryptionService');
const { authenticate } = require('../middleware/auth');
const authenticateToken = authenticate;

// Initialize services
let twoFactorAuthService;
let auditService;
let backupService;

// Middleware to verify admin role
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'trainer') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// ============================================================================
// TWO-FACTOR AUTHENTICATION ENDPOINTS
// ============================================================================

/**
 * POST /api/security/2fa/setup
 * Initialize 2FA setup for user
 * Returns: QR code data and backup codes
 */
router.post('/2fa/setup', authenticateToken, async (req, res) => {
  try {
    if (!twoFactorAuthService) {
      twoFactorAuthService = new TwoFactorAuthService(req.app.locals.db);
    }

    const result = await twoFactorAuthService.setupTwoFactor(req.user.id);

    // Log in audit
    await auditService.log2FAEvent(req.user.id, 'setup', true, req.ip);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/2fa/verify
 * Verify and enable 2FA
 * Body: { totpCode }
 */
router.post('/2fa/verify', authenticateToken, async (req, res) => {
  try {
    if (!twoFactorAuthService) {
      twoFactorAuthService = new TwoFactorAuthService(req.app.locals.db);
    }

    const { totpCode } = req.body;
    const result = await twoFactorAuthService.verifyAndEnable2FA(req.user.id, totpCode);

    await auditService.log2FAEvent(req.user.id, 'enable', true, req.ip);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('2FA verify error:', error);
    await auditService.log2FAEvent(req.user.id, 'enable', false, req.ip);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/security/2fa/verify-login
 * Verify 2FA code during login
 * Body: { userId, totpCode }
 */
router.post('/2fa/verify-login', async (req, res) => {
  try {
    if (!twoFactorAuthService) {
      twoFactorAuthService = new TwoFactorAuthService(req.app.locals.db);
    }

    const { userId, totpCode } = req.body;
    const isValid = await twoFactorAuthService.verifyTOTPLogin(userId, totpCode, req.ip);

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid 2FA code' });
    }

    res.json({ success: true, message: '2FA verified' });
  } catch (error) {
    console.error('2FA login verification error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/security/2fa/backup-code
 * Use a backup code for 2FA
 * Body: { backupCode }
 */
router.post('/2fa/backup-code', authenticateToken, async (req, res) => {
  try {
    if (!twoFactorAuthService) {
      twoFactorAuthService = new TwoFactorAuthService(req.app.locals.db);
    }

    const { backupCode } = req.body;
    const isValid = await twoFactorAuthService.verifyBackupCode(req.user.id, backupCode, req.ip);

    res.json({
      success: true,
      message: 'Backup code verified'
    });
  } catch (error) {
    console.error('Backup code error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/security/2fa/status
 * Get 2FA status for current user
 */
router.get('/2fa/status', authenticateToken, async (req, res) => {
  try {
    if (!twoFactorAuthService) {
      twoFactorAuthService = new TwoFactorAuthService(req.app.locals.db);
    }

    const status = await twoFactorAuthService.get2FAStatus(req.user.id);
    res.json({ success: true, data: status });
  } catch (error) {
    console.error('Get 2FA status error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/2fa/disable
 * Disable 2FA (requires password confirmation)
 * Body: { password }
 */
router.post('/2fa/disable', authenticateToken, async (req, res) => {
  try {
    if (!twoFactorAuthService) {
      twoFactorAuthService = new TwoFactorAuthService(req.app.locals.db);
    }

    const { password } = req.body;
    const result = await twoFactorAuthService.disable2FA(req.user.id, password);

    await auditService.log2FAEvent(req.user.id, 'disable', true, req.ip);

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/security/2fa/attempts
 * Get 2FA attempt history (admin only)
 * Query: ?userId=123&limit=50
 */
router.get('/2fa/attempts', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!twoFactorAuthService) {
      twoFactorAuthService = new TwoFactorAuthService(req.app.locals.db);
    }

    const { userId, limit = 50 } = req.query;
    const attempts = await twoFactorAuthService.get2FAAttempts(userId || req.user.id, limit);

    res.json({ success: true, data: attempts });
  } catch (error) {
    console.error('Get 2FA attempts error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// ENCRYPTION & KEY MANAGEMENT ENDPOINTS
// ============================================================================

/**
 * GET /api/security/encryption/status
 * Get encryption system status
 */
router.get('/encryption/status', authenticateToken, requireAdmin, (req, res) => {
  try {
    const status = encryptionService.validateEncryptionStrength();
    res.json({ success: true, data: status });
  } catch (error) {
    console.error('Get encryption status error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/encryption/rotate-keys
 * Rotate encryption keys (admin only)
 */
router.post('/encryption/rotate-keys', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = encryptionService.rotateKeys();

    await auditService.logAction({
      userId: req.user.id,
      actionType: 'key_rotation',
      resourceType: 'encryption',
      ipAddress: req.ip,
      success: true,
      actionDetails: result
    });

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Key rotation error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/password/change
 * Change user password
 * Body: { currentPassword, newPassword }
 */
router.post('/password/change', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (newPassword.length < 12) {
      return res.status(400).json({ error: 'Password must be at least 12 characters' });
    }

    const db = req.app.locals.db;

    // Get current user
    const userResult = await db.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [req.user.id]
    );

    if (!userResult.rows.length) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isValid = await encryptionService.verifyPassword(
      currentPassword,
      userResult.rows[0].password_hash
    );

    if (!isValid) {
      await auditService.logAction({
        userId: req.user.id,
        actionType: 'password_change_failed',
        resourceType: 'user',
        ipAddress: req.ip,
        success: false,
        errorMessage: 'Invalid current password'
      });
      return res.status(401).json({ error: 'Invalid current password' });
    }

    // Hash new password
    const hashedPassword = await encryptionService.hashPassword(newPassword);

    // Update password
    await db.query(
      'UPDATE users SET password_hash = $1, last_password_change = NOW() WHERE id = $2',
      [hashedPassword, req.user.id]
    );

    // Store in password history
    await db.query(
      'INSERT INTO password_history (user_id, password_hash, changed_by) VALUES ($1, $2, $3)',
      [req.user.id, hashedPassword, req.user.id]
    );

    await auditService.logPasswordChange(req.user.id, req.ip);

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// AUDIT LOG ENDPOINTS
// ============================================================================

/**
 * GET /api/security/audit/logs
 * Query audit logs (admin only)
 * Query: ?userId=123&actionType=login&limit=50&offset=0
 */
router.get('/audit/logs', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!auditService) {
      auditService = new AuditService(req.app.locals.db);
    }

    const { userId, actionType, resourceType, limit = 50, offset = 0 } = req.query;
    const logs = await auditService.queryAuditLogs({
      userId: userId ? parseInt(userId) : null,
      actionType,
      resourceType,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({ success: true, data: logs });
  } catch (error) {
    console.error('Query audit logs error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/security/audit/summary
 * Get audit summary for user
 * Query: ?userId=123&days=30
 */
router.get('/audit/summary', authenticateToken, async (req, res) => {
  try {
    if (!auditService) {
      auditService = new AuditService(req.app.locals.db);
    }

    const userId = req.query.userId ? parseInt(req.query.userId) : req.user.id;
    const days = req.query.days ? parseInt(req.query.days) : 30;

    const summary = await auditService.getUserAuditSummary(userId, days);
    res.json({ success: true, data: summary });
  } catch (error) {
    console.error('Get audit summary error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/security/audit/suspicious-activity
 * Get suspicious activity report (admin only)
 * Query: ?days=7
 */
router.get('/audit/suspicious-activity', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!auditService) {
      auditService = new AuditService(req.app.locals.db);
    }

    const days = req.query.days ? parseInt(req.query.days) : 7;
    const report = await auditService.getSuspiciousActivityReport(days);

    res.json({ success: true, data: report });
  } catch (error) {
    console.error('Suspicious activity report error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/security/audit/export
 * Export audit logs as CSV (admin only)
 * Query: ?userId=123&days=30
 */
router.get('/audit/export', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!auditService) {
      auditService = new AuditService(req.app.locals.db);
    }

    const csv = await auditService.exportAuditLogsAsCSV(req.query);
    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', 'attachment; filename="audit-logs.csv"');
    res.send(csv);
  } catch (error) {
    console.error('Export audit logs error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// BACKUP & RESTORE ENDPOINTS
// ============================================================================

/**
 * POST /api/security/backup/create
 * Create a backup (admin only)
 * Body: { backupType, encrypt, password }
 */
router.post('/backup/create', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!backupService) {
      backupService = new BackupService(req.app.locals.db);
    }

    const { encrypt = false, password = null } = req.body;
    const result = await backupService.createFullBackup(req.user.id, encrypt, password);

    await auditService.logBackupOperation(req.user.id, 'full', true, result);

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Create backup error:', error);
    await auditService.logBackupOperation(req.user.id, 'full', false, { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/backup/export/csv
 * Export data as CSV
 * Body: { tables }
 */
router.post('/backup/export/csv', authenticateToken, async (req, res) => {
  try {
    if (!backupService) {
      backupService = new BackupService(req.app.locals.db);
    }

    const { tables = ['users', 'clients', 'programs'] } = req.body;
    const result = await backupService.exportAsCSV(req.user.id, tables);

    // Log data export
    if (auditService) {
      await auditService.logDataExport(req.user.id, 'csv', { tables }, result.size, req.ip);
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('CSV export error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/backup/export/json
 * Export data as JSON
 * Body: { tables }
 */
router.post('/backup/export/json', authenticateToken, async (req, res) => {
  try {
    if (!backupService) {
      backupService = new BackupService(req.app.locals.db);
    }

    const { tables = ['users', 'clients', 'programs'] } = req.body;
    const result = await backupService.exportAsJSON(req.user.id, tables);

    if (auditService) {
      await auditService.logDataExport(req.user.id, 'json', { tables }, result.size, req.ip);
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('JSON export error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/backup/export/gdpr
 * Export data for GDPR compliance
 */
router.post('/backup/export/gdpr', authenticateToken, async (req, res) => {
  try {
    if (!backupService) {
      backupService = new BackupService(req.app.locals.db);
    }

    const result = await backupService.exportGDPRData(req.user.id);

    if (auditService) {
      await auditService.logGDPRRequest(req.user.id, 'export', true, req.ip);
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('GDPR export error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/security/backup/list
 * List available backups (admin only)
 * Query: ?limit=20
 */
router.get('/backup/list', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!backupService) {
      backupService = new BackupService(req.app.locals.db);
    }

    const { limit = 20 } = req.query;
    const backups = await backupService.listBackups(parseInt(limit));

    res.json({ success: true, data: backups });
  } catch (error) {
    console.error('List backups error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/backup/restore
 * Restore from backup (admin only)
 * Body: { backupId }
 */
router.post('/backup/restore', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!backupService) {
      backupService = new BackupService(req.app.locals.db);
    }

    const { backupId } = req.body;
    const result = await backupService.restoreFromBackup(backupId, req.user.id);

    await auditService.logRestoreOperation(req.user.id, backupId, true, result);

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Restore backup error:', error);
    await auditService.logRestoreOperation(req.user.id, req.body.backupId, false, { error: error.message });
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/security/backup/verify/:backupId
 * Verify backup integrity (admin only)
 */
router.get('/backup/verify/:backupId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    if (!backupService) {
      backupService = new BackupService(req.app.locals.db);
    }

    const result = await backupService.verifyBackupIntegrity(parseInt(req.params.backupId));
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Verify backup error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// GDPR COMPLIANCE ENDPOINTS
// ============================================================================

/**
 * POST /api/security/gdpr/request-export
 * User requests data export (GDPR)
 */
router.post('/gdpr/request-export', authenticateToken, async (req, res) => {
  try {
    if (!backupService) {
      backupService = new BackupService(req.app.locals.db);
    }

    const result = await backupService.exportGDPRData(req.user.id);

    if (auditService) {
      await auditService.logGDPRRequest(req.user.id, 'export', true, req.ip);
    }

    res.json({
      success: true,
      message: 'Your data export is ready',
      data: result
    });
  } catch (error) {
    console.error('GDPR export request error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/gdpr/request-deletion
 * User requests account deletion (GDPR)
 * Body: { password, reason }
 */
router.post('/gdpr/request-deletion', authenticateToken, async (req, res) => {
  try {
    const { password, reason } = req.body;
    const db = req.app.locals.db;

    // Verify password
    const userResult = await db.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [req.user.id]
    );

    const isValid = await encryptionService.verifyPassword(
      password,
      userResult.rows[0].password_hash
    );

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    // Create deletion request
    const result = await db.query(
      `INSERT INTO data_deletion_requests (user_id, request_type, status)
       VALUES ($1, $2, $3)
       RETURNING id, status, requested_at`,
      [req.user.id, 'full', 'pending']
    );

    if (auditService) {
      await auditService.logGDPRRequest(req.user.id, 'deletion', true, req.ip);
    }

    res.json({
      success: true,
      message: 'Deletion request submitted. Your account will be deleted in 30 days.',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('GDPR deletion request error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/security/gdpr/consents
 * Get user consent preferences
 */
router.get('/gdpr/consents', authenticateToken, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const result = await db.query(
      `SELECT consent_type, given, updated_at FROM gdpr_consents WHERE user_id = $1`,
      [req.user.id]
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Get consents error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/security/gdpr/consents
 * Update user consent preferences
 * Body: { consentType, given }
 */
router.post('/gdpr/consents', authenticateToken, async (req, res) => {
  try {
    const { consentType, given } = req.body;
    const db = req.app.locals.db;

    await db.query(
      `INSERT INTO gdpr_consents (user_id, consent_type, given, ip_address)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, consent_type) DO UPDATE SET given = $3, updated_at = NOW()`,
      [req.user.id, consentType, given, req.ip]
    );

    if (auditService) {
      await auditService.logAction({
        userId: req.user.id,
        actionType: 'consent_update',
        resourceType: 'gdpr',
        ipAddress: req.ip,
        success: true,
        actionDetails: { consentType, given }
      });
    }

    res.json({ success: true, message: 'Consent preferences updated' });
  } catch (error) {
    console.error('Update consents error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// Initialize services when db is available
// ============================================================================

router.use((req, res, next) => {
  if (!auditService && req.app.locals.db) {
    auditService = new AuditService(req.app.locals.db);
  }
  next();
});

module.exports = router;
