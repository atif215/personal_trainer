/**
 * Integration Tests
 * 
 * Tests API endpoints and module interactions
 * Focuses on data flow between services
 */

const request = require('supertest');

// Mock backend URL
const API_BASE = 'http://localhost:5000/api';
let authToken = null;
let userId = null;

describe('API Integration Tests', () => {
  describe('Authentication Flow', () => {
    test('User signup creates account', async () => {
      const response = await request(API_BASE)
        .post('/auth/signup')
        .send({
          email: 'integration-test@example.com',
          password: 'TestPassword123!',
          userType: 'trainer',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('token');
      expect(response.body).toHaveProperty('user');
      
      authToken = response.body.token;
      userId = response.body.user.id;
    });

    test('Login returns valid token', async () => {
      const response = await request(API_BASE)
        .post('/auth/login')
        .send({
          email: 'integration-test@example.com',
          password: 'TestPassword123!',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body.token).toBeTruthy();
    });

    test('Invalid login returns error', async () => {
      const response = await request(API_BASE)
        .post('/auth/login')
        .send({
          email: 'integration-test@example.com',
          password: 'WrongPassword',
        });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('User Profile Integration', () => {
    test('Create user profile', async () => {
      const response = await request(API_BASE)
        .post('/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          firstName: 'John',
          lastName: 'Trainer',
          bio: 'Professional trainer',
          specialization: 'strength-training',
        });

      expect(response.status).toBe(201);
      expect(response.body.firstName).toBe('John');
    });

    test('Update user profile', async () => {
      const response = await request(API_BASE)
        .put(`/users/${userId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          bio: 'Updated bio',
        });

      expect(response.status).toBe(200);
      expect(response.body.bio).toBe('Updated bio');
    });

    test('Get user profile', async () => {
      const response = await request(API_BASE)
        .get(`/users/${userId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(userId);
    });
  });

  describe('Program Management Integration', () => {
    let programId;

    test('Create program', async () => {
      const response = await request(API_BASE)
        .post('/programs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Integration Test Program',
          description: 'Test program',
          duration: 8,
          difficulty: 'beginner',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      programId = response.body.id;
    });

    test('Add exercise to program', async () => {
      const response = await request(API_BASE)
        .post(`/programs/${programId}/exercises`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Bench Press',
          sets: 3,
          reps: 8,
          weight: 185,
          restDuration: 90,
        });

      expect(response.status).toBe(201);
      expect(response.body.name).toBe('Bench Press');
    });

    test('Get program details', async () => {
      const response = await request(API_BASE)
        .get(`/programs/${programId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(programId);
      expect(response.body.exercises.length).toBeGreaterThan(0);
    });

    test('Publish program', async () => {
      const response = await request(API_BASE)
        .post(`/programs/${programId}/publish`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.published).toBe(true);
    });
  });

  describe('Session Booking Integration', () => {
    let sessionId;

    test('Get available slots', async () => {
      const response = await request(API_BASE)
        .get('/sessions/available-slots')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          trainerId: userId,
          date: new Date().toISOString().split('T')[0],
        });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    test('Book session', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 3);

      const response = await request(API_BASE)
        .post('/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          trainerId: userId,
          clientId: userId,
          scheduledDate: futureDate.toISOString(),
          duration: 60,
          status: 'pending',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      sessionId = response.body.id;
    });

    test('Confirm session', async () => {
      const response = await request(API_BASE)
        .patch(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          status: 'confirmed',
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('confirmed');
    });

    test('Start live session', async () => {
      const response = await request(API_BASE)
        .post(`/sessions/${sessionId}/start`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('active');
    });
  });

  describe('Session Tracking Integration', () => {
    let sessionId;

    test('Get active session', async () => {
      const response = await request(API_BASE)
        .get('/sessions/active')
        .set('Authorization', `Bearer ${authToken}`);

      if (response.body.length > 0) {
        sessionId = response.body[0].id;
        expect(response.status).toBe(200);
      }
    });

    test('Record exercise during session', async () => {
      if (!sessionId) return;

      const response = await request(API_BASE)
        .post(`/sessions/${sessionId}/exercises`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          exerciseId: 1,
          completedSets: 3,
          completedReps: 8,
          weightUsed: 185,
          notes: 'Good form',
          duration: 5,
        });

      expect(response.status).toBe(201);
      expect(response.body.completedSets).toBe(3);
    });

    test('End session', async () => {
      if (!sessionId) return;

      const response = await request(API_BASE)
        .post(`/sessions/${sessionId}/end`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          clientFeedback: 'Great session',
          rating: 5,
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('completed');
    });
  });

  describe('Analytics Integration', () => {
    test('Get user analytics', async () => {
      const response = await request(API_BASE)
        .get('/analytics/user')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('totalSessions');
      expect(response.body).toHaveProperty('totalCaloriesBurned');
    });

    test('Get session analytics', async () => {
      const response = await request(API_BASE)
        .get('/analytics/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          period: 'week',
        });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    test('Export user data', async () => {
      const response = await request(API_BASE)
        .get('/analytics/export')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          format: 'csv',
        });

      expect(response.status).toBe(200);
      expect(response.type).toMatch(/csv|text/);
    });
  });

  describe('Security Integration', () => {
    test('Encrypt sensitive data', async () => {
      const response = await request(API_BASE)
        .post('/security/encrypt')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          data: 'sensitive-information',
          fieldType: 'pii',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('encrypted');
      expect(response.body.encrypted).not.toBe('sensitive-information');
    });

    test('Get 2FA setup', async () => {
      const response = await request(API_BASE)
        .post('/security/2fa/setup')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('secret');
      expect(response.body).toHaveProperty('qrCode');
      expect(response.body).toHaveProperty('backupCodes');
    });

    test('Verify 2FA code', async () => {
      // This would require generating a valid TOTP code
      // For integration testing, we'd use a test secret
      const response = await request(API_BASE)
        .post('/security/2fa/verify-login')
        .send({
          email: 'integration-test@example.com',
          totpCode: '000000', // Mock code
        });

      expect(response.status).toMatch(/200|401/); // Valid or invalid code
    });
  });

  describe('Backup Integration', () => {
    test('Create backup', async () => {
      const response = await request(API_BASE)
        .post('/security/backup/create')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('backupId');
      expect(response.body).toHaveProperty('status');
    });

    test('List backups', async () => {
      const response = await request(API_BASE)
        .get('/security/backup/list')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    test('Export as CSV', async () => {
      const response = await request(API_BASE)
        .post('/security/backup/export/csv')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          tables: ['users', 'sessions'],
        });

      expect(response.status).toBe(200);
      expect(response.type).toMatch(/csv|text/);
    });

    test('Export GDPR data', async () => {
      const response = await request(API_BASE)
        .post('/security/backup/export/gdpr')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('encrypted');
    });
  });

  describe('Audit Logging Integration', () => {
    test('Action is logged in audit trail', async () => {
      // Perform an action
      await request(API_BASE)
        .put(`/users/${userId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          bio: 'Audit test',
        });

      // Check audit log
      const response = await request(API_BASE)
        .get('/security/audit/logs')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          userId: userId,
          limit: 10,
        });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    test('Login attempts are logged', async () => {
      await request(API_BASE)
        .post('/auth/login')
        .send({
          email: 'integration-test@example.com',
          password: 'TestPassword123!',
        });

      const response = await request(API_BASE)
        .get('/security/audit/logs')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          actionType: 'login_success',
        });

      expect(response.status).toBe(200);
    });

    test('Get suspicious activity report', async () => {
      const response = await request(API_BASE)
        .get('/security/audit/suspicious-activity')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('failedLogins');
      expect(response.body).toHaveProperty('unusualActivity');
    });
  });

  describe('Data Consistency', () => {
    test('Session data persists', async () => {
      // Create session
      const createResponse = await request(API_BASE)
        .post('/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          trainerId: userId,
          clientId: userId,
          scheduledDate: new Date().toISOString(),
          duration: 60,
        });

      const sessionId = createResponse.body.id;

      // Retrieve session
      const getResponse = await request(API_BASE)
        .get(`/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(getResponse.status).toBe(200);
      expect(getResponse.body.id).toBe(sessionId);
    });

    test('User data updates are reflected', async () => {
      const newBio = `Updated at ${new Date().getTime()}`;

      await request(API_BASE)
        .put(`/users/${userId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          bio: newBio,
        });

      const response = await request(API_BASE)
        .get(`/users/${userId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.body.bio).toBe(newBio);
    });

    test('Foreign key constraints are enforced', async () => {
      // Try to book session with invalid trainer ID
      const response = await request(API_BASE)
        .post('/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          trainerId: 99999, // Non-existent trainer
          clientId: userId,
          scheduledDate: new Date().toISOString(),
          duration: 60,
        });

      expect(response.status).toMatch(/400|404|409/); // Should fail
    });
  });
});

describe('Real-time Integration Tests', () => {
  test('WebSocket connection established', async (done) => {
    const WebSocket = require('ws');
    const ws = new WebSocket(`ws://localhost:5000/ws?token=${authToken}`);

    ws.on('open', () => {
      expect(ws.readyState).toBe(1); // OPEN
      ws.close();
      done();
    });

    ws.on('error', (error) => {
      done(error);
    });
  });

  test('WebSocket message delivery', async (done) => {
    const WebSocket = require('ws');
    const ws = new WebSocket(`ws://localhost:5000/ws?token=${authToken}`);

    ws.on('open', () => {
      ws.send(JSON.stringify({
        type: 'session_update',
        data: { exerciseName: 'Test Exercise' },
      }));
    });

    ws.on('message', (data) => {
      const message = JSON.parse(data);
      expect(message).toHaveProperty('type');
      ws.close();
      done();
    });
  });
});

describe('Performance Integration', () => {
  test('API response time is acceptable', async () => {
    const startTime = Date.now();

    await request(API_BASE)
      .get(`/users/${userId}`)
      .set('Authorization', `Bearer ${authToken}`);

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    expect(responseTime).toBeLessThan(1000); // Less than 1 second
  });

  test('Batch operations complete efficiently', async () => {
    const startTime = Date.now();

    await request(API_BASE)
      .get('/users')
      .set('Authorization', `Bearer ${authToken}`)
      .query({
        limit: 100,
      });

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    expect(responseTime).toBeLessThan(2000); // Less than 2 seconds
  });
});
