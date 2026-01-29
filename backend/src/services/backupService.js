/**
 * BackupService
 * 
 * Manages daily backups, restoration, and data export/import.
 * Supports CSV, JSON, and encrypted exports.
 */

const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const encryptionService = require('./encryptionService');

class BackupService {
  constructor(db) {
    this.db = db;
    this.backupDir = path.join(process.cwd(), 'backups');
    this.retentionDays = 30;
    this.weeklyRetentionDays = 365;
  }

  /**
   * Create a full database backup
   * @param {number} userId - User requesting backup
   * @param {boolean} encrypt - Whether to encrypt the backup
   * @param {string} password - Password for encryption (if encrypt=true)
   * @returns {Promise<object>} - Backup info
   */
  async createFullBackup(userId, encrypt = false, password = null) {
    try {
      const backupId = await this._initializeBackup('full', 'json', userId, encrypt);
      
      // Collect all tables
      const tables = [
        'users', 'clients', 'programs', 'sessions', 'exercises',
        'user_progress', 'nutrition_logs', 'health_metrics',
        'audit_logs', 'two_factor_setup', 'backup_jobs'
      ];

      const backupData = {
        backupDate: new Date().toISOString(),
        version: 1,
        tables: {}
      };

      // Export each table
      for (const table of tables) {
        try {
          const result = await this.db.query(`SELECT * FROM ${table}`);
          backupData.tables[table] = result.rows;
        } catch (err) {
          console.error(`Error backing up table ${table}:`, err);
        }
      }

      // Save backup file
      let backupContent = JSON.stringify(backupData, null, 2);
      
      if (encrypt && password) {
        backupContent = encryptionService.serializeEncryptedData(
          encryptionService.encryptField(backupContent, 'backup')
        );
      }

      const fileName = `backup_${Date.now()}.${encrypt ? 'enc.json' : 'json'}`;
      const filePath = path.join(this.backupDir, fileName);

      await this._ensureBackupDir();
      await fs.writeFile(filePath, backupContent);

      const fileSize = (await fs.stat(filePath)).size;

      // Update backup job record
      await this.db.query(
        `UPDATE backup_jobs SET status = 'completed', size_bytes = $1, file_path = $2, completed_at = NOW()
         WHERE id = $3`,
        [fileSize, filePath, backupId]
      );

      return {
        backupId,
        fileName,
        size: fileSize,
        encrypted: encrypt,
        createdAt: new Date().toISOString(),
        backupType: 'full',
        message: 'Full backup completed successfully'
      };
    } catch (error) {
      console.error('Backup creation error:', error);
      throw new Error('Failed to create backup');
    }
  }

  /**
   * Create incremental backup
   * @param {number} userId - User requesting backup
   * @returns {Promise<object>} - Backup info
   */
  async createIncrementalBackup(userId) {
    try {
      const backupId = await this._initializeBackup('incremental', 'json', userId, false);

      // Get changes since last backup
      const lastBackup = await this.db.query(
        `SELECT completed_at FROM backup_jobs WHERE backup_type = 'full' ORDER BY completed_at DESC LIMIT 1`
      );

      const sinceDate = lastBackup.rows.length > 0 ? lastBackup.rows[0].completed_at : new Date(0);

      const backupData = {
        backupDate: new Date().toISOString(),
        sinceDate,
        version: 1,
        changes: {}
      };

      // Get changed records
      const auditResult = await this.db.query(
        `SELECT DISTINCT resource_type FROM audit_logs WHERE created_at > $1 AND success = true`,
        [sinceDate]
      );

      for (const row of auditResult.rows) {
        const resourceType = row.resource_type;
        const changedIds = await this.db.query(
          `SELECT DISTINCT resource_id FROM audit_logs WHERE resource_type = $1 AND created_at > $2 AND resource_id IS NOT NULL`,
          [resourceType, sinceDate]
        );

        backupData.changes[resourceType] = changedIds.rows.map(r => r.resource_id);
      }

      const fileName = `backup_incremental_${Date.now()}.json`;
      const filePath = path.join(this.backupDir, fileName);

      await this._ensureBackupDir();
      await fs.writeFile(filePath, JSON.stringify(backupData, null, 2));

      const fileSize = (await fs.stat(filePath)).size;

      await this.db.query(
        `UPDATE backup_jobs SET status = 'completed', size_bytes = $1, file_path = $2, completed_at = NOW()
         WHERE id = $3`,
        [fileSize, filePath, backupId]
      );

      return {
        backupId,
        fileName,
        size: fileSize,
        backupType: 'incremental',
        message: 'Incremental backup completed'
      };
    } catch (error) {
      console.error('Incremental backup error:', error);
      throw error;
    }
  }

