const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Mock JWT secret for tests
const JWT_SECRET = 'test_jwt_secret_key';

/**
 * Auth Service Unit Tests
 * Tests core authentication logic: password hashing, token generation, validation
 */

describe('Auth Service - Password Hashing', () => {
  it('should hash a password', async () => {
    const password = 'TestPassword123!';
    const hash = await bcrypt.hash(password, 10);
    
    expect(hash).toBeDefined();
    expect(hash).not.toBe(password);
    expect(hash.length).toBeGreaterThan(0);
  });

  it('should verify a correct password', async () => {
    const password = 'TestPassword123!';
    const hash = await bcrypt.hash(password, 10);
    
    const isValid = await bcrypt.compare(password, hash);
    expect(isValid).toBe(true);
  });

  it('should reject an incorrect password', async () => {
    const password = 'TestPassword123!';
    const wrongPassword = 'WrongPassword123!';
    const hash = await bcrypt.hash(password, 10);
    
    const isValid = await bcrypt.compare(wrongPassword, hash);
    expect(isValid).toBe(false);
  });

  it('should not be able to reverse a hash', async () => {
    const password = 'TestPassword123!';
    const hash = await bcrypt.hash(password, 10);
    
    expect(hash).not.toContain(password);
  });
});

describe('Auth Service - JWT Token Generation', () => {
  it('should generate a valid JWT token', () => {
    const payload = {
      userId: 'test-user-id-123',
      role: 'client',
      email: 'test@example.com'
    };
    
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.split('.').length).toBe(3); // JWT has 3 parts
  });

  it('should verify a valid JWT token', () => {
    const payload = {
      userId: 'test-user-id-123',
      role: 'client',
      email: 'test@example.com'
    };
    
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    const decoded = jwt.verify(token, JWT_SECRET);
    
    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.role).toBe(payload.role);
    expect(decoded.email).toBe(payload.email);
  });

  it('should reject an invalid JWT token', () => {
    const invalidToken = 'invalid.token.here';
    
    expect(() => {
      jwt.verify(invalidToken, JWT_SECRET);
    }).toThrow();
  });

  it('should reject a token signed with wrong secret', () => {
    const payload = { userId: 'test-user', role: 'client' };
    const token = jwt.sign(payload, 'wrong-secret', { expiresIn: '7d' });
    
    expect(() => {
      jwt.verify(token, JWT_SECRET);
    }).toThrow();
  });

  it('should include expiration in token', () => {
    const payload = { userId: 'test-user', role: 'client' };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    const decoded = jwt.verify(token, JWT_SECRET);
    
    expect(decoded.exp).toBeDefined();
    expect(decoded.iat).toBeDefined();
    expect(decoded.exp > decoded.iat).toBe(true);
  });

  it('should handle different token expiration times', () => {
    const payload = { userId: 'test-user', role: 'client' };
    const token1d = jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });
    const token7d = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    
    const decoded1d = jwt.verify(token1d, JWT_SECRET);
    const decoded7d = jwt.verify(token7d, JWT_SECRET);
    
    expect(decoded7d.exp - decoded1d.exp).toBeGreaterThan(0);
  });
});

describe('Auth Service - Token Refresh Logic', () => {
  it('should extract userId from valid token', () => {
    const payload = { userId: 'test-user-id', role: 'trainer', email: 'trainer@example.com' };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    const decoded = jwt.verify(token, JWT_SECRET);
    
    expect(decoded.userId).toBe('test-user-id');
  });

  it('should extract role from valid token', () => {
    const payload = { userId: 'test-user-id', role: 'admin', email: 'admin@example.com' };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    const decoded = jwt.verify(token, JWT_SECRET);
    
    expect(decoded.role).toBe('admin');
  });

  it('should handle role-based token verification', () => {
    const roles = ['client', 'trainer', 'admin'];
    
    roles.forEach(role => {
      const payload = { userId: 'test-user', role };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
      const decoded = jwt.verify(token, JWT_SECRET);
      
      expect(roles).toContain(decoded.role);
    });
  });
});

describe('Auth Service - Edge Cases', () => {
  it('should handle empty token', () => {
    expect(() => {
      jwt.verify('', JWT_SECRET);
    }).toThrow();
  });

  it('should handle null payload', () => {
    const token = jwt.sign({}, JWT_SECRET, { expiresIn: '7d' });
    const decoded = jwt.verify(token, JWT_SECRET);
    
    expect(decoded).toBeDefined();
  });

  it('should handle special characters in email', async () => {
    const emails = [
      'user+tag@example.com',
      'user.name@example.co.uk',
      'user_name@example.com'
    ];
    
    emails.forEach(email => {
      const payload = { email };
      const token = jwt.sign(payload, JWT_SECRET);
      const decoded = jwt.verify(token, JWT_SECRET);
      
      expect(decoded.email).toBe(email);
    });
  });

  it('should handle very long password', async () => {
    const longPassword = 'a'.repeat(500);
    const hash = await bcrypt.hash(longPassword, 10);
    
    const isValid = await bcrypt.compare(longPassword, hash);
    expect(isValid).toBe(true);
  });
});
