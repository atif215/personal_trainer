/**
 * AuditService
 * 
 * Manages audit logging for compliance and security.
 * Logs all user actions with context for accountability.
 */

class AuditService {
  constructor(db) {
    this.db = db;
    this.retentionDays = 365; // Keep audit logs for 1 year
    this.batchSize = 100;
  }

  /**
   * Log an audit event
   * @param {object} auditData - Audit event details
   * @returns {Promise<object>} - Created audit log entry
   */
  async logAction(auditData) {
    try {
      const {
        userId,
        actionType,
        resourceType,
        resourceId,
        actionDetails = {},
        oldValue = null,
        newValue = null,
        ipAddress = null,
        userAgent = null,
        success = true,
        errorMessage = null
      } = auditData;

      const result = await this.db.query(
        `INSERT INTO audit_logs 
         (user_id, action_type, resource_type, resource_id, action_details, old_value, new_value, ip_address, user_agent, success, error_message)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING id, created_at`,
        [
          userId,
          actionType,
          resourceType,
          resourceId,
          JSON.stringify(actionDetails),
          oldValue,
          newValue,
          ipAddress,
          userAgent,
          success,
          errorMessage
        ]
      );

      return {
        logId: result.rows[0].id,
        createdAt: result.rows[0].created_at,
        message: 'Action logged successfully'
      };
    } catch (error) {
      console.error('Audit logging error:', error);
      // Don't throw - logging failure shouldn't block application
      return { error: 'Failed to log action' };
    }
  }

  /**
   * Log login attempt
   * @param {number} userId - User ID (or null for failed attempts)
   * @param {boolean} success - Whether login was successful
   * @param {string} ipAddress - User IP address
   * @param {string} userAgent - User agent string
   * @param {string} reason - Reason for failure (if failed)
   */
  async logLogin(userId, success, ipAddress, userAgent, reason = null) {
    return this.logAction({
      userId,
      actionType: success ? 'login_success' : 'login_failure',
      resourceType: 'auth',
      actionDetails: { reason },
      ipAddress,
      userAgent,
      success,
      errorMessage: reason
    });
  }

  /**
   * Log logout
   * @param {number} userId - User ID
   * @param {string} ipAddress - User IP address
   */
  async logLogout(userId, ipAddress) {
    return this.logAction({
      userId,
      actionType: 'logout',
      resourceType: 'auth',
      ipAddress,
      success: true
    });
  }

  /**
   * Log password change
   * @param {number} userId - User ID
   * @param {string} ipAddress - User IP address
   */
  async logPasswordChange(userId, ipAddress) {
    return this.logAction({
      userId,
      actionType: 'password_change',
      resourceType: 'user',
      resourceId: userId,
      ipAddress,
      success: true,
      actionDetails: { changedAt: new Date() }
    });
  }

  /**
   * Log data access
   * @param {number} userId - User ID accessing data
   * @param {string} resourceType - Type of resource accessed
   * @param {number} resourceId - ID of resource
   * @param {string} ipAddress - User IP
   * @param {object} details - Additional details
   */
  async logDataAccess(userId, resourceType, resourceId, ipAddress, details = {}) {
    return this.logAction({
      userId,
      actionType: 'data_access',
      resourceType,
      resourceId,
      ipAddress,
      success: true,
      actionDetails: details
    });
  }

  /**
   * Log data modification
   * @param {number} userId - User making modification
   * @param {string} resourceType - Type of resource
   * @param {number} resourceId - ID of resource
   * @param {object} oldValue - Old data
   * @param {object} newValue - New data
   * @param {string} ipAddress - User IP
   */
  async logDataModification(userId, resourceType, resourceId, oldValue, newValue, ipAddress) {
    return this.logAction({
      userId,
      actionType: 'data_modification',
      resourceType,
      resourceId,
      oldValue: JSON.stringify(oldValue),
      newValue: JSON.stringify(newValue),
      ipAddress,
      success: true,
      actionDetails: { modifiedAt: new Date() }
    });
  }

  /**
   * Log data export
   * @param {number} userId - User requesting export
   * @param {string} exportFormat - Format of export (csv, json, pdf)
   * @param {object} filters - Export filters/parameters
   * @param {number} recordCount - Number of records exported
   * @param {string} ipAddress - User IP
   */
  async logDataExport(userId, exportFormat, filters, recordCount, ipAddress) {
    return this.logAction({
      userId,
      actionType: 'data_export',
      resourceType: 'export',
      actionDetails: { exportFormat, filters, recordCount },
      ipAddress,
      success: true
    });
  }