  /**
   * Export data as CSV
   * @param {number} userId - User requesting export
   * @param {array} tables - Tables to export
   * @param {object} filters - Export filters
   * @returns {Promise<object>} - Export info
   */
  async exportAsCSV(userId, tables = ['users', 'clients', 'programs'], filters = {}) {
    try {
      const backupId = await this._initializeBackup('export', 'csv', userId, false);

      let csvContent = '';
      let totalRecords = 0;

      for (const table of tables) {
        let query = `SELECT * FROM ${table}`;
        const params = [];

        // Apply filters if provided
        if (filters[table]) {
          query += ` WHERE ${filters[table].where}`;
          params.push(...(filters[table].params || []));
        }

        try {
          const result = await this.db.query(query, params);
          
          if (result.rows.length > 0) {
            // Add table header
            csvContent += `\n\n# Table: ${table}\n`;
            
            // Add column headers
            const headers = Object.keys(result.rows[0]);
            csvContent += headers.join(',') + '\n';
            
            // Add data rows
            result.rows.forEach(row => {
              const values = headers.map(h => {
                const val = row[h];
                if (val === null) return '';
                if (typeof val === 'string') return `"${val.replace(/"/g, '""')}"`;
                return val;
              });
              csvContent += values.join(',') + '\n';
            });

            totalRecords += result.rows.length;
          }
        } catch (err) {
          console.error(`Error exporting table ${table}:`, err);
        }
      }

      const fileName = `export_${Date.now()}.csv`;
      const filePath = path.join(this.backupDir, fileName);

      await this._ensureBackupDir();
      await fs.writeFile(filePath, csvContent);

      const fileSize = (await fs.stat(filePath)).size;

      await this.db.query(
        `UPDATE backup_jobs SET status = 'completed', size_bytes = $1, file_path = $2, completed_at = NOW()
         WHERE id = $3`,
        [fileSize, filePath, backupId]
      );

      return {
        backupId,
        fileName,
        size: fileSize,
        format: 'csv',
        recordsExported: totalRecords,
        message: 'CSV export completed'
      };
    } catch (error) {
      console.error('CSV export error:', error);
      throw error;
    }
  }

  /**
   * Export data as JSON
   * @param {number} userId - User requesting export
   * @param {array} tables - Tables to export
   * @returns {Promise<object>} - Export info
   */
  async exportAsJSON(userId, tables = ['users', 'clients', 'programs']) {
    try {
      const backupId = await this._initializeBackup('export', 'json', userId, false);

      const exportData = {
        exportDate: new Date().toISOString(),
        version: 1,
        tables: {}
      };

      let totalRecords = 0;

      for (const table of tables) {
        try {
          const result = await this.db.query(`SELECT * FROM ${table}`);
          exportData.tables[table] = result.rows;
          totalRecords += result.rows.length;
        } catch (err) {
          console.error(`Error exporting table ${table}:`, err);
        }
      }

      const fileName = `export_${Date.now()}.json`;
      const filePath = path.join(this.backupDir, fileName);

      await this._ensureBackupDir();
      await fs.writeFile(filePath, JSON.stringify(exportData, null, 2));

      const fileSize = (await fs.stat(filePath)).size;

      await this.db.query(
        `UPDATE backup_jobs SET status = 'completed', size_bytes = $1, file_path = $2, completed_at = NOW()
         WHERE id = $3`,
        [fileSize, filePath, backupId]
      );

      return {
        backupId,
        fileName,
        size: fileSize,
        format: 'json',
        recordsExported: totalRecords,
        message: 'JSON export completed'
      };
    } catch (error) {
      console.error('JSON export error:', error);
      throw error;
    }
  }

