const request = require('supertest');
const express = require('express');
const db = require('../../db/db');
const unlockRulesRoutes = require('../unlock-rules');

// Mock the database
jest.mock('../../db/db');

// Create test app
const app = express();
app.use(express.json());

// Mock authentication middleware
app.use((req, res, next) => {
  req.user = {
    id: 'trainer-123',
    role: 'trainer',
  };
  next();
});

app.use('/api/unlock-rules', unlockRulesRoutes);

describe('Unlock Rules Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/unlock-rules - Create Unlock Rule', () => {
    test('should create time-based unlock rule', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = { rows: [{ id: 'content-123' }] };
      const mockRule = {
        rows: [{
          id: 'rule-123',
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'time_based',
          unlock_date: '2026-02-01T00:00:00Z',
          created_at: new Date().toISOString(),
        }],
      };
      const mockNoExistingRule = { rows: [] };

      db.query
        .mockResolvedValueOnce(mockProgram)
        .mockResolvedValueOnce(mockContent)
        .mockResolvedValueOnce(mockNoExistingRule)
        .mockResolvedValueOnce(mockRule)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'time_based',
          unlock_date: '2026-02-01T00:00:00Z',
        });

      expect(res.status).toBe(201);
      expect(res.body.rule_type).toBe('time_based');
      expect(res.body.unlock_date).toBe('2026-02-01T00:00:00Z');
    });

    test('should create completion-based unlock rule', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = { rows: [{ id: 'content-123' }] };
      const mockRule = {
        rows: [{
          id: 'rule-123',
          rule_type: 'completion_based',
          completion_percentage_required: 80,
        }],
      };
      const mockNoExistingRule = { rows: [] };

      db.query
        .mockResolvedValueOnce(mockProgram)
        .mockResolvedValueOnce(mockContent)
        .mockResolvedValueOnce(mockNoExistingRule)
        .mockResolvedValueOnce(mockRule)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'completion_based',
          completion_percentage_required: 80,
        });

      expect(res.status).toBe(201);
      expect(res.body.rule_type).toBe('completion_based');
      expect(res.body.completion_percentage_required).toBe(80);
    });

    test('should create sequential unlock rule with prerequisite', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = { rows: [{ id: 'content-123' }] };
      const mockRule = {
        rows: [{
          id: 'rule-123',
          rule_type: 'sequential',
          requires_previous_content: 'content-100',
        }],
      };
      const mockNoExistingRule = { rows: [] };

      db.query
        .mockResolvedValueOnce(mockProgram)
        .mockResolvedValueOnce(mockContent)
        .mockResolvedValueOnce(mockNoExistingRule)
        .mockResolvedValueOnce(mockRule)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'sequential',
          requires_previous_content: 'content-100',
        });

      expect(res.status).toBe(201);
      expect(res.body.rule_type).toBe('sequential');
      expect(res.body.requires_previous_content).toBe('content-100');
    });

    test('should create immediate unlock rule', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = { rows: [{ id: 'content-123' }] };
      const mockRule = {
        rows: [{
          id: 'rule-123',
          rule_type: 'immediate',
        }],
      };
      const mockNoExistingRule = { rows: [] };
      const mockEnrollments = {
        rows: [
          { client_id: 'client-1' },
          { client_id: 'client-2' },
        ],
      };

      db.query
        .mockResolvedValueOnce(mockProgram)
        .mockResolvedValueOnce(mockContent)
        .mockResolvedValueOnce(mockNoExistingRule)
        .mockResolvedValueOnce(mockRule)
        .mockResolvedValueOnce({ rows: [{}] })
        .mockResolvedValueOnce(mockEnrollments)
        .mockResolvedValueOnce({ rows: [{}] })
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'immediate',
        });

      expect(res.status).toBe(201);
      expect(res.body.rule_type).toBe('immediate');
    });

    test('should reject if program not found', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'time_based',
        });

      expect(res.status).toBe(404);
    });

    test('should reject if user not program owner', async () => {
      const mockProgram = { rows: [{ trainer_id: 'other-trainer' }] };
      db.query.mockResolvedValueOnce(mockProgram);

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'time_based',
        });

      expect(res.status).toBe(403);
    });

    test('should reject if content not found', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockNoContent = { rows: [] };

      db.query
        .mockResolvedValueOnce(mockProgram)
        .mockResolvedValueOnce(mockNoContent);

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'time_based',
        });

      expect(res.status).toBe(404);
    });

    test('should reject if rule already exists for content', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = { rows: [{ id: 'content-123' }] };
      const mockExistingRule = { rows: [{ id: 'existing-rule' }] };

      db.query
        .mockResolvedValueOnce(mockProgram)
        .mockResolvedValueOnce(mockContent)
        .mockResolvedValueOnce(mockExistingRule);

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'time_based',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('already exists');
    });

    test('should accept all valid rule types', async () => {
      const ruleTypes = ['time_based', 'completion_based', 'sequential', 'immediate'];
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = { rows: [{ id: 'content-123' }] };

      for (const ruleType of ruleTypes) {
        db.query.mockClear();
        db.query
          .mockResolvedValueOnce(mockProgram)
          .mockResolvedValueOnce(mockContent)
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({ rows: [{ rule_type: ruleType }] })
          .mockResolvedValueOnce({ rows: [{}] });

        const res = await request(app)
          .post('/api/unlock-rules')
          .send({
            program_id: 'program-456',
            content_id: 'content-123',
            rule_type: ruleType,
          });

        expect(res.status).toBe(201);
      }
    });

    test('should reject invalid rule type', async () => {
      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'invalid_type',
        });

      expect(res.status).toBe(400);
    });

    test('should reject invalid program_id', async () => {
      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'invalid-id',
          content_id: 'content-123',
          rule_type: 'time_based',
        });

      expect(res.status).toBe(400);
    });

    test('should accept unlock_trigger as JSONB', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = { rows: [{ id: 'content-123' }] };
      const mockRule = {
        rows: [{
          id: 'rule-123',
          rule_type: 'time_based',
        }],
      };

      db.query
        .mockResolvedValueOnce(mockProgram)
        .mockResolvedValueOnce(mockContent)
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce(mockRule)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'time_based',
          unlock_trigger: {
            unlock_after_days: 7,
            from_enrollment: true,
          },
        });

      expect(res.status).toBe(201);
    });
  });

  describe('GET /api/unlock-rules - List Rules', () => {
    test('should list all unlock rules', async () => {
      const mockRules = {
        rows: [
          {
            id: 'rule-1',
            rule_type: 'time_based',
            content_title: 'Video 1',
          },
          {
            id: 'rule-2',
            rule_type: 'completion_based',
            content_title: 'Video 2',
          },
        ],
      };
      const mockCount = { rows: [{ total: 2 }] };

      db.query
        .mockResolvedValueOnce(mockRules)
        .mockResolvedValueOnce(mockCount);

      const res = await request(app).get('/api/unlock-rules');

      expect(res.status).toBe(200);
      expect(res.body.rules.length).toBe(2);
      expect(res.body.pagination.total).toBe(2);
    });

    test('should filter by program_id', async () => {
      const mockRules = { rows: [{ id: 'rule-1', rule_type: 'time_based' }] };
      const mockCount = { rows: [{ total: 1 }] };

      db.query
        .mockResolvedValueOnce(mockRules)
        .mockResolvedValueOnce(mockCount);

      const res = await request(app)
        .get('/api/unlock-rules')
        .query({ program_id: 'program-456' });

      expect(res.status).toBe(200);
      expect(res.body.rules.length).toBe(1);
    });

    test('should filter by rule_type', async () => {
      const mockRules = { rows: [{ rule_type: 'time_based' }] };
      const mockCount = { rows: [{ total: 1 }] };

      db.query
        .mockResolvedValueOnce(mockRules)
        .mockResolvedValueOnce(mockCount);

      const res = await request(app)
        .get('/api/unlock-rules')
        .query({ rule_type: 'time_based' });

      expect(res.status).toBe(200);
    });

    test('should support pagination', async () => {
      const mockRules = { rows: Array(20).fill({ id: 'rule-1' }) };
      const mockCount = { rows: [{ total: 100 }] };

      db.query
        .mockResolvedValueOnce(mockRules)
        .mockResolvedValueOnce(mockCount);

      const res = await request(app)
        .get('/api/unlock-rules')
        .query({ limit: 20, offset: 0 });

      expect(res.status).toBe(200);
      expect(res.body.pagination.limit).toBe(20);
      expect(res.body.pagination.hasMore).toBe(true);
    });

    test('should reject invalid limit', async () => {
      const res = await request(app)
        .get('/api/unlock-rules')
        .query({ limit: 0 });

      expect(res.status).toBe(400);
    });

    test('should reject invalid offset', async () => {
      const res = await request(app)
        .get('/api/unlock-rules')
        .query({ offset: -1 });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/unlock-rules/:id - Get Rule Details', () => {
    test('should retrieve rule by ID', async () => {
      const mockRule = {
        rows: [{
          id: 'rule-123',
          rule_type: 'time_based',
          content_title: 'Video 1',
          program_name: 'Program 1',
          trainer_id: 'trainer-123',
        }],
      };

      db.query.mockResolvedValueOnce(mockRule);

      const res = await request(app).get('/api/unlock-rules/rule-123');

      expect(res.status).toBe(200);
      expect(res.body.id).toBe('rule-123');
      expect(res.body.rule_type).toBe('time_based');
    });

    test('should reject invalid rule ID format', async () => {
      const res = await request(app).get('/api/unlock-rules/invalid-id');

      expect(res.status).toBe(400);
    });

    test('should return 404 for non-existent rule', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).get('/api/unlock-rules/rule-999');

      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/unlock-rules/:id - Update Rule', () => {
    test('should update rule type', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };
      const mockUpdated = {
        rows: [{
          rule_type: 'completion_based',
        }],
      };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce(mockUpdated);

      const res = await request(app)
        .put('/api/unlock-rules/rule-123')
        .send({ rule_type: 'completion_based' });

      expect(res.status).toBe(200);
      expect(res.body.rule_type).toBe('completion_based');
    });

    test('should update unlock_date', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };
      const mockUpdated = {
        rows: [{
          unlock_date: '2026-03-01T00:00:00Z',
        }],
      };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce(mockUpdated);

      const res = await request(app)
        .put('/api/unlock-rules/rule-123')
        .send({ unlock_date: '2026-03-01T00:00:00Z' });

      expect(res.status).toBe(200);
    });

    test('should update completion_percentage_required', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };
      const mockUpdated = {
        rows: [{
          completion_percentage_required: 90,
        }],
      };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce(mockUpdated);

      const res = await request(app)
        .put('/api/unlock-rules/rule-123')
        .send({ completion_percentage_required: 90 });

      expect(res.status).toBe(200);
      expect(res.body.completion_percentage_required).toBe(90);
    });

    test('should reject if user not program owner', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ trainer_id: 'other-trainer' }] });

      const res = await request(app)
        .put('/api/unlock-rules/rule-123')
        .send({ rule_type: 'completion_based' });

      expect(res.status).toBe(403);
    });

    test('should return 404 if rule not found', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .put('/api/unlock-rules/rule-123')
        .send({ rule_type: 'time_based' });

      expect(res.status).toBe(404);
    });

    test('should reject if no fields to update', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };

      db.query.mockResolvedValueOnce(mockExisting);

      const res = await request(app)
        .put('/api/unlock-rules/rule-123')
        .send({});

      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/unlock-rules/:id - Delete Rule', () => {
    test('should delete unlock rule', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app).delete('/api/unlock-rules/rule-123');

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('deleted');
    });

    test('should reject if user not program owner', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ trainer_id: 'other-trainer' }] });

      const res = await request(app).delete('/api/unlock-rules/rule-123');

      expect(res.status).toBe(403);
    });

    test('should return 404 if rule not found', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).delete('/api/unlock-rules/rule-123');

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/unlock-rules/:id/trigger - Trigger Unlock', () => {
    test('should unlock content for all enrolled clients', async () => {
      const adminApp = express();
      adminApp.use(express.json());
      adminApp.use((req, res, next) => {
        req.user = {
          id: 'admin-user',
          role: 'admin',
        };
        next();
      });
      adminApp.use('/api/unlock-rules', unlockRulesRoutes);

      const mockRule = {
        rows: [{
          id: 'rule-123',
          content_id: 'content-123',
          program_id: 'program-456',
        }],
      };
      const mockEnrollments = {
        rows: [
          { client_id: 'client-1' },
          { client_id: 'client-2' },
        ],
      };

      db.query
        .mockResolvedValueOnce(mockRule)
        .mockResolvedValueOnce(mockEnrollments)
        .mockResolvedValueOnce({ rows: [{}] })
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(adminApp)
        .post('/api/unlock-rules/rule-123/trigger')
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.unlocked_count).toBe(2);
    });

    test('should unlock for specific client if provided', async () => {
      const adminApp = express();
      adminApp.use(express.json());
      adminApp.use((req, res, next) => {
        req.user = {
          id: 'admin-user',
          role: 'admin',
        };
        next();
      });
      adminApp.use('/api/unlock-rules', unlockRulesRoutes);

      const mockRule = {
        rows: [{
          id: 'rule-123',
          content_id: 'content-123',
          program_id: 'program-456',
        }],
      };

      db.query
        .mockResolvedValueOnce(mockRule)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(adminApp)
        .post('/api/unlock-rules/rule-123/trigger')
        .send({ client_id: 'client-1' });

      expect(res.status).toBe(200);
      expect(res.body.unlocked_count).toBe(1);
    });

    test('should reject if not admin', async () => {
      const res = await request(app)
        .post('/api/unlock-rules/rule-123/trigger')
        .send({});

      expect(res.status).toBe(403);
    });

    test('should return 404 if rule not found', async () => {
      const adminApp = express();
      adminApp.use(express.json());
      adminApp.use((req, res, next) => {
        req.user = {
          id: 'admin-user',
          role: 'admin',
        };
        next();
      });
      adminApp.use('/api/unlock-rules', unlockRulesRoutes);

      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(adminApp)
        .post('/api/unlock-rules/rule-123/trigger')
        .send({});

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/unlock-rules/check/pending - Check Pending Unlocks', () => {
    test('should process time-based unlocks that are due', async () => {
      const adminApp = express();
      adminApp.use(express.json());
      adminApp.use('/api/unlock-rules', unlockRulesRoutes);

      const mockRules = {
        rows: [
          {
            id: 'rule-1',
            rule_type: 'time_based',
            program_id: 'program-456',
            content_id: 'content-123',
            unlock_date: new Date(Date.now() - 1000).toISOString(),
          },
        ],
      };
      const mockEnrollments = {
        rows: [
          { client_id: 'client-1' },
          { client_id: 'client-2' },
        ],
      };

      db.query
        .mockResolvedValueOnce(mockRules)
        .mockResolvedValueOnce(mockEnrollments)
        .mockResolvedValueOnce({ rows: [{}] })
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(adminApp)
        .post('/api/unlock-rules/check/pending')
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.processed_count).toBe(2);
    });

    test('should handle multiple pending rules', async () => {
      const adminApp = express();
      adminApp.use(express.json());
      adminApp.use('/api/unlock-rules', unlockRulesRoutes);

      const mockRules = {
        rows: [
          {
            id: 'rule-1',
            rule_type: 'time_based',
            program_id: 'program-456',
            content_id: 'content-123',
            unlock_date: new Date(Date.now() - 1000).toISOString(),
          },
          {
            id: 'rule-2',
            rule_type: 'time_based',
            program_id: 'program-789',
            content_id: 'content-456',
            unlock_date: new Date(Date.now() - 2000).toISOString(),
          },
        ],
      };
      const mockEnrollments = {
        rows: [{ client_id: 'client-1' }],
      };

      db.query
        .mockResolvedValueOnce(mockRules);

      for (let i = 0; i < 4; i++) {
        db.query.mockResolvedValueOnce(mockEnrollments);
        db.query.mockResolvedValueOnce({ rows: [{}] });
      }

      const res = await request(adminApp)
        .post('/api/unlock-rules/check/pending')
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.processed_count).toBeGreaterThan(0);
    });
  });

  describe('Authorization Tests', () => {
    test('should not allow non-owner trainer to modify rule', async () => {
      const otherTrainerApp = express();
      otherTrainerApp.use(express.json());
      otherTrainerApp.use((req, res, next) => {
        req.user = {
          id: 'other-trainer',
          role: 'trainer',
        };
        next();
      });
      otherTrainerApp.use('/api/unlock-rules', unlockRulesRoutes);

      db.query.mockResolvedValueOnce({ rows: [{ trainer_id: 'trainer-123' }] });

      const res = await request(otherTrainerApp)
        .delete('/api/unlock-rules/rule-123');

      expect(res.status).toBe(403);
    });

    test('should allow admin to modify any rule', async () => {
      const adminApp = express();
      adminApp.use(express.json());
      adminApp.use((req, res, next) => {
        req.user = {
          id: 'admin-user',
          role: 'admin',
        };
        next();
      });
      adminApp.use('/api/unlock-rules', unlockRulesRoutes);

      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };
      const mockUpdated = {
        rows: [{
          rule_type: 'completion_based',
        }],
      };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce(mockUpdated);

      const res = await request(adminApp)
        .put('/api/unlock-rules/rule-123')
        .send({ rule_type: 'completion_based' });

      expect(res.status).toBe(200);
    });
  });

  describe('Validation Tests', () => {
    test('should accept completion_percentage_required 0-100', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = { rows: [{ id: 'content-123' }] };

      for (let percentage of [0, 50, 100]) {
        db.query.mockClear();
        db.query
          .mockResolvedValueOnce(mockProgram)
          .mockResolvedValueOnce(mockContent)
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({
            rows: [{
              completion_percentage_required: percentage,
            }],
          })
          .mockResolvedValueOnce({ rows: [{}] });

        const res = await request(app)
          .post('/api/unlock-rules')
          .send({
            program_id: 'program-456',
            content_id: 'content-123',
            rule_type: 'completion_based',
            completion_percentage_required: percentage,
          });

        expect(res.status).toBe(201);
      }
    });

    test('should reject completion_percentage_required > 100', async () => {
      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'completion_based',
          completion_percentage_required: 101,
        });

      expect(res.status).toBe(400);
    });

    test('should reject completion_percentage_required < 0', async () => {
      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'completion_based',
          completion_percentage_required: -1,
        });

      expect(res.status).toBe(400);
    });

    test('should validate ISO8601 unlock_date', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = { rows: [{ id: 'content-123' }] };
      const mockRule = { rows: [{ id: 'rule-123' }] };

      db.query
        .mockResolvedValueOnce(mockProgram)
        .mockResolvedValueOnce(mockContent)
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce(mockRule)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'time_based',
          unlock_date: '2026-02-01T10:30:00Z',
        });

      expect(res.status).toBe(201);
    });

    test('should reject invalid ISO8601 date', async () => {
      const res = await request(app)
        .post('/api/unlock-rules')
        .send({
          program_id: 'program-456',
          content_id: 'content-123',
          rule_type: 'time_based',
          unlock_date: 'invalid-date',
        });

      expect(res.status).toBe(400);
    });
  });
});
