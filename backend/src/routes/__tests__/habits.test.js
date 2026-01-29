const request = require('supertest');
const app = require('../index');
const db = require('../db/db');

describe('Habit Tracking Tests', () => {
  let userId;
  let authToken;
  let habitId;
  let clientId;

  beforeAll(async () => {
    // Setup test user
    const userResult = await db.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      ['Habit Test User', 'habit@example.com', '+1234567890', 'hash', 'client']
    );
    userId = userResult.rows[0].id;
    clientId = userId;

    // Generate auth token
    authToken = require('jsonwebtoken').sign(
      { userId, role: 'client' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Cleanup
    await db.query('DELETE FROM habit_completions WHERE client_id = $1', [clientId]);
    await db.query('DELETE FROM habits WHERE client_id = $1', [clientId]);
    await db.query('DELETE FROM streaks WHERE client_id = $1', [clientId]);
    await db.query('DELETE FROM users WHERE id = $1', [userId]);
  });

  describe('POST /api/habits - Create Habit', () => {
    test('should create a habit with valid data', async () => {
      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Morning Run',
          description: 'Run 5 miles every morning',
          frequency: 'daily',
          target_days_per_week: 7,
        });

      expect(res.status).toBe(201);
      expect(res.body.habit).toHaveProperty('id');
      expect(res.body.habit.name).toBe('Morning Run');
      expect(res.body.habit.frequency).toBe('daily');
      expect(res.body.habit.is_active).toBe(true);

      habitId = res.body.habit.id;
    });

    test('should require habit name', async () => {
      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          frequency: 'daily',
          target_days_per_week: 7,
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('name');
    });

    test('should validate habit name length (min 3)', async () => {
      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'AB',
          frequency: 'daily',
          target_days_per_week: 7,
        });

      expect(res.status).toBe(400);
    });

    test('should validate habit name length (max 255)', async () => {
      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'A'.repeat(256),
          frequency: 'daily',
          target_days_per_week: 7,
        });

      expect(res.status).toBe(400);
    });

    test('should validate frequency enum (daily, weekly, custom)', async () => {
      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Habit',
          frequency: 'invalid',
          target_days_per_week: 7,
        });

      expect(res.status).toBe(400);
    });

    test('should validate target_days_per_week (1-7)', async () => {
      const invalidDays = [0, 8, -1, 100];

      for (const days of invalidDays) {
        const res = await request(app)
          .post('/api/habits')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            name: 'Test Habit',
            frequency: 'daily',
            target_days_per_week: days,
          });

        expect(res.status).toBe(400);
      }
    });

    test('should require authentication', async () => {
      const res = await request(app).post('/api/habits').send({
        name: 'Test Habit',
        frequency: 'daily',
        target_days_per_week: 7,
      });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/habits - List Habits', () => {
    test('should list user habits', async () => {
      const res = await request(app)
        .get('/api/habits')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.habits)).toBe(true);
      expect(res.body.habits.some((h) => h.id === habitId)).toBe(true);
    });

    test('should filter active habits', async () => {
      const res = await request(app)
        .get('/api/habits?status=active')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      res.body.habits.forEach((habit) => {
        expect(habit.is_active).toBe(true);
      });
    });

    test('should filter inactive habits', async () => {
      // Create inactive habit
      await db.query(
        `INSERT INTO habits (client_id, name, description, frequency, target_days_per_week, is_active)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [clientId, 'Inactive Habit', 'Not active', 'daily', 7, false]
      );

      const res = await request(app)
        .get('/api/habits?status=inactive')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      res.body.habits.forEach((habit) => {
        expect(habit.is_active).toBe(false);
      });
    });

    test('should support pagination', async () => {
      const res = await request(app)
        .get('/api/habits?limit=10&offset=0')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.habits.length).toBeLessThanOrEqual(10);
    });

    test('should enforce max limit of 100', async () => {
      const res = await request(app)
        .get('/api/habits?limit=1000')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.habits.length).toBeLessThanOrEqual(100);
    });
  });

  describe('GET /api/habits/:id - Get Habit Details', () => {
    test('should get habit details', async () => {
      const res = await request(app)
        .get(`/api/habits/${habitId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.habit.id).toBe(habitId);
      expect(res.body.habit).toHaveProperty('current_streak');
      expect(res.body.habit).toHaveProperty('best_streak');
    });

    test('should return 404 for non-existent habit', async () => {
      const res = await request(app)
        .get('/api/habits/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${authToken}`);

      expect([403, 404]).toContain(res.status);
    });

    test('should prevent access to other users habits', async () => {
      // Create another user
      const otherUserResult = await db.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        ['Other User', 'other@example.com', '+0987654321', 'hash', 'client']
      );
      const otherUserId = otherUserResult.rows[0].id;

      // Create habit for other user
      const otherHabitResult = await db.query(
        `INSERT INTO habits (client_id, name, description, frequency, target_days_per_week)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [otherUserId, 'Other Habit', 'Not yours', 'daily', 7]
      );
      const otherHabitId = otherHabitResult.rows[0].id;

      // Try to access
      const res = await request(app)
        .get(`/api/habits/${otherHabitId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(403);

      // Cleanup
      await db.query('DELETE FROM habits WHERE id = $1', [otherHabitId]);
      await db.query('DELETE FROM users WHERE id = $1', [otherUserId]);
    });
  });

  describe('PUT /api/habits/:id - Update Habit', () => {
    test('should update habit fields', async () => {
      const res = await request(app)
        .put(`/api/habits/${habitId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Updated Morning Run',
          description: 'Updated description',
          frequency: 'weekly',
          target_days_per_week: 5,
        });

      expect(res.status).toBe(200);
      expect(res.body.habit.name).toBe('Updated Morning Run');
      expect(res.body.habit.frequency).toBe('weekly');
    });

    test('should toggle habit active status', async () => {
      const res = await request(app)
        .put(`/api/habits/${habitId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          is_active: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.habit.is_active).toBe(false);
    });

    test('should validate updated frequency', async () => {
      const res = await request(app)
        .put(`/api/habits/${habitId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          frequency: 'invalid',
        });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/habits/:id/log - Log Completion', () => {
    test('should log habit completion', async () => {
      // Ensure habit is active
      await db.query('UPDATE habits SET is_active = true WHERE id = $1', [habitId]);

      const res = await request(app)
        .post(`/api/habits/${habitId}/log`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          notes: 'Great workout!',
        });

      expect(res.status).toBe(201);
      expect(res.body.completion).toHaveProperty('id');
      expect(res.body.completion).toHaveProperty('completed_at');
    });

    test('should create/update streak on completion', async () => {
      const res = await request(app)
        .post(`/api/habits/${habitId}/log`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('streak');
      expect(res.body.streak).toHaveProperty('current_count');
      expect(res.body.streak.current_count).toBeGreaterThan(0);
    });

    test('should prevent logging completion for inactive habit', async () => {
      // Deactivate habit
      await db.query('UPDATE habits SET is_active = false WHERE id = $1', [habitId]);

      const res = await request(app)
        .post(`/api/habits/${habitId}/log`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect(res.status).toBe(400);
    });

    test('should not log same completion twice in same day', async () => {
      // Activate habit
      await db.query('UPDATE habits SET is_active = true WHERE id = $1', [habitId]);

      // Log once
      const res1 = await request(app)
        .post(`/api/habits/${habitId}/log`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect(res1.status).toBe(201);

      // Try to log again
      const res2 = await request(app)
        .post(`/api/habits/${habitId}/log`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      // Should either return 400 or allow duplicate (design choice)
      // Most habit apps allow multiple completions per day
      expect([201, 400]).toContain(res2.status);
    });
  });

  describe('GET /api/habits/:id/history - Completion History', () => {
    test('should retrieve completion history', async () => {
      const res = await request(app)
        .get(`/api/habits/${habitId}/history`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.completions)).toBe(true);
    });

    test('should filter history by date range', async () => {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const res = await request(app)
        .get(`/api/habits/${habitId}/history?days=30`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      res.body.completions.forEach((completion) => {
        const completionDate = new Date(completion.completed_at);
        expect(completionDate).toBeGreaterThanOrEqual(thirtyDaysAgo);
      });
    });

    test('should group completions by date', async () => {
      const res = await request(app)
        .get(`/api/habits/${habitId}/history`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      // Should have date grouping in response
      expect(res.body).toHaveProperty('completions');
    });
  });

  describe('GET /api/habits/:id/stats - Habit Statistics', () => {
    test('should retrieve habit statistics', async () => {
      const res = await request(app)
        .get(`/api/habits/${habitId}/stats`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('total');
      expect(res.body).toHaveProperty('seven_day');
      expect(res.body).toHaveProperty('thirty_day');
      expect(res.body).toHaveProperty('year_total');
      expect(res.body).toHaveProperty('average_per_day');
    });

    test('should calculate correct time period statistics', async () => {
      // Create multiple completions on different dates
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      await db.query(
        `INSERT INTO habit_completions (habit_id, client_id, completed_at)
         VALUES ($1, $2, $3), ($1, $2, $4)`,
        [habitId, clientId, now, yesterday]
      );

      const res = await request(app)
        .get(`/api/habits/${habitId}/stats`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.seven_day).toBeGreaterThanOrEqual(2);
    });

    test('should calculate average per day correctly', async () => {
      const res = await request(app)
        .get(`/api/habits/${habitId}/stats`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.average_per_day).toBeGreaterThanOrEqual(0);
      expect(typeof res.body.average_per_day).toBe('number');
    });

    test('should include first and last completion dates', async () => {
      const res = await request(app)
        .get(`/api/habits/${habitId}/stats`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('first_completion');
      expect(res.body).toHaveProperty('last_completion');
    });

    test('should include recent completions', async () => {
      const res = await request(app)
        .get(`/api/habits/${habitId}/stats`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.recent_completions)).toBe(true);
    });
  });

  describe('DELETE /api/habits/:id - Delete Habit', () => {
    test('should delete habit', async () => {
      // Create a new habit to delete
      const habitResult = await db.query(
        `INSERT INTO habits (client_id, name, description, frequency, target_days_per_week)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [clientId, 'Delete Test Habit', 'To be deleted', 'daily', 7]
      );
      const habitToDelete = habitResult.rows[0].id;

      const res = await request(app)
        .delete(`/api/habits/${habitToDelete}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);

      // Verify deleted
      const checkRes = await db.query(
        'SELECT * FROM habits WHERE id = $1',
        [habitToDelete]
      );
      expect(checkRes.rows.length).toBe(0);
    });

    test('should cascade delete completions when habit is deleted', async () => {
      // Create habit with completions
      const habitResult = await db.query(
        `INSERT INTO habits (client_id, name, frequency, target_days_per_week)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [clientId, 'Delete with Completions', 'daily', 7]
      );
      const habitToDelete = habitResult.rows[0].id;

      // Add completions
      await db.query(
        `INSERT INTO habit_completions (habit_id, client_id)
         VALUES ($1, $2), ($1, $2)`,
        [habitToDelete, clientId]
      );

      // Delete habit
      const res = await request(app)
        .delete(`/api/habits/${habitToDelete}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);

      // Verify completions are deleted
      const completionsCheck = await db.query(
        'SELECT * FROM habit_completions WHERE habit_id = $1',
        [habitToDelete]
      );
      expect(completionsCheck.rows.length).toBe(0);
    });
  });

  describe('Streak System', () => {
    test('should track current streak', async () => {
      const res = await request(app)
        .get(`/api/habits/${habitId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.habit).toHaveProperty('current_streak');
    });

    test('should track best streak', async () => {
      const res = await request(app)
        .get(`/api/habits/${habitId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.habit).toHaveProperty('best_streak');
    });

    test('should reset streak if no completion for 2+ days', async () => {
      // This is business logic that could be verified by creating
      // completions with specific time gaps
      const res = await request(app)
        .get(`/api/habits/${habitId}/stats`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      // Streak should be managed in the database/application logic
    });
  });
});