  /**
   * Log 2FA event
   * @param {number} userId - User ID
   * @param {string} eventType - 'setup', 'enable', 'disable', 'verify'
   * @param {boolean} success - Whether event succeeded
   * @param {string} ipAddress - User IP
   */
  async log2FAEvent(userId, eventType, success, ipAddress) {
    return this.logAction({
      userId,
      actionType: `2fa_${eventType}`,
      resourceType: 'security',
      resourceId: userId,
      ipAddress,
      success,
      actionDetails: { eventType }
    });
  }

  /**
   * Log backup operation
   * @param {number} userId - User requesting backup
   * @param {string} backupType - Type of backup (full, incremental, export)
   * @param {boolean} success - Whether backup succeeded
   * @param {object} details - Backup details (size, records, etc)
   */
  async logBackupOperation(userId, backupType, success, details = {}) {
    return this.logAction({
      userId,
      actionType: 'backup_operation',
      resourceType: 'backup',
      success,
      actionDetails: { backupType, ...details }
    });
  }

  /**
   * Log restoration operation
   * @param {number} userId - User performing restore
   * @param {number} backupId - ID of backup being restored
   * @param {boolean} success - Whether restore succeeded
   * @param {object} details - Restore details (records, duration, etc)
   */
  async logRestoreOperation(userId, backupId, success, details = {}) {
    return this.logAction({
      userId,
      actionType: 'restore_operation',
      resourceType: 'backup',
      resourceId: backupId,
      success,
      actionDetails: { ...details }
    });
  }

  /**
   * Log GDPR request
   * @param {number} userId - User ID
   * @param {string} requestType - Type of GDPR request (export, delete, rectify)
   * @param {boolean} success - Whether request was processed
   * @param {string} ipAddress - User IP
   */
  async logGDPRRequest(userId, requestType, success, ipAddress) {
    return this.logAction({
      userId,
      actionType: `gdpr_${requestType}`,
      resourceType: 'gdpr',
      resourceId: userId,
      ipAddress,
      success,
      actionDetails: { requestType }
    });
  }

  /**
   * Log security event (suspicious activity)
   * @param {number} userId - User ID (optional)
   * @param {string} eventType - Type of security event
   * @param {string} severity - 'low', 'medium', 'high', 'critical'
   * @param {object} details - Event details
   * @param {string} ipAddress - IP address involved
   */
  async logSecurityEvent(userId, eventType, severity, details, ipAddress) {
    const actionType = `security_${eventType}`;
    
    // For critical events, also create an alert
    if (severity === 'critical') {
      console.warn(`⚠️ CRITICAL SECURITY EVENT: ${eventType}`, details);
    }

    return this.logAction({
      userId,
      actionType,
      resourceType: 'security',
      ipAddress,
      success: false,
      actionDetails: { eventType, severity, ...details }
    });
  }

  /**
   * Query audit logs
   * @param {object} filters - Query filters
   * @returns {Promise<array>} - Matching audit logs
   */
  async queryAuditLogs(filters = {}) {
    try {
      const {
        userId = null,
        actionType = null,
        resourceType = null,
        resourceId = null,
        startDate = null,
        endDate = null,
        successOnly = false,
        limit = 50,
        offset = 0
      } = filters;

      let query = 'SELECT * FROM audit_logs WHERE 1=1';
      const params = [];
      let paramIndex = 1;

      if (userId) {
        query += ` AND user_id = $${paramIndex}`;
        params.push(userId);
        paramIndex++;
      }

      if (actionType) {
        query += ` AND action_type = $${paramIndex}`;
        params.push(actionType);
        paramIndex++;
      }

      if (resourceType) {
        query += ` AND resource_type = $${paramIndex}`;
        params.push(resourceType);
        paramIndex++;
      }

      if (resourceId) {
        query += ` AND resource_id = $${paramIndex}`;
        params.push(resourceId);
        paramIndex++;
      }

      if (startDate) {
        query += ` AND created_at >= $${paramIndex}`;
        params.push(startDate);
        paramIndex++;
      }

      if (endDate) {
        query += ` AND created_at <= $${paramIndex}`;
        params.push(endDate);
        paramIndex++;
      }

      if (successOnly) {
        query += ` AND success = true`;
      }

      query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await this.db.query(query, params);
      return result.rows;
    } catch (error) {
      console.error('Query audit logs error:', error);
      throw error;
    }
  }

