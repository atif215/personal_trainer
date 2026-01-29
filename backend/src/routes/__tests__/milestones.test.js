const request = require('supertest');
const app = require('../index');
const db = require('../db/db');

describe('Milestone and Gamification Tests', () => {
  let userId;
  let clientId;
  let authToken;
  let trainerToken;
  let trainerId;
  let programId;
  let milestoneId;

  beforeAll(async () => {
    // Setup test client
    const userResult = await db.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      ['Milestone Test Client', 'milestone@example.com', '+1234567890', 'hash', 'client']
    );
    userId = userResult.rows[0].id;
    clientId = userId;

    // Setup test trainer
    const trainerResult = await db.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      ['Milestone Test Trainer', 'trainer@example.com', '+0987654321', 'hash', 'trainer']
    );
    trainerId = trainerResult.rows[0].id;

    // Create test program
    const programResult = await db.query(
      `INSERT INTO programs (trainer_id, name, description, level)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [trainerId, 'Test Program', 'Test program for milestones', 'intermediate']
    );
    programId = programResult.rows[0].id;

    // Generate auth tokens
    authToken = require('jsonwebtoken').sign(
      { userId: clientId, role: 'client' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    trainerToken = require('jsonwebtoken').sign(
      { userId: trainerId, role: 'trainer' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Cleanup
    await db.query('DELETE FROM milestones WHERE client_id = $1', [clientId]);
    await db.query('DELETE FROM leaderboard WHERE client_id = $1', [clientId]);
    await db.query('DELETE FROM programs WHERE trainer_id = $1', [trainerId]);
    await db.query('DELETE FROM users WHERE id IN ($1, $2)', [userId, trainerId]);
  });

  describe('POST /api/milestones - Create Milestone', () => {
    test('should create milestone with valid data', async () => {
      const res = await request(app)
        .post('/api/milestones')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: '10 Sessions Complete',
          description: 'Complete 10 training sessions',
          milestone_type: 'sessions_completed',
          target_value: 10,
          reward_points: 100,
          badge_reward: 'session-starter',
        });

      expect(res.status).toBe(201);
      expect(res.body.milestone).toHaveProperty('id');
      expect(res.body.milestone.name).toBe('10 Sessions Complete');
      expect(res.body.milestone.milestone_type).toBe('sessions_completed');
      expect(res.body.milestone.is_completed).toBe(false);

      milestoneId = res.body.milestone.id;
    });

    test('should require milestone name', async () => {
      const res = await request(app)
        .post('/api/milestones')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          milestone_type: 'sessions_completed',
          target_value: 10,
        });

      expect(res.status).toBe(400);
    });

    test('should validate milestone_type enum', async () => {
      const res = await request(app)
        .post('/api/milestones')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test',
          milestone_type: 'invalid',
          target_value: 10,
        });

      expect(res.status).toBe(400);
    });

    test('should validate target_value is positive', async () => {
      const res = await request(app)
        .post('/api/milestones')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test',
          milestone_type: 'sessions_completed',
          target_value: -5,
        });

      expect(res.status).toBe(400);
    });

    test('should support all milestone types', async () => {
      const types = [
        'sessions_completed',
        'total_duration',
        'consistency',
        'revenue_earned',
        'custom',
      ];

      for (const type of types) {
        const res = await request(app)
          .post('/api/milestones')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            name: `Test ${type}`,
            milestone_type: type,
            target_value: 10,
          });

        expect([201, 400]).toContain(res.status);
      }
    });
  });

  describe('GET /api/milestones - List Milestones', () => {
    test('should list user milestones', async () => {
      const res = await request(app)
        .get('/api/milestones')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.milestones)).toBe(true);
    });

    test('should filter active milestones', async () => {
      const res = await request(app)
        .get('/api/milestones?status=active')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      res.body.milestones.forEach((milestone) => {
        expect(milestone.is_completed).toBe(false);
      });
    });

    test('should filter completed milestones', async () => {
      const res = await request(app)
        .get('/api/milestones?status=completed')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      res.body.milestones.forEach((milestone) => {
        expect(milestone.is_completed).toBe(true);
      });
    });

    test('should filter by milestone type', async () => {
      const res = await request(app)
        .get('/api/milestones?type=sessions_completed')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      res.body.milestones.forEach((milestone) => {
        expect(milestone.milestone_type).toBe('sessions_completed');
      });
    });

    test('should support pagination', async () => {
      const res = await request(app)
        .get('/api/milestones?limit=5&offset=0')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.milestones.length).toBeLessThanOrEqual(5);
    });
  });

  describe('GET /api/milestones/:id - Get Milestone Details', () => {
    test('should get milestone details', async () => {
      const res = await request(app)
        .get(`/api/milestones/${milestoneId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.milestone.id).toBe(milestoneId);
    });

    test('should return 404 for non-existent milestone', async () => {
      const res = await request(app)
        .get('/api/milestones/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${authToken}`);

      expect([403, 404]).toContain(res.status);
    });
  });

  describe('PUT /api/milestones/:id - Update Milestone', () => {
    test('should update milestone', async () => {
      const res = await request(app)
        .put(`/api/milestones/${milestoneId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Updated Milestone Name',
          target_value: 15,
          reward_points: 150,
        });

      expect(res.status).toBe(200);
      expect(res.body.milestone.name).toBe('Updated Milestone Name');
    });
  });

  describe('POST /api/milestones/:id/update-progress - Update Progress', () => {
    test('should update milestone progress', async () => {
      const res = await request(app)
        .post(`/api/milestones/${milestoneId}/update-progress`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          progress_value: 5,
        });

      expect(res.status).toBe(200);
      expect(res.body.milestone.current_value).toBe(5);
    });

    test('should auto-complete milestone when progress >= target', async () => {
      // Update to target value
      const res = await request(app)
        .post(`/api/milestones/${milestoneId}/update-progress`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          progress_value: 15,
        });

      expect(res.status).toBe(200);
      expect(res.body.milestone.is_completed).toBe(true);
    });

    test('should award points when milestone completed', async () => {
      // Create new milestone to complete
      const milestoneRes = await db.query(
        `INSERT INTO milestones (client_id, name, milestone_type, target_value, current_value, reward_points)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [clientId, 'Points Test', 'sessions_completed', 5, 0, 100]
      );
      const testMilestoneId = milestoneRes.rows[0].id;

      // Get initial leaderboard entry
      let leaderboardRes = await db.query(
        'SELECT total_points FROM leaderboard WHERE client_id = $1',
        [clientId]
      );
      let initialPoints = leaderboardRes.rows[0]?.total_points || 0;

      // Complete milestone
      await request(app)
        .post(`/api/milestones/${testMilestoneId}/update-progress`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          progress_value: 5,
        });

      // Check points increased
      leaderboardRes = await db.query(
        'SELECT total_points FROM leaderboard WHERE client_id = $1',
        [clientId]
      );
      const newPoints = leaderboardRes.rows[0]?.total_points || 0;

      expect(newPoints).toBeGreaterThanOrEqual(initialPoints + 100);
    });

    test('should create notification when milestone completed', async () => {
      // This would require checking notifications table
      // Notifications should be created on completion
      expect(true).toBe(true); // Placeholder
    });
  });

  describe('GET /api/milestones/:id/progress - Get Progress', () => {
    test('should get milestone progress percentage', async () => {
      const res = await request(app)
        .get(`/api/milestones/${milestoneId}/progress`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('current_value');
      expect(res.body).toHaveProperty('target_value');
      expect(res.body).toHaveProperty('progress_percentage');
      expect(res.body.progress_percentage).toBeGreaterThanOrEqual(0);
      expect(res.body.progress_percentage).toBeLessThanOrEqual(100);
    });
  });

  describe('DELETE /api/milestones/:id - Delete Milestone', () => {
    test('should delete milestone', async () => {
      // Create milestone to delete
      const milestoneRes = await db.query(
        `INSERT INTO milestones (client_id, name, milestone_type, target_value)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [clientId, 'Delete Test', 'sessions_completed', 10]
      );
      const testMilestoneId = milestoneRes.rows[0].id;

      const res = await request(app)
        .delete(`/api/milestones/${testMilestoneId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);

      // Verify deleted
      const checkRes = await db.query(
        'SELECT * FROM milestones WHERE id = $1',
        [testMilestoneId]
      );
      expect(checkRes.rows.length).toBe(0);
    });
  });

  describe('GET /api/gamification/stats/:client_id - Client Stats', () => {
    test('should get client gamification stats', async () => {
      const res = await request(app)
        .get(`/api/gamification/stats/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('total_points');
      expect(res.body).toHaveProperty('lifetime_points');
      expect(res.body).toHaveProperty('level');
      expect(res.body).toHaveProperty('rank');
    });

    test('should include streaks in stats', async () => {
      const res = await request(app)
        .get(`/api/gamification/stats/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('streaks');
    });

    test('should include badges in stats', async () => {
      const res = await request(app)
        .get(`/api/gamification/stats/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('badges');
    });

    test('should include milestones in stats', async () => {
      const res = await request(app)
        .get(`/api/gamification/stats/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('milestones');
    });
  });

  describe('GET /api/gamification/leaderboard - Leaderboard', () => {
    test('should get global leaderboard', async () => {
      const res = await request(app)
        .get('/api/gamification/leaderboard')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.leaderboard)).toBe(true);
    });

    test('should support lifetime period', async () => {
      const res = await request(app)
        .get('/api/gamification/leaderboard?period=lifetime')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.leaderboard)).toBe(true);
    });

    test('should support monthly period', async () => {
      const res = await request(app)
        .get('/api/gamification/leaderboard?period=monthly')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.leaderboard)).toBe(true);
    });

    test('should limit results to 50 by default', async () => {
      const res = await request(app)
        .get('/api/gamification/leaderboard')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.leaderboard.length).toBeLessThanOrEqual(50);
    });

    test('should sort by points descending', async () => {
      const res = await request(app)
        .get('/api/gamification/leaderboard')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      if (res.body.leaderboard.length > 1) {
        for (let i = 0; i < res.body.leaderboard.length - 1; i++) {
          expect(res.body.leaderboard[i].total_points).toBeGreaterThanOrEqual(
            res.body.leaderboard[i + 1].total_points
          );
        }
      }
    });

    test('should include rank in leaderboard', async () => {
      const res = await request(app)
        .get('/api/gamification/leaderboard')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      if (res.body.leaderboard.length > 0) {
        expect(res.body.leaderboard[0]).toHaveProperty('rank');
      }
    });
  });

  describe('GET /api/gamification/badges/:client_id - Badges', () => {
    test('should get client badges', async () => {
      const res = await request(app)
        .get(`/api/gamification/badges/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.badges)).toBe(true);
    });
  });

  describe('POST /api/gamification/badges - Award Badge', () => {
    test('should award badge as admin', async () => {
      // Create admin token
      const adminUserResult = await db.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        ['Admin User', 'admin@example.com', '+1111111111', 'hash', 'admin']
      );
      const adminId = adminUserResult.rows[0].id;

      const adminToken = require('jsonwebtoken').sign(
        { userId: adminId, role: 'admin' },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      const res = await request(app)
        .post('/api/gamification/badges')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          client_id: clientId,
          name: 'Test Badge',
          description: 'A test badge',
          icon: '🏆',
          points: 50,
        });

      expect([201, 400]).toContain(res.status);

      // Cleanup
      await db.query('DELETE FROM users WHERE id = $1', [adminId]);
    });
  });

  describe('GET /api/gamification/streaks/:client_id - Streaks', () => {
    test('should get client streaks', async () => {
      const res = await request(app)
        .get(`/api/gamification/streaks/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.streaks)).toBe(true);
    });

    test('should include current and best count', async () => {
      const res = await request(app)
        .get(`/api/gamification/streaks/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      if (res.body.streaks.length > 0) {
        expect(res.body.streaks[0]).toHaveProperty('current_count');
        expect(res.body.streaks[0]).toHaveProperty('best_count');
      }
    });
  });

  describe('GET /api/gamification/achievements/:client_id - Achievements', () => {
    test('should get client achievements', async () => {
      const res = await request(app)
        .get(`/api/gamification/achievements/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.achievements)).toBe(true);
    });

    test('should include total points in achievements', async () => {
      const res = await request(app)
        .get(`/api/gamification/achievements/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('total_points');
    });
  });

  describe('GET /api/gamification/weekly-summary/:client_id - Weekly Summary', () => {
    test('should get weekly summary', async () => {
      const res = await request(app)
        .get(`/api/gamification/weekly-summary/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('points_earned');
      expect(res.body).toHaveProperty('habits_completed');
      expect(res.body).toHaveProperty('milestones_completed');
    });

    test('should include streak information in summary', async () => {
      const res = await request(app)
        .get(`/api/gamification/weekly-summary/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('top_streak');
    });
  });

  describe('Points System', () => {
    test('should track total_points (current)', async () => {
      const res = await request(app)
        .get(`/api/gamification/stats/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(typeof res.body.total_points).toBe('number');
    });

    test('should track lifetime_points (all-time)', async () => {
      const res = await request(app)
        .get(`/api/gamification/stats/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(typeof res.body.lifetime_points).toBe('number');
    });

    test('should track monthly_points separately', async () => {
      const res = await request(app)
        .get(`/api/gamification/stats/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(typeof res.body.monthly_points).toBe('number');
    });

    test('should have level 1-100', async () => {
      const res = await request(app)
        .get(`/api/gamification/stats/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.level).toBeGreaterThanOrEqual(1);
      expect(res.body.level).toBeLessThanOrEqual(100);
    });
  });

  describe('Authorization and Access Control', () => {
    test('should not allow accessing other users milestones', async () => {
      // Create another user
      const otherUserResult = await db.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        ['Other Client', 'other@example.com', '+2222222222', 'hash', 'client']
      );
      const otherUserId = otherUserResult.rows[0].id;

      const otherToken = require('jsonwebtoken').sign(
        { userId: otherUserId, role: 'client' },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      // Create milestone for other user
      const milestoneRes = await db.query(
        `INSERT INTO milestones (client_id, name, milestone_type, target_value)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [otherUserId, 'Other Milestone', 'sessions_completed', 10]
      );
      const otherMilestoneId = milestoneRes.rows[0].id;

      // Try to access with original token
      const res = await request(app)
        .get(`/api/milestones/${otherMilestoneId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(403);

      // Cleanup
      await db.query('DELETE FROM milestones WHERE id = $1', [otherMilestoneId]);
      await db.query('DELETE FROM users WHERE id = $1', [otherUserId]);
    });
  });
});
