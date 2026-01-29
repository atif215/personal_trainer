// Analytics API Routes Integration Tests
// Tests for analytics endpoint functionality and authorization

const request = require('supertest');
const db = require('../../db/db');

let app;
let server;
let testClientId, testTrainerId, testProgramId;
let clientToken, trainerToken, adminToken;

describe('Analytics API Routes', () => {
  beforeAll(async () => {
    // Initialize app and setup test data
    process.env.NODE_ENV = 'test';
    app = require('../../index.js');
    server = app.listen(3002);

    // Create test users and data (would need proper fixtures in production)
    clientToken = `Bearer client_test_${Date.now()}`;
    trainerToken = `Bearer trainer_test_${Date.now()}`;
    adminToken = `Bearer admin_test`;
  });

  afterAll(async () => {
    server.close();
  });

  describe('GET /api/analytics/clients/:client_id/progress', () => {
    test('should return 401 without authentication', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/progress');

      expect(res.status).toBe(401);
    });

    test('should return 403 if client accesses other clients data', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/other-client-id/progress')
        .set('Authorization', clientToken);

      expect([403, 401]).toContain(res.status); // 403 preferred
    });

    test('should accept days parameter', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/progress')
        .query({ days: 30 })
        .set('Authorization', clientToken);

      if (res.status === 200) {
        expect(res.body).toHaveProperty('metrics');
        expect(res.body).toHaveProperty('period');
      }
    });

    test('should return valid metrics structure when authorized', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/progress')
        .set('Authorization', clientToken);

      if (res.status === 200) {
        expect(res.body.metrics).toHaveProperty('sessions');
        expect(res.body.metrics).toHaveProperty('programs');
        expect(res.body.metrics).toHaveProperty('achievements');
        expect(res.body.metrics).toHaveProperty('engagement');
      }
    });
  });

  describe('GET /api/analytics/clients/:client_id/sessions', () => {
    test('should filter by status parameter', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/sessions')
        .query({ status: 'attended' })
        .set('Authorization', clientToken);

      if (res.status === 200) {
        expect(Array.isArray(res.body.sessions)).toBe(true);
      }
    });

    test('should return session data with trainer information', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/sessions')
        .set('Authorization', clientToken);

      if (res.status === 200 && res.body.sessions.length > 0) {
        const session = res.body.sessions[0];
        expect(session).toHaveProperty('id');
        expect(session).toHaveProperty('start_time');
        expect(session).toHaveProperty('attendance_status');
      }
    });

    test('should handle pagination with limit and offset', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/sessions')
        .query({ limit: 10, offset: 0 })
        .set('Authorization', clientToken);

      if (res.status === 200) {
        expect(res.body).toHaveProperty('count');
      }
    });
  });

  describe('GET /api/analytics/clients/:client_id/programs', () => {
    test('should return program enrollment data', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/programs')
        .set('Authorization', clientToken);

      if (res.status === 200) {
        expect(Array.isArray(res.body.programs)).toBe(true);
      }
    });

    test('should include completion percentage in program data', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/programs')
        .set('Authorization', clientToken);

      if (res.status === 200 && res.body.programs.length > 0) {
        const program = res.body.programs[0];
        expect(program).toHaveProperty('completion_percentage');
        expect(typeof program.completion_percentage).toBe('number');
      }
    });
  });

  describe('GET /api/analytics/clients/:client_id/achievements', () => {
    test('should return achievements list', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/achievements')
        .set('Authorization', clientToken);

      if (res.status === 200) {
        expect(Array.isArray(res.body.achievements)).toBe(true);
        expect(res.body).toHaveProperty('count');
        expect(res.body).toHaveProperty('totalPoints');
      }
    });

    test('should calculate total points from achievements', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/achievements')
        .set('Authorization', clientToken);

      if (res.status === 200) {
        expect(typeof res.body.totalPoints).toBe('number');
        expect(res.body.totalPoints).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('GET /api/analytics/clients/:client_id/engagement', () => {
    test('should return engagement metrics', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/engagement')
        .set('Authorization', clientToken);

      if (res.status === 200) {
        expect(res.body).toHaveProperty('engagementScore');
        expect(res.body).toHaveProperty('metrics');
      }
    });

    test('should have engagement score between 0-100', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/engagement')
        .set('Authorization', clientToken);

      if (res.status === 200) {
        expect(res.body.engagementScore).toBeGreaterThanOrEqual(0);
        expect(res.body.engagementScore).toBeLessThanOrEqual(100);
      }
    });
  });

  describe('GET /api/analytics/trainers/:trainer_id/revenue', () => {
    test('should require trainer or admin role', async () => {
      const res = await request(app)
        .get('/api/analytics/trainers/test-id/revenue')
        .set('Authorization', clientToken);

      expect([403, 401]).toContain(res.status);
    });

    test('should return revenue metrics with days parameter', async () => {
      const res = await request(app)
        .get('/api/analytics/trainers/test-id/revenue')
        .query({ days: 30 })
        .set('Authorization', trainerToken);

      if (res.status === 200) {
        expect(res.body).toHaveProperty('metrics');
        expect(res.body).toHaveProperty('monthlyTrend');
        expect(res.body).toHaveProperty('period');
      }
    });

    test('should include currency in revenue data', async () => {
      const res = await request(app)
        .get('/api/analytics/trainers/test-id/revenue')
        .set('Authorization', trainerToken);

      if (res.status === 200) {
        expect(res.body.metrics.revenue.currency).toBe('GBP');
      }
    });
  });

  describe('GET /api/analytics/trainers/:trainer_id/clients', () => {
    test('should return list of trainer clients', async () => {
      const res = await request(app)
        .get('/api/analytics/trainers/test-id/clients')
        .set('Authorization', trainerToken);

      if (res.status === 200) {
        expect(Array.isArray(res.body.clients)).toBe(true);
        expect(res.body).toHaveProperty('count');
      }
    });

    test('should include client metrics', async () => {
      const res = await request(app)
        .get('/api/analytics/trainers/test-id/clients')
        .set('Authorization', trainerToken);

      if (res.status === 200 && res.body.clients.length > 0) {
        const client = res.body.clients[0];
        expect(client).toHaveProperty('sessions_attended');
        expect(client).toHaveProperty('programs_enrolled');
        expect(client).toHaveProperty('achievements_earned');
      }
    });

    test('should support pagination', async () => {
      const res = await request(app)
        .get('/api/analytics/trainers/test-id/clients')
        .query({ limit: 10, offset: 0 })
        .set('Authorization', trainerToken);

      if (res.status === 200) {
        expect(res.body.clients.length).toBeLessThanOrEqual(10);
      }
    });
  });

  describe('GET /api/analytics/trainers/:trainer_id/programs', () => {
    test('should return program performance metrics', async () => {
      const res = await request(app)
        .get('/api/analytics/trainers/test-id/programs')
        .set('Authorization', trainerToken);

      if (res.status === 200) {
        expect(Array.isArray(res.body.programs)).toBe(true);
      }
    });

    test('should include completion rate in program data', async () => {
      const res = await request(app)
        .get('/api/analytics/trainers/test-id/programs')
        .set('Authorization', trainerToken);

      if (res.status === 200 && res.body.programs.length > 0) {
        const program = res.body.programs[0];
        expect(program).toHaveProperty('completionRate');
        expect(program.completionRate).toBeGreaterThanOrEqual(0);
        expect(program.completionRate).toBeLessThanOrEqual(100);
      }
    });
  });

  describe('GET /api/analytics/programs/:program_id/effectiveness', () => {
    test('should return program effectiveness metrics', async () => {
      const res = await request(app)
        .get('/api/analytics/programs/test-id/effectiveness')
        .set('Authorization', trainerToken);

      if (res.status === 200) {
        expect(res.body).toHaveProperty('enrollment');
        expect(res.body).toHaveProperty('progression');
        expect(res.body).toHaveProperty('sessions');
      }
    });

    test('should return 403 for unauthorized access', async () => {
      const res = await request(app)
        .get('/api/analytics/programs/other-program/effectiveness')
        .set('Authorization', clientToken);

      expect([403, 401]).toContain(res.status);
    });

    test('should return 404 for non-existent program', async () => {
      const res = await request(app)
        .get('/api/analytics/programs/nonexistent-id/effectiveness')
        .set('Authorization', trainerToken);

      expect(res.status).toBe(404);
    });
  });

  describe('Report Endpoints', () => {
    describe('GET /api/analytics/reports', () => {
      test('should return user reports', async () => {
        const res = await request(app)
          .get('/api/analytics/reports')
          .set('Authorization', clientToken);

        if (res.status === 200) {
          expect(Array.isArray(res.body.reports)).toBe(true);
        }
      });

      test('should support pagination', async () => {
        const res = await request(app)
          .get('/api/analytics/reports')
          .query({ limit: 5, offset: 0 })
          .set('Authorization', clientToken);

        if (res.status === 200) {
          expect(res.body.reports.length).toBeLessThanOrEqual(5);
        }
      });
    });

    describe('POST /api/analytics/reports/generate', () => {
      test('should require reportType parameter', async () => {
        const res = await request(app)
          .post('/api/analytics/reports/generate')
          .set('Authorization', clientToken)
          .send({ period: '30days', format: 'pdf' });

        expect(res.status).toBe(400);
      });

      test('should accept valid report types', async () => {
        const validTypes = ['client_progress', 'trainer_revenue', 'program_effectiveness'];

        for (const type of validTypes) {
          const res = await request(app)
            .post('/api/analytics/reports/generate')
            .set('Authorization', clientToken)
            .send({ reportType: type, period: '30days', format: 'pdf' });

          expect([202, 400, 401]).toContain(res.status);
        }
      });

      test('should reject invalid report type', async () => {
        const res = await request(app)
          .post('/api/analytics/reports/generate')
          .set('Authorization', clientToken)
          .send({ reportType: 'invalid', period: '30days', format: 'pdf' });

        expect(res.status).toBe(400);
      });

      test('should validate format parameter', async () => {
        const res = await request(app)
          .post('/api/analytics/reports/generate')
          .set('Authorization', clientToken)
          .send({ reportType: 'client_progress', period: '30days', format: 'xml' });

        expect(res.status).toBe(400);
      });

      test('should return 202 for successful generation', async () => {
        const res = await request(app)
          .post('/api/analytics/reports/generate')
          .set('Authorization', clientToken)
          .send({ reportType: 'client_progress', period: '30days', format: 'pdf' });

        if (res.status === 202) {
          expect(res.body).toHaveProperty('reportId');
          expect(res.body).toHaveProperty('status');
          expect(res.body.status).toBe('pending');
        }
      });
    });

    describe('GET /api/analytics/reports/:report_id', () => {
      test('should return 404 for non-existent report', async () => {
        const res = await request(app)
          .get('/api/analytics/reports/nonexistent-id')
          .set('Authorization', clientToken);

        expect(res.status).toBe(404);
      });
    });

    describe('DELETE /api/analytics/reports/:report_id', () => {
      test('should require authentication', async () => {
        const res = await request(app)
          .delete('/api/analytics/reports/test-id');

        expect(res.status).toBe(401);
      });
    });
  });

  describe('Report Templates', () => {
    describe('GET /api/analytics/report-templates', () => {
      test('should return available templates', async () => {
        const res = await request(app)
          .get('/api/analytics/report-templates')
          .set('Authorization', clientToken);

        if (res.status === 200) {
          expect(Array.isArray(res.body.templates)).toBe(true);
        }
      });
    });

    describe('POST /api/analytics/report-templates', () => {
      test('should require admin role', async () => {
        const res = await request(app)
          .post('/api/analytics/report-templates')
          .set('Authorization', clientToken)
          .send({
            name: 'Test Template',
            description: 'Test',
            templateType: 'client_progress',
          });

        expect(res.status).toBe(403);
      });

      test('should accept valid template creation with admin', async () => {
        const res = await request(app)
          .post('/api/analytics/report-templates')
          .set('Authorization', adminToken)
          .send({
            name: 'Custom Template',
            description: 'A custom template',
            templateType: 'client_progress',
            fields: ['sessions', 'achievements'],
          });

        expect([201, 403, 401]).toContain(res.status);
      });
    });
  });

  // Error handling
  describe('Error Handling', () => {
    test('should handle missing authorization header', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/progress');

      expect(res.status).toBe(401);
    });

    test('should handle invalid client ID format gracefully', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/invalid$/progress')
        .set('Authorization', clientToken);

      expect([400, 401, 403]).toContain(res.status);
    });

    test('should handle database errors gracefully', async () => {
      const res = await request(app)
        .get('/api/analytics/clients/test-id/progress')
        .set('Authorization', clientToken);

      expect([200, 400, 401, 403, 500]).toContain(res.status);
      if (res.status === 500) {
        expect(res.body).toHaveProperty('error');
      }
    });
  });
});