  /**
   * Get audit summary for user
   * @param {number} userId - User ID
   * @param {number} days - Number of days to summarize
   * @returns {Promise<object>} - Audit summary
   */
  async getUserAuditSummary(userId, days = 30) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const result = await this.db.query(
        `SELECT 
          COUNT(*) as total_actions,
          SUM(CASE WHEN success = true THEN 1 ELSE 0 END) as successful_actions,
          SUM(CASE WHEN success = false THEN 1 ELSE 0 END) as failed_actions,
          COUNT(DISTINCT action_type) as unique_actions,
          COUNT(DISTINCT DATE(created_at)) as active_days
         FROM audit_logs 
         WHERE user_id = $1 AND created_at >= $2`,
        [userId, startDate]
      );

      return result.rows[0];
    } catch (error) {
      console.error('Get audit summary error:', error);
      throw error;
    }
  }

  /**
   * Clean up old audit logs (retention policy)
   * @returns {Promise<object>} - Cleanup results
   */
  async cleanupOldLogs() {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.retentionDays);

      const result = await this.db.query(
        `DELETE FROM audit_logs WHERE created_at < $1`,
        [cutoffDate]
      );

      return {
        deletedRows: result.rowCount,
        cutoffDate,
        message: `Cleaned up audit logs older than ${this.retentionDays} days`
      };
    } catch (error) {
      console.error('Cleanup audit logs error:', error);
      throw error;
    }
  }

  /**
   * Export audit logs as CSV
   * @param {object} filters - Query filters
   * @returns {Promise<string>} - CSV data
   */
  async exportAuditLogsAsCSV(filters = {}) {
    try {
      const logs = await this.queryAuditLogs({ ...filters, limit: 10000 });

      // CSV header
      let csv = 'ID,User ID,Action Type,Resource Type,Resource ID,Details,IP Address,User Agent,Success,Error Message,Created At\n';

      // CSV rows
      logs.forEach(log => {
        csv += `${log.id},${log.user_id},"${log.action_type}","${log.resource_type}",${log.resource_id},"${(log.action_details || '').replace(/"/g, '""')}","${log.ip_address || ''}","${(log.user_agent || '').replace(/"/g, '""')}",${log.success},"${(log.error_message || '').replace(/"/g, '""')}","${log.created_at}"\n`;
      });

      return csv;
    } catch (error) {
      console.error('Export audit logs error:', error);
      throw error;
    }
  }

  /**
   * Get suspicious activity report
   * @param {number} days - Days to check
   * @returns {Promise<object>} - Suspicious activity details
   */
  async getSuspiciousActivityReport(days = 7) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // Failed login attempts
      const failedLogins = await this.db.query(
        `SELECT user_id, COUNT(*) as count, ARRAY_AGG(DISTINCT ip_address) as ip_addresses
         FROM audit_logs
         WHERE action_type = 'login_failure' AND created_at >= $1
         GROUP BY user_id
         HAVING COUNT(*) >= 5
         ORDER BY count DESC`,
        [startDate]
      );

      // Unusual access patterns
      const unusualAccess = await this.db.query(
        `SELECT user_id, COUNT(DISTINCT DATE(created_at)) as unique_dates, 
                COUNT(DISTINCT ip_address) as unique_ips
         FROM audit_logs
         WHERE action_type IN ('data_access', 'data_export') AND created_at >= $1
         GROUP BY user_id
         HAVING COUNT(DISTINCT ip_address) >= 3
         ORDER BY unique_ips DESC`,
        [startDate]
      );

      return {
        reportDate: new Date(),
        period: `${days} days`,
        failedLoginsByUser: failedLogins.rows,
        unusualAccessPatterns: unusualAccess.rows,
        totalSuspiciousUsers: new Set([
          ...failedLogins.rows.map(r => r.user_id),
          ...unusualAccess.rows.map(r => r.user_id)
        ]).size
      };
    } catch (error) {
      console.error('Get suspicious activity error:', error);
      throw error;
    }
  }
}

module.exports = AuditService;