  /**
   * Export data for GDPR compliance
   * @param {number} userId - User requesting export
   * @returns {Promise<object>} - GDPR export info
   */
  async exportGDPRData(userId) {
    try {
      const backupId = await this._initializeBackup('export', 'json', userId, true);

      // Collect all user-related data
      const gdprData = {
        exportDate: new Date().toISOString(),
        userId,
        version: 1,
        data: {}
      };

      // User profile
      const userResult = await this.db.query(
        `SELECT id, email, first_name, last_name, phone, created_at, updated_at FROM users WHERE id = $1`,
        [userId]
      );
      gdprData.data.userProfile = userResult.rows[0];

      // User's clients
      const clientsResult = await this.db.query(
        `SELECT * FROM clients WHERE trainer_id = $1`,
        [userId]
      );
      gdprData.data.clients = clientsResult.rows;

      // User's programs
      const programsResult = await this.db.query(
        `SELECT * FROM programs WHERE created_by = $1`,
        [userId]
      );
      gdprData.data.programs = programsResult.rows;

      // User's audit log
      const auditResult = await this.db.query(
        `SELECT * FROM audit_logs WHERE user_id = $1`,
        [userId]
      );
      gdprData.data.auditLog = auditResult.rows;

      // Encrypt GDPR export
      const encryptedData = encryptionService.encryptField(
        JSON.stringify(gdprData),
        'gdpr_export'
      );

      const fileName = `gdpr_export_user_${userId}_${Date.now()}.enc.json`;
      const filePath = path.join(this.backupDir, fileName);

      await this._ensureBackupDir();
      await fs.writeFile(filePath, encryptionService.serializeEncryptedData(encryptedData));

      const fileSize = (await fs.stat(filePath)).size;

      await this.db.query(
        `UPDATE backup_jobs SET status = 'completed', size_bytes = $1, file_path = $2, completed_at = NOW()
         WHERE id = $3`,
        [fileSize, filePath, backupId]
      );

      return {
        backupId,
        fileName,
        size: fileSize,
        format: 'json',
        encrypted: true,
        userId,
        message: 'GDPR data export completed (encrypted)'
      };
    } catch (error) {
      console.error('GDPR export error:', error);
      throw error;
    }
  }

