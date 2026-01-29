/**
 * TwoFactorAuthService
 * 
 * Manages 2FA setup and verification.
 * Supports TOTP and SMS backup codes.
 */

const crypto = require('crypto');
const base32 = require('base32.js');
const encryptionService = require('./encryptionService');

class TwoFactorAuthService {
  constructor(db) {
    this.db = db;
    this.totpWindow = 30; // 30-second window
    this.totpDigits = 6;
    this.backupCodeCount = 10;
    this.backupCodeLength = 8;
    this.smsExpiration = 5 * 60 * 1000; // 5 minutes
    this.maxAttempts = 3;
    this.lockoutDuration = 15 * 60 * 1000; // 15 minutes
  }

  /**
   * Setup 2FA for a user - Generate TOTP secret
   * @param {number} userId - User ID
   * @returns {object} - { secret, qrCode, backupCodes }
   */
  async setupTwoFactor(userId) {
    try {
      // Generate random 20-byte secret
      const secretBuffer = crypto.randomBytes(20);
      const encoder = new base32.Encoder();
      const secret = encoder.write(secretBuffer).finalize();

      // Generate backup codes
      const backupCodes = this.generateBackupCodes();
      const backupCodesEncrypted = encryptionService.encryptField(
        JSON.stringify(backupCodes),
        'backup_codes'
      );

      // Store in database
      await this.db.query(
        `INSERT INTO two_factor_setup (user_id, totp_secret, backup_codes, method, enabled)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (user_id) DO UPDATE SET
         totp_secret = $2, backup_codes = $3, enabled = $5`,
        [
          userId,
          secret,
          encryptionService.serializeEncryptedData(backupCodesEncrypted),
          'totp',
          false
        ]
      );

      // Generate QR code data
      const qrCodeData = this.generateQRCodeData(secret, userId);

      return {
        secret,
        qrCodeData,
        backupCodes,
        message: 'Scan QR code with authenticator app, then verify with a code',
        setupExpiresIn: '10 minutes'
      };
    } catch (error) {
      console.error('2FA setup error:', error);
      throw new Error('Failed to setup 2FA');
    }
  }

  /**
   * Verify and enable 2FA for user
   * @param {number} userId - User ID
   * @param {string} totpCode - 6-digit code from authenticator
   * @returns {object} - { enabled: true, backupCodes, message }
   */
  async verifyAndEnable2FA(userId, totpCode) {
    try {
      // Get the setup record
      const result = await this.db.query(
        `SELECT totp_secret, backup_codes FROM two_factor_setup WHERE user_id = $1`,
        [userId]
      );

      if (result.rows.length === 0) {
        throw new Error('2FA not setup for this user');
      }

      const { totp_secret, backup_codes } = result.rows[0];

      // Verify the TOTP code
      const isValid = this.verifyTOTP(totpCode, totp_secret);
      if (!isValid) {
        throw new Error('Invalid verification code');
      }

      // Update database to mark as enabled and verified
      await this.db.query(
        `UPDATE two_factor_setup SET enabled = true, setup_verified_at = NOW() WHERE user_id = $1`,
        [userId]
      );

      // Decrypt backup codes to return
      const backupCodesEncrypted = encryptionService.deserializeEncryptedData(backup_codes);
      const backupCodesDecrypted = JSON.parse(
        encryptionService.decryptField(backupCodesEncrypted)
      );

      return {
        enabled: true,
        backupCodes: backupCodesDecrypted,
        message: '2FA enabled successfully. Save your backup codes in a secure location.',
        nextStep: 'You will be asked for a 2FA code on next login'
      };
    } catch (error) {
      console.error('2FA verification error:', error);
      throw error;
    }
  }

  /**
   * Verify TOTP code during login
   * @param {number} userId - User ID
   * @param {string} totpCode - 6-digit code from authenticator
   * @param {string} ipAddress - User IP for audit
   * @returns {boolean} - Whether code is valid
   */
  async verifyTOTPLogin(userId, totpCode, ipAddress = null) {
    try {
      // Check if user has 2FA enabled
      const result = await this.db.query(
        `SELECT totp_secret, enabled FROM two_factor_setup WHERE user_id = $1`,
        [userId]
      );

      if (!result.rows.length || !result.rows[0].enabled) {
        return true; // 2FA not enabled for this user
      }

      const { totp_secret } = result.rows[0];

      // Verify the code
      const isValid = this.verifyTOTP(totpCode, totp_secret);

      // Log the attempt
      await this.db.query(
        `INSERT INTO two_factor_attempts (user_id, attempt_type, success, ip_address)
         VALUES ($1, $2, $3, $4)`,
        [userId, 'totp', isValid, ipAddress]
      );

      if (isValid) {
        await this.db.query(
          `UPDATE two_factor_setup SET last_used_at = NOW() WHERE user_id = $1`,
          [userId]
        );
      }

      return isValid;
    } catch (error) {
      console.error('TOTP login verification error:', error);
      throw error;
    }
  }

