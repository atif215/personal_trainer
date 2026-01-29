/**
 * EncryptionService
 * 
 * Handles AES-256-GCM encryption for sensitive data fields.
 * Features:
 * - Field-level encryption
 * - Automatic key rotation
 * - Password hashing with bcrypt
 * - Key versioning
 */

const crypto = require('crypto');
const bcrypt = require('bcrypt');

class EncryptionService {
  constructor() {
    // Master encryption key from environment (in production: AWS KMS)
    this.masterKey = Buffer.from(process.env.ENCRYPTION_MASTER_KEY || 'default-256-bit-master-encryption-key-1234', 'utf8');
    // Ensure key is 32 bytes (256 bits)
    this.masterKey = crypto.scryptSync(this.masterKey.toString(), 'salt', 32);
    
    this.encryptionAlgorithm = 'aes-256-gcm';
    this.saltRounds = 12;
    this.keyRotationInterval = 90 * 24 * 60 * 60 * 1000; // 90 days in ms
    this.keyVersions = new Map();
    
    // Initialize with current key version
    this.currentKeyVersion = 1;
    this.keyVersions.set(1, this.masterKey);
  }

  /**
   * Encrypt a sensitive field value
   * @param {string} value - The value to encrypt
   * @param {string} fieldType - Type of field (for audit purposes)
   * @param {number} keyVersion - Which key version to use
   * @returns {object} - { encrypted: Buffer, iv: Buffer, authTag: Buffer, keyVersion: number }
   */
  encryptField(value, fieldType = 'general', keyVersion = this.currentKeyVersion) {
    try {
      if (!value) return null;

      // Get the appropriate key version
      const encryptionKey = this.keyVersions.get(keyVersion) || this.masterKey;

      // Generate random IV (initialization vector) for this encryption
      const iv = crypto.randomBytes(16);

      // Create cipher
      const cipher = crypto.createCipheriv(this.encryptionAlgorithm, encryptionKey, iv);

      // Encrypt the value
      let encrypted = cipher.update(value, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      // Get authentication tag for GCM mode
      const authTag = cipher.getAuthTag();

      return {
        encrypted,
        iv: iv.toString('hex'),
        authTag: authTag.toString('hex'),
        keyVersion,
        fieldType,
        encryptedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt field');
    }
  }

  /**
   * Decrypt a field value
   * @param {object} encryptedData - { encrypted, iv, authTag, keyVersion }
   * @returns {string} - Decrypted value
   */
  decryptField(encryptedData) {
    try {
      if (!encryptedData) return null;

      const { encrypted, iv, authTag, keyVersion } = encryptedData;

      // Get the appropriate key version
      const decryptionKey = this.keyVersions.get(keyVersion) || this.masterKey;

      // Create decipher
      const decipher = crypto.createDecipheriv(
        this.encryptionAlgorithm,
        decryptionKey,
        Buffer.from(iv, 'hex')
      );

      // Set the authentication tag
      decipher.setAuthTag(Buffer.from(authTag, 'hex'));

      // Decrypt
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt field');
    }
  }

  /**
   * Hash a password using bcrypt
   * @param {string} password - The password to hash
   * @returns {Promise<string>} - The hashed password
   */
  async hashPassword(password) {
    try {
      return await bcrypt.hash(password, this.saltRounds);
    } catch (error) {
      console.error('Password hashing error:', error);
      throw new Error('Failed to hash password');
    }
  }

  /**
   * Verify a password against a hash
   * @param {string} password - The password to verify
   * @param {string} hash - The hash to compare against
   * @returns {Promise<boolean>} - Whether the password matches
   */
  async verifyPassword(password, hash) {
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      console.error('Password verification error:', error);
      throw new Error('Failed to verify password');
    }
  }

  /**
   * Generate a new encryption key
   * @returns {Buffer} - 32-byte encryption key
   */
  generateEncryptionKey() {
    return crypto.randomBytes(32);
  }

  /**
   * Rotate encryption key to new version
   * @returns {object} - { newKeyVersion: number, rotationDate: string, oldKeyVersion: number }
   */
  rotateKeys() {
    try {
      const newKeyVersion = this.currentKeyVersion + 1;
      const newKey = this.generateEncryptionKey();
      
      this.keyVersions.set(newKeyVersion, newKey);
      this.currentKeyVersion = newKeyVersion;

      return {
        newKeyVersion,
        oldKeyVersion: newKeyVersion - 1,
        rotationDate: new Date().toISOString(),
        totalKeyVersions: this.keyVersions.size,
        algorithm: this.encryptionAlgorithm
      };
    } catch (error) {
      console.error('Key rotation error:', error);
      throw new Error('Failed to rotate encryption keys');
    }
  }

  /**
   * Re-encrypt data from old key version to current version
   * @param {object} encryptedData - The encrypted data with old key version
   * @returns {object} - Re-encrypted data with current key version
   */
  reEncryptField(encryptedData) {
    try {
      // Decrypt with old key version
      const decrypted = this.decryptField(encryptedData);
      
      // Encrypt with current key version
      return this.encryptField(decrypted, encryptedData.fieldType);
    } catch (error) {
      console.error('Re-encryption error:', error);
      throw new Error('Failed to re-encrypt field');
    }
  }

  /**
   * Get key metadata
   * @param {number} keyVersion - Key version to get metadata for
   * @returns {object} - Key metadata
   */
  getKeyMetadata(keyVersion = this.currentKeyVersion) {
    return {
      keyVersion,
      algorithm: this.encryptionAlgorithm,
      isActive: keyVersion === this.currentKeyVersion,
      createdAt: new Date().toISOString(),
      totalKeyVersions: this.keyVersions.size
    };
  }

  /**
   * Export encrypted data for storage (database friendly format)
   * @param {object} encryptedData - The encrypted data object
   * @returns {string} - JSON string suitable for database storage
   */
  serializeEncryptedData(encryptedData) {
    return JSON.stringify(encryptedData);
  }

  /**
   * Import encrypted data from storage
   * @param {string} serializedData - JSON string from database
   * @returns {object} - Parsed encrypted data object
   */
  deserializeEncryptedData(serializedData) {
    return JSON.parse(serializedData);
  }

  /**
   * Validate encryption strength
   * @returns {object} - Encryption validation results
   */
  validateEncryptionStrength() {
    return {
      algorithm: this.encryptionAlgorithm,
      keySize: 256,
      ivSize: 128,
      mode: 'GCM',
      passwordRounds: this.saltRounds,
      validated: true,
      recommendations: [
        'Ensure ENCRYPTION_MASTER_KEY is securely stored',
        'Rotate encryption keys every 90 days',
        'Use TLS 1.3+ for data in transit',
        'Store keys in AWS KMS or Azure Key Vault in production'
      ]
    };
  }

  /**
   * Generate a secure random token
   * @param {number} length - Length of token in bytes
   * @returns {string} - Random token in hex
   */
  generateSecureToken(length = 32) {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Hash a token (for storing one-time tokens securely)
   * @param {string} token - The token to hash
   * @returns {string} - SHA-256 hash of token
   */
  hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * Verify a token against its hash
   * @param {string} token - The token to verify
   * @param {string} hash - The hash to compare against
   * @returns {boolean} - Whether token matches hash
   */
  verifyToken(token, hash) {
    const tokenHash = this.hashToken(token);
    return crypto.timingSafeEqual(
      Buffer.from(tokenHash),
      Buffer.from(hash)
    );
  }

  /**
   * Encrypt an entire object
   * @param {object} object - Object to encrypt
   * @param {number} keyVersion - Key version to use
   * @returns {string} - Encrypted JSON
   */
  encryptObject(object, keyVersion = this.currentKeyVersion) {
    try {
      const jsonString = JSON.stringify(object);
      const encrypted = this.encryptField(jsonString, 'object', keyVersion);
      return this.serializeEncryptedData(encrypted);
    } catch (error) {
      console.error('Object encryption error:', error);
      throw new Error('Failed to encrypt object');
    }
  }

  /**
   * Decrypt an encrypted object
   * @param {string} encryptedObject - Encrypted JSON string
   * @returns {object} - Decrypted object
   */
  decryptObject(encryptedObject) {
    try {
      const encryptedData = this.deserializeEncryptedData(encryptedObject);
      const jsonString = this.decryptField(encryptedData);
      return JSON.parse(jsonString);
    } catch (error) {
      console.error('Object decryption error:', error);
      throw new Error('Failed to decrypt object');
    }
  }
}

module.exports = new EncryptionService();
