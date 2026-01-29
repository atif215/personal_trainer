const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');
const { authenticate, authorize } = require('../../middleware/auth');

/**
 * Auth Middleware Integration Tests
 * Tests JWT verification and role-based access control
 */

describe('Auth Middleware - JWT Verification', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
  });

  it('should authenticate with valid token', (done) => {
    const token = jwt.sign(
      { userId: 'user-123', role: 'client' },
      process.env.JWT_SECRET || 'test_secret',
      { expiresIn: '7d' }
    );

    app.get('/protected', authenticate, (req, res) => {
      res.json({ userId: req.userId });
    });

    request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.userId).toBe('user-123');
        done();
      });
  });

  it('should reject request without token', (done) => {
    app.get('/protected', authenticate, (req, res) => {
      res.json({ success: true });
    });

    request(app)
      .get('/protected')
      .expect(401)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.error).toBe('No token provided');
        done();
      });
  });

  it('should reject request with invalid token', (done) => {
    app.get('/protected', authenticate, (req, res) => {
      res.json({ success: true });
    });

    request(app)
      .get('/protected')
      .set('Authorization', 'Bearer invalid.token.here')
      .expect(401)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.error).toBe('Invalid token');
        done();
      });
  });

  it('should reject malformed authorization header', (done) => {
    const token = jwt.sign(
      { userId: 'user-123', role: 'client' },
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get('/protected', authenticate, (req, res) => {
      res.json({ success: true });
    });

    request(app)
      .get('/protected')
      .set('Authorization', token) // Missing 'Bearer ' prefix
      .expect(401)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.error).toBe('Invalid token');
        done();
      });
  });
});

describe('Auth Middleware - Role-Based Access Control', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
  });

  it('should allow client role to access client route', (done) => {
    const token = jwt.sign(
      { userId: 'user-123', role: 'client' },
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get(
      '/client-only',
      authenticate,
      authorize(['client']),
      (req, res) => {
        res.json({ success: true });
      }
    );

    request(app)
      .get('/client-only')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.success).toBe(true);
        done();
      });
  });

  it('should deny trainer role from client route', (done) => {
    const token = jwt.sign(
      { userId: 'user-123', role: 'trainer' },
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get(
      '/client-only',
      authenticate,
      authorize(['client']),
      (req, res) => {
        res.json({ success: true });
      }
    );

    request(app)
      .get('/client-only')
      .set('Authorization', `Bearer ${token}`)
      .expect(403)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.error).toBe('Insufficient permissions');
        done();
      });
  });

  it('should allow multiple roles to access same route', (done) => {
    const trainerToken = jwt.sign(
      { userId: 'user-123', role: 'trainer' },
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get(
      '/trainer-admin',
      authenticate,
      authorize(['trainer', 'admin']),
      (req, res) => {
        res.json({ success: true });
      }
    );

    request(app)
      .get('/trainer-admin')
      .set('Authorization', `Bearer ${trainerToken}`)
      .expect(200)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.success).toBe(true);
        done();
      });
  });

  it('should deny admin-only access to client', (done) => {
    const clientToken = jwt.sign(
      { userId: 'user-123', role: 'client' },
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get(
      '/admin-only',
      authenticate,
      authorize(['admin']),
      (req, res) => {
        res.json({ success: true });
      }
    );

    request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(403)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.error).toBe('Insufficient permissions');
        done();
      });
  });

  it('should extract userId from authenticated request', (done) => {
    const token = jwt.sign(
      { userId: 'special-user-id', role: 'client' },
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get('/get-user-id', authenticate, (req, res) => {
      res.json({ userId: req.userId });
    });

    request(app)
      .get('/get-user-id')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.userId).toBe('special-user-id');
        done();
      });
  });

  it('should extract userRole from authenticated request', (done) => {
    const token = jwt.sign(
      { userId: 'user-123', role: 'trainer' },
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get('/get-role', authenticate, (req, res) => {
      res.json({ userRole: req.userRole });
    });

    request(app)
      .get('/get-role')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .end((err, res) => {
        if (err) return done(err);
        expect(res.body.userRole).toBe('trainer');
        done();
      });
  });
});

describe('Auth Middleware - Edge Cases', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
  });

  it('should handle authorization header with extra spaces', (done) => {
    const token = jwt.sign(
      { userId: 'user-123', role: 'client' },
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get('/protected', authenticate, (req, res) => {
      res.json({ userId: req.userId });
    });

    request(app)
      .get('/protected')
      .set('Authorization', `Bearer  ${token}`) // Extra space
      .expect(401)
      .end(done);
  });

  it('should handle uppercase Bearer keyword', (done) => {
    const token = jwt.sign(
      { userId: 'user-123', role: 'client' },
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get('/protected', authenticate, (req, res) => {
      res.json({ userId: req.userId });
    });

    // Note: typical implementation is case-sensitive, should accept 'Bearer'
    request(app)
      .get('/protected')
      .set('Authorization', `BEARER ${token}`) // Uppercase
      .expect(401)
      .end(done);
  });

  it('should handle missing userRole gracefully', (done) => {
    const tokenWithoutRole = jwt.sign(
      { userId: 'user-123' }, // No role
      process.env.JWT_SECRET || 'test_secret'
    );

    app.get(
      '/check-role',
      authenticate,
      authorize(['admin']),
      (req, res) => {
        res.json({ success: true });
      }
    );

    request(app)
      .get('/check-role')
      .set('Authorization', `Bearer ${tokenWithoutRole}`)
      .expect(403)
      .end(done);
  });
});