  /**
   * Verify backup code
   * @param {number} userId - User ID
   * @param {string} backupCode - 8-character backup code
   * @param {string} ipAddress - User IP for audit
   * @returns {boolean} - Whether code is valid
   */
  async verifyBackupCode(userId, backupCode, ipAddress = null) {
    try {
      // Get backup codes
      const result = await this.db.query(
        `SELECT backup_codes FROM two_factor_setup WHERE user_id = $1 AND enabled = true`,
        [userId]
      );

      if (!result.rows.length) {
        throw new Error('2FA not enabled for this user');
      }

      // Decrypt backup codes
      const backupCodesEncrypted = encryptionService.deserializeEncryptedData(
        result.rows[0].backup_codes
      );
      const backupCodes = JSON.parse(
        encryptionService.decryptField(backupCodesEncrypted)
      );

      // Find and verify the code
      const codeIndex = backupCodes.findIndex(
        code => code.code === backupCode && !code.used
      );

      if (codeIndex === -1) {
        // Log failed attempt
        await this.db.query(
          `INSERT INTO two_factor_attempts (user_id, attempt_type, success, ip_address)
           VALUES ($1, $2, $3, $4)`,
          [userId, 'backup', false, ipAddress]
        );
        throw new Error('Invalid or already used backup code');
      }

      // Mark code as used
      backupCodes[codeIndex].used = true;
      backupCodes[codeIndex].usedAt = new Date().toISOString();

      // Re-encrypt and update
      const backupCodesEncryptedNew = encryptionService.encryptField(
        JSON.stringify(backupCodes),
        'backup_codes'
      );

      await this.db.query(
        `UPDATE two_factor_setup SET backup_codes = $1 WHERE user_id = $2`,
        [encryptionService.serializeEncryptedData(backupCodesEncryptedNew), userId]
      );

      // Log successful attempt
      await this.db.query(
        `INSERT INTO two_factor_attempts (user_id, attempt_type, success, ip_address)
         VALUES ($1, $2, $3, $4)`,
        [userId, 'backup', true, ipAddress]
      );

      return true;
    } catch (error) {
      console.error('Backup code verification error:', error);
      throw error;
    }
  }

  /**
   * Disable 2FA for a user
   * @param {number} userId - User ID
   * @param {string} password - User password for confirmation
   * @returns {object} - Confirmation message
   */
  async disable2FA(userId, password) {
    try {
      // Verify password
      const userResult = await this.db.query(
        `SELECT password_hash FROM users WHERE id = $1`,
        [userId]
      );

      if (!userResult.rows.length) {
        throw new Error('User not found');
      }

      const encryptionService = require('./encryptionService');
      const isValid = await encryptionService.verifyPassword(
        password,
        userResult.rows[0].password_hash
      );

      if (!isValid) {
        throw new Error('Invalid password');
      }

      // Disable 2FA
      await this.db.query(
        `UPDATE two_factor_setup SET enabled = false WHERE user_id = $1`,
        [userId]
      );

      // Log the action
      await this.db.query(
        `INSERT INTO audit_logs (user_id, action_type, resource_type, success, action_details)
         VALUES ($1, $2, $3, $4, $5)`,
        [userId, 'disable_2fa', 'security', true, JSON.stringify({ disabledAt: new Date() })]
      );

      return {
        disabled: true,
        message: '2FA has been disabled. You can re-enable it anytime from your security settings.'
      };
    } catch (error) {
      console.error('2FA disable error:', error);
      throw error;
    }
  }

  /**
   * Get 2FA status for user
   * @param {number} userId - User ID
   * @returns {object} - 2FA status
   */
  async get2FAStatus(userId) {
    try {
      const result = await this.db.query(
        `SELECT enabled, method, setup_verified_at, last_used_at FROM two_factor_setup WHERE user_id = $1`,
        [userId]
      );

      if (!result.rows.length) {
        return {
          enabled: false,
          setup: false,
          message: '2FA not setup'
        };
      }

      const row = result.rows[0];
      return {
        enabled: row.enabled,
        method: row.method,
        setupVerified: !!row.setup_verified_at,
        lastUsed: row.last_used_at,
        message: row.enabled ? '2FA is enabled' : '2FA is setup but not enabled'
      };
    } catch (error) {
      console.error('Get 2FA status error:', error);
      throw error;
    }
  }