  /**
   * Restore database from backup
   * @param {number} backupId - ID of backup to restore
   * @param {number} userId - User performing restore
   * @returns {Promise<object>} - Restore result
   */
  async restoreFromBackup(backupId, userId) {
    try {
      const startTime = Date.now();

      // Get backup file
      const backupResult = await this.db.query(
        `SELECT file_path, encryption_enabled FROM backup_jobs WHERE id = $1`,
        [backupId]
      );

      if (!backupResult.rows.length) {
        throw new Error('Backup not found');
      }

      const { file_path, encryption_enabled } = backupResult.rows[0];

      // Read backup file
      let backupContent = await fs.readFile(file_path, 'utf8');

      if (encryption_enabled) {
        const encryptedData = encryptionService.deserializeEncryptedData(backupContent);
        backupContent = encryptionService.decryptField(encryptedData);
      }

      const backupData = JSON.parse(backupContent);

      // Restore tables
      let restoredRecords = 0;
      
      for (const [tableName, records] of Object.entries(backupData.tables || {})) {
        try {
          // Clear existing data
          await this.db.query(`TRUNCATE TABLE ${tableName} CASCADE`);

          // Insert records
          for (const record of records) {
            const columns = Object.keys(record);
            const values = columns.map((_, i) => `$${i + 1}`).join(',');
            const placeholders = columns.join(',');

            await this.db.query(
              `INSERT INTO ${tableName} (${placeholders}) VALUES (${values})`,
              columns.map(col => record[col])
            );

            restoredRecords++;
          }
        } catch (err) {
          console.error(`Error restoring table ${tableName}:`, err);
        }
      }

      const duration = Math.round((Date.now() - startTime) / 1000);

      // Log restoration
      await this.db.query(
        `INSERT INTO backup_restore_logs (backup_id, restore_target_date, restored_by, status, records_restored, duration_seconds, completed_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
        [backupId, new Date(), userId, 'completed', restoredRecords, duration]
      );

      return {
        backupId,
        restoredRecords,
        durationSeconds: duration,
        status: 'completed',
        message: 'Restoration completed successfully'
      };
    } catch (error) {
      console.error('Restore error:', error);

      // Log failed restoration
      try {
        await this.db.query(
          `INSERT INTO backup_restore_logs (backup_id, restore_target_date, restored_by, status, error_message, completed_at)
           VALUES ($1, $2, $3, $4, $5, NOW())`,
          [backupId, new Date(), userId, 'failed', error.message]
        );
      } catch (logErr) {
        console.error('Error logging failed restore:', logErr);
      }

      throw error;
    }
  }

  /**
   * List available backups
   * @param {number} limit - Number of backups to return
   * @returns {Promise<array>} - List of backups
   */
  async listBackups(limit = 20) {
    try {
      const result = await this.db.query(
        `SELECT id, backup_type, export_format, status, size_bytes, file_path, created_at, completed_at
         FROM backup_jobs
         ORDER BY created_at DESC
         LIMIT $1`,
        [limit]
      );

      return result.rows;
    } catch (error) {
      console.error('List backups error:', error);
      throw error;
    }
  }

  /**
   * Delete old backups based on retention policy
   * @returns {Promise<object>} - Deletion results
   */
  async deleteOldBackups() {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.retentionDays);

      const backups = await this.db.query(
        `SELECT id, file_path FROM backup_jobs WHERE created_at < $1 AND backup_type != 'full'`,
        [cutoffDate]
      );

      // Delete files
      for (const backup of backups.rows) {
        try {
          await fs.unlink(backup.file_path);
        } catch (err) {
          console.error(`Error deleting backup file ${backup.file_path}:`, err);
        }
      }

      // Delete database records
      const result = await this.db.query(
        `DELETE FROM backup_jobs WHERE created_at < $1 AND backup_type != 'full'`,
        [cutoffDate]
      );

      return {
        deletedBackups: result.rowCount,
        cutoffDate,
        message: `Deleted ${result.rowCount} old backups`
      };
    } catch (error) {
      console.error('Delete old backups error:', error);
      throw error;
    }
  }

  /**
   * Verify backup integrity
   * @param {number} backupId - Backup to verify
   * @returns {Promise<object>} - Integrity check result
   */
  async verifyBackupIntegrity(backupId) {
    try {
      const backupResult = await this.db.query(
        `SELECT file_path FROM backup_jobs WHERE id = $1`,
        [backupId]
      );

      if (!backupResult.rows.length) {
        throw new Error('Backup not found');
      }

      const { file_path } = backupResult.rows[0];

      // Check file exists and is readable
      const stats = await fs.stat(file_path);

      // Try to parse backup content
      const content = await fs.readFile(file_path, 'utf8');
      JSON.parse(content);

      return {
        backupId,
        fileExists: true,
        fileSizeBytes: stats.size,
        readable: true,
        valid: true,
        lastModified: stats.mtime,
        message: 'Backup integrity verified'
      };
    } catch (error) {
      console.error('Verify backup error:', error);
      return {
        backupId,
        valid: false,
        error: error.message
      };
    }
  }

  /**
   * Initialize backup job record
   * @private
   */
  async _initializeBackup(backupType, format, userId, encrypted) {
    const result = await this.db.query(
      `INSERT INTO backup_jobs (backup_type, export_format, status, encryption_enabled, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [backupType, format, 'in_progress', encrypted, userId]
    );

    return result.rows[0].id;
  }

  /**
   * Ensure backup directory exists
   * @private
   */
  async _ensureBackupDir() {
    try {
      await fs.mkdir(this.backupDir, { recursive: true });
    } catch (error) {
      console.error('Error creating backup directory:', error);
    }
  }
}

module.exports = BackupService;