  /**
   * List all 2FA attempts for user (audit)
   * @param {number} userId - User ID
   * @param {number} limit - Number of records to return
   * @returns {array} - Array of 2FA attempts
   */
  async get2FAAttempts(userId, limit = 50) {
    try {
      const result = await this.db.query(
        `SELECT attempt_type, success, ip_address, created_at 
         FROM two_factor_attempts 
         WHERE user_id = $1 
         ORDER BY created_at DESC 
         LIMIT $2`,
        [userId, limit]
      );

      return result.rows;
    } catch (error) {
      console.error('Get 2FA attempts error:', error);
      throw error;
    }
  }

  /**
   * Generate new backup codes
   * @returns {array} - Array of backup codes
   */
  generateBackupCodes() {
    const codes = [];
    for (let i = 0; i < this.backupCodeCount; i++) {
      const code = crypto
        .randomBytes(4)
        .toString('hex')
        .toUpperCase()
        .substring(0, this.backupCodeLength);
      
      codes.push({
        code,
        used: false,
        usedAt: null,
        createdAt: new Date().toISOString()
      });
    }
    return codes;
  }

  /**
   * Verify TOTP code
   * @param {string} token - 6-digit code
   * @param {string} secret - Base32 encoded secret
   * @returns {boolean} - Whether code is valid
   */
  verifyTOTP(token, secret) {
    try {
      if (!token || token.length !== 6 || !/^\d+$/.test(token)) {
        return false;
      }

      // Decode secret from base32
      const decoder = new (require('base32.js')).Decoder();
      const secretBuffer = decoder.write(secret).finalize();

      // Check current and adjacent time windows (±1)
      const now = Math.floor(Date.now() / 1000);
      
      for (let i = -1; i <= 1; i++) {
        const timeCounter = Math.floor((now + i * this.totpWindow) / this.totpWindow);
        const hmac = crypto.createHmac('sha1', secretBuffer);
        hmac.update(Buffer.alloc(8));
        
        // Create time counter as 8-byte big-endian number
        const timeBuffer = Buffer.alloc(8);
        for (let j = 7; j >= 0; j--) {
          timeBuffer[j] = timeCounter & 0xff;
          timeCounter = timeCounter >> 8;
        }
        
        const hmacResult = crypto.createHmac('sha1', secretBuffer);
        hmacResult.update(timeBuffer);
        const digest = hmacResult.digest();

        // Extract dynamic code from HMAC
        const offset = digest[digest.length - 1] & 0x0f;
        const codeBytes = (digest[offset] & 0x7f) << 24
          | (digest[offset + 1] & 0xff) << 16
          | (digest[offset + 2] & 0xff) << 8
          | (digest[offset + 3] & 0xff);
        
        const code = (codeBytes % Math.pow(10, this.totpDigits))
          .toString()
          .padStart(this.totpDigits, '0');

        if (code === token) {
          return true;
        }
      }

      return false;
    } catch (error) {
      console.error('TOTP verification error:', error);
      return false;
    }
  }

  /**
   * Generate QR code data for setup
   * @param {string} secret - Base32 encoded secret
   * @param {number} userId - User ID
   * @returns {string} - otpauth URI for QR code
   */
  generateQRCodeData(secret, userId) {
    const issuer = 'PersonalTrainer';
    const accountName = `user_${userId}`;
    return `otpauth://totp/${issuer}:${accountName}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
  }

  /**
   * Check if user is in lockout (too many failed attempts)
   * @param {number} userId - User ID
   * @returns {boolean} - Whether user is locked out
   */
  async isUserLockedOut(userId) {
    try {
      const result = await this.db.query(
        `SELECT COUNT(*) as failed_count, MAX(created_at) as last_attempt
         FROM two_factor_attempts 
         WHERE user_id = $1 AND success = false AND created_at > NOW() - INTERVAL '15 minutes'`,
        [userId]
      );

      const { failed_count } = result.rows[0];
      return failed_count >= this.maxAttempts;
    } catch (error) {
      console.error('Check lockout error:', error);
      return false;
    }
  }
}

module.exports = TwoFactorAuthService;
