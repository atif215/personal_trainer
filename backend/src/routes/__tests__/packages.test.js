// All currency amounts in this test file are in GBP (British Pounds - £)
const request = require('supertest');
const db = require('../../db/db');

let app;
let server;
let testClientId, testTrainerId, testPackageId, testSubscriptionId;
let clientToken, trainerToken, adminToken;

const testClient = {
  email: 'client@test.com',
  password: 'password123',
  first_name: 'Test',
  last_name: 'Client',
  role: 'client',
};

const testTrainer = {
  email: 'trainer@test.com',
  password: 'password123',
  first_name: 'Test',
  last_name: 'Trainer',
  role: 'trainer',
};

const createUser = async (userData) => {
  const result = await db.query(
    `INSERT INTO users (email, password_hash, first_name, last_name, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [userData.email, userData.password, userData.first_name, userData.last_name, userData.role]
  );
  return result.rows[0].id;
};

const createSession = async (trainerId) => {
  const start = new Date();
  start.setHours(start.getHours() + 24);
  const end = new Date(start);
  end.setHours(end.getHours() + 1);

  const result = await db.query(
    `INSERT INTO sessions (trainer_id, session_type, start_time, end_time, location, max_capacity, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [trainerId, '1:1', start, end, 'Studio', 1, 'scheduled']
  );
  return result.rows[0].id;
};

describe('Package Routes', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    app = require('../../../index.js');
    server = app.listen(3002);

    testClientId = await createUser(testClient);
    testTrainerId = await createUser(testTrainer);

    clientToken = `Bearer client_${testClientId}`;
    trainerToken = `Bearer trainer_${testTrainerId}`;
    adminToken = `Bearer admin_test`;
  });

  afterAll(async () => {
    await db.query(`DELETE FROM payment_sessions`);
    await db.query(`DELETE FROM session_participants WHERE session_id IN (SELECT id FROM sessions WHERE trainer_id = $1)`, [testTrainerId]);
    await db.query(`DELETE FROM sessions WHERE trainer_id = $1`, [testTrainerId]);
    await db.query(`DELETE FROM payments`);
    await db.query(`DELETE FROM package_subscriptions WHERE client_id = $1`, [testClientId]);
    await db.query(`DELETE FROM packages WHERE trainer_id = $1`, [testTrainerId]);
    await db.query(`DELETE FROM users WHERE id IN ($1, $2)`, [testClientId, testTrainerId]);
    server.close();
  });

  describe('POST /api/packages', () => {
    test('should create package as trainer', async () => {
      const res = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Beginner Strength',
          description: 'Perfect for beginners',
          session_count: 10,
          price: 99.99, // GBP
          duration_days: 30,
          is_recurring: false,
        });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Beginner Strength');
      expect(res.body.session_count).toBe(10);
      expect(res.body.price).toBe(99.99);
      testPackageId = res.body.id;
    });

    test('should fail without trainer role', async () => {
      const res = await request(app)
        .post('/api/packages')
        .set('Authorization', clientToken)
        .send({
          name: 'Test Package',
          session_count: 10,
          price: 99.99, // GBP
          duration_days: 30,
        });

      expect(res.status).toBe(403);
    });

    test('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Incomplete Package',
        });

      expect(res.status).toBe(400);
    });

    test('should validate session count', async () => {
      const res = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Invalid Package',
          session_count: 0,
          price: 99.99, // GBP
          duration_days: 30,
        });

      expect(res.status).toBe(400);
    });

    test('should validate price', async () => {
      const res = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Invalid Package',
          session_count: 10,
          price: -10, // GBP
          duration_days: 30,
        });

      expect(res.status).toBe(400);
    });

    test('should validate duration days', async () => {
      const res = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Invalid Package',
          session_count: 10,
          price: 99.99, // GBP
          duration_days: 400,
        });

      expect(res.status).toBe(400);
    });

    test('should validate name length', async () => {
      const res = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'A',
          session_count: 10,
          price: 99.99, // GBP
          duration_days: 30,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/packages', () => {
    test('should list all active packages', async () => {
      const res = await request(app).get('/api/packages');

      expect(res.status).toBe(200);
      expect(res.body.packages).toBeInstanceOf(Array);
      expect(res.body.pagination).toBeDefined();
    });

    test('should filter by trainer ID', async () => {
      const res = await request(app)
        .get(`/api/packages?trainer_id=${testTrainerId}`);

      expect(res.status).toBe(200);
      res.body.packages.forEach((p) => {
        expect(p.trainer_id).toBe(testTrainerId);
      });
    });

    test('should handle pagination', async () => {
      const res = await request(app)
        .get('/api/packages?limit=5&offset=0');

      expect(res.status).toBe(200);
      expect(res.body.pagination.limit).toBe(5);
      expect(res.body.pagination.offset).toBe(0);
    });

    test('should show pagination info', async () => {
      const res = await request(app).get('/api/packages');

      expect(res.status).toBe(200);
      expect(res.body.pagination.hasMore).toBeInstanceOf(Boolean);
      expect(res.body.pagination.total).toBeGreaterThanOrEqual(0);
    });
  });

  describe('GET /api/packages/:id', () => {
    test('should get package details', async () => {
      const res = await request(app)
        .get(`/api/packages/${testPackageId}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(testPackageId);
      expect(res.body.name).toBe('Beginner Strength');
    });

    test('should return 404 for non-existent package', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const res = await request(app).get(`/api/packages/${fakeId}`);

      expect(res.status).toBe(404);
    });

    test('should include trainer info', async () => {
      const res = await request(app)
        .get(`/api/packages/${testPackageId}`);

      expect(res.status).toBe(200);
      expect(res.body.trainer_first_name).toBeDefined();
      expect(res.body.trainer_last_name).toBeDefined();
    });
  });

  describe('PUT /api/packages/:id', () => {
    test('should update package as owner', async () => {
      const res = await request(app)
        .put(`/api/packages/${testPackageId}`)
        .set('Authorization', trainerToken)
        .send({
          name: 'Updated Package Name',
          price: 119.99, // GBP
        });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Updated Package Name');
      expect(res.body.price).toBe(119.99);
    });

    test('should prevent non-owner update', async () => {
      const otherTrainerId = await createUser({
        ...testTrainer,
        email: 'other@test.com',
      });
      const otherToken = `Bearer trainer_${otherTrainerId}`;

      const res = await request(app)
        .put(`/api/packages/${testPackageId}`)
        .set('Authorization', otherToken)
        .send({
          name: 'Hacked Name',
        });

      expect(res.status).toBe(403);

      await db.query(`DELETE FROM users WHERE id = $1`, [otherTrainerId]);
    });

    test('should allow admin to update any package', async () => {
      const res = await request(app)
        .put(`/api/packages/${testPackageId}`)
        .set('Authorization', adminToken)
        .send({
          name: 'Admin Updated',
        });

      expect(res.status).toBe(200);
    });

    test('should validate updated fields', async () => {
      const res = await request(app)
        .put(`/api/packages/${testPackageId}`)
        .set('Authorization', trainerToken)
        .send({
          price: -50,
        });

      expect(res.status).toBe(400);
    });

    test('should deactivate package', async () => {
      const res = await request(app)
        .put(`/api/packages/${testPackageId}`)
        .set('Authorization', trainerToken)
        .send({
          is_active: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.is_active).toBe(false);
    });
  });

  describe('DELETE /api/packages/:id', () => {
    test('should deactivate package as owner', async () => {
      // Create a package to delete
      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Package to Delete',
          session_count: 5,
          price: 49.99, // GBP
          duration_days: 14,
        });

      const pkgId = createRes.body.id;

      const res = await request(app)
        .delete(`/api/packages/${pkgId}`)
        .set('Authorization', trainerToken);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('deleted');
    });

    test('should prevent non-owner delete', async () => {
      const otherTrainerId = await createUser({
        ...testTrainer,
        email: 'other2@test.com',
      });
      const otherToken = `Bearer trainer_${otherTrainerId}`;

      const res = await request(app)
        .delete(`/api/packages/${testPackageId}`)
        .set('Authorization', otherToken);

      expect(res.status).toBe(403);

      await db.query(`DELETE FROM users WHERE id = $1`, [otherTrainerId]);
    });

    test('should return 404 for non-existent package', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';

      const res = await request(app)
        .delete(`/api/packages/${fakeId}`)
        .set('Authorization', trainerToken);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/packages/:id/purchase', () => {
    test('should create subscription for client', async () => {
      // Create active package
      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Purchase Test Package',
          session_count: 8,
          price: 79.99, // GBP
          duration_days: 28,
        });

      const pkgId = createRes.body.id;

      const res = await request(app)
        .post(`/api/packages/${pkgId}/purchase`)
        .set('Authorization', clientToken)
        .send({});

      expect(res.status).toBe(201);
      expect(res.body.subscription).toBeDefined();
      expect(res.body.subscription.status).toBe('pending');
      testSubscriptionId = res.body.subscription.id;
    });

    test('should fail for inactive package', async () => {
      const res = await request(app)
        .post(`/api/packages/${testPackageId}/purchase`)
        .set('Authorization', clientToken)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('no longer available');
    });

    test('should prevent duplicate active subscription', async () => {
      // Create package and subscription
      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Duplicate Test Package',
          session_count: 6,
          price: 59.99, // GBP
          duration_days: 21,
        });

      const pkgId = createRes.body.id;

      // First purchase
      const res1 = await request(app)
        .post(`/api/packages/${pkgId}/purchase`)
        .set('Authorization', clientToken)
        .send({});

      expect(res1.status).toBe(201);

      // Try duplicate
      const res2 = await request(app)
        .post(`/api/packages/${pkgId}/purchase`)
        .set('Authorization', clientToken)
        .send({});

      expect(res2.status).toBe(400);
      expect(res2.body.error).toContain('already have');
    });

    test('should set auto_renew flag', async () => {
      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Auto Renew Test',
          session_count: 4,
          price: 39.99, // GBP
          duration_days: 14,
        });

      const pkgId = createRes.body.id;

      const res = await request(app)
        .post(`/api/packages/${pkgId}/purchase`)
        .set('Authorization', clientToken)
        .send({
          auto_renew: true,
        });

      expect(res.status).toBe(201);
    });

    test('should return 404 for non-existent package', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';

      const res = await request(app)
        .post(`/api/packages/${fakeId}/purchase`)
        .set('Authorization', clientToken)
        .send({});

      expect(res.status).toBe(404);
    });

    test('should require authentication', async () => {
      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Auth Test Package',
          session_count: 3,
          price: 29.99, // GBP
          duration_days: 10,
        });

      const pkgId = createRes.body.id;

      const res = await request(app)
        .post(`/api/packages/${pkgId}/purchase`)
        .send({});

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/packages/my-subscriptions', () => {
    test('should get client subscriptions', async () => {
      const res = await request(app)
        .get('/api/packages/my-subscriptions')
        .set('Authorization', clientToken);

      expect(res.status).toBe(200);
      expect(res.body.subscriptions).toBeInstanceOf(Array);
      expect(res.body.total).toBeGreaterThanOrEqual(0);
    });

    test('should filter by status', async () => {
      const res = await request(app)
        .get('/api/packages/my-subscriptions?status=pending')
        .set('Authorization', clientToken);

      expect(res.status).toBe(200);
      res.body.subscriptions.forEach((s) => {
        expect(s.status).toBe('pending');
      });
    });

    test('should require authentication', async () => {
      const res = await request(app).get('/api/packages/my-subscriptions');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/packages/subscription/:id', () => {
    test('should get subscription details', async () => {
      const res = await request(app)
        .get(`/api/packages/subscription/${testSubscriptionId}`)
        .set('Authorization', clientToken);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(testSubscriptionId);
      expect(res.body.remaining_sessions).toBeGreaterThanOrEqual(0);
    });

    test('should prevent client from viewing other client subscription', async () => {
      const otherClientId = await createUser({
        ...testClient,
        email: 'other3@test.com',
      });
      const otherToken = `Bearer client_${otherClientId}`;

      const res = await request(app)
        .get(`/api/packages/subscription/${testSubscriptionId}`)
        .set('Authorization', otherToken);

      expect(res.status).toBe(403);

      await db.query(`DELETE FROM users WHERE id = $1`, [otherClientId]);
    });

    test('should allow admin to view any subscription', async () => {
      const res = await request(app)
        .get(`/api/packages/subscription/${testSubscriptionId}`)
        .set('Authorization', adminToken);

      expect(res.status).toBe(200);
    });

    test('should return 404 for non-existent subscription', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';

      const res = await request(app)
        .get(`/api/packages/subscription/${fakeId}`)
        .set('Authorization', clientToken);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/packages/subscription/:id/deduct-session', () => {
    test('should deduct session from subscription', async () => {
      // First activate subscription via payment
      await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: testSubscriptionId,
          amount: 79.99,
          payment_method: 'bank_transfer',
        });

      // Create session
      const sessionId = await createSession(testTrainerId);

      const res = await request(app)
        .post(
          `/api/packages/subscription/${testSubscriptionId}/deduct-session`
        )
        .send({
          session_id: sessionId,
          is_no_show: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.remaining_sessions).toBeLessThan(8);
    });

    test('should not deduct for no-show', async () => {
      // First activate subscription
      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'NoShow Test Package',
          session_count: 10,
          price: 99.99, // GBP
          duration_days: 30,
        });

      const pkgId = createRes.body.id;

      const subRes = await request(app)
        .post(`/api/packages/${pkgId}/purchase`)
        .set('Authorization', clientToken)
        .send({});

      const subId = subRes.body.subscription.id;

      // Activate
      await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: subId,
          amount: 99.99,
          payment_method: 'bank_transfer',
        });

      const sessionId = await createSession(testTrainerId);

      const res = await request(app)
        .post(`/api/packages/subscription/${subId}/deduct-session`)
        .send({
          session_id: sessionId,
          is_no_show: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.remaining_sessions).toBe(10);
    });

    test('should prevent duplicate deduction', async () => {
      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Duplicate Deduct Test',
          session_count: 5,
          price: 49.99, // GBP
          duration_days: 15,
        });

      const pkgId = createRes.body.id;

      const subRes = await request(app)
        .post(`/api/packages/${pkgId}/purchase`)
        .set('Authorization', clientToken)
        .send({});

      const subId = subRes.body.subscription.id;

      await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: subId,
          amount: 49.99,
          payment_method: 'bank_transfer',
        });

      const sessionId = await createSession(testTrainerId);

      // First deduction
      const res1 = await request(app)
        .post(`/api/packages/subscription/${subId}/deduct-session`)
        .send({
          session_id: sessionId,
          is_no_show: false,
        });

      expect(res1.status).toBe(200);

      // Duplicate deduction attempt
      const res2 = await request(app)
        .post(`/api/packages/subscription/${subId}/deduct-session`)
        .send({
          session_id: sessionId,
          is_no_show: false,
        });

      expect(res2.status).toBe(400);
      expect(res2.body.error).toContain('already deducted');
    });

    test('should fail for expired subscription', async () => {
      // Create subscription with past end date
      const result = await db.query(
        `INSERT INTO package_subscriptions (client_id, package_id, start_date, end_date, initial_sessions, remaining_sessions, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         RETURNING id`,
        [
          testClientId,
          testPackageId,
          new Date('2020-01-01'),
          new Date('2020-02-01'),
          5,
          5,
        ]
      );

      const expiredSubId = result.rows[0].id;
      const sessionId = await createSession(testTrainerId);

      const res = await request(app)
        .post(`/api/packages/subscription/${expiredSubId}/deduct-session`)
        .send({
          session_id: sessionId,
          is_no_show: false,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('expired');

      // Cleanup
      await db.query(`DELETE FROM package_subscriptions WHERE id = $1`, [expiredSubId]);
    });
  });

  describe('POST /api/packages/subscription/:id/check-expiration', () => {
    test('should check subscription expiration', async () => {
      const res = await request(app)
        .post(`/api/packages/subscription/${testSubscriptionId}/check-expiration`)
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.is_expired).toBeInstanceOf(Boolean);
      expect(res.body.days_until_expiration).toBeGreaterThan(-400);
    });

    test('should mark expired subscriptions', async () => {
      // Create expired subscription
      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Expiration Test',
          session_count: 3,
          price: 29.99, // GBP
          duration_days: 1,
        });

      const pkgId = createRes.body.id;

      const subRes = await db.query(
        `INSERT INTO package_subscriptions (client_id, package_id, start_date, end_date, initial_sessions, remaining_sessions, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         RETURNING id`,
        [
          testClientId,
          pkgId,
          new Date('2024-01-01'),
          new Date('2024-01-02'),
          3,
          3,
        ]
      );

      const expiredSubId = subRes.rows[0].id;

      const res = await request(app)
        .post(`/api/packages/subscription/${expiredSubId}/check-expiration`)
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.is_expired).toBe(true);

      // Cleanup
      await db.query(`DELETE FROM package_subscriptions WHERE id = $1`, [expiredSubId]);
    });

    test('should return 404 for non-existent subscription', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';

      const res = await request(app)
        .post(`/api/packages/subscription/${fakeId}/check-expiration`)
        .send({});

      expect(res.status).toBe(404);
    });
  });

  describe('Edge cases and package expiration logic', () => {
    test('should handle subscription near expiration', async () => {
      // Create subscription expiring in 2 days
      const start = new Date();
      const end = new Date();
      end.setDate(end.getDate() + 2);

      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Near Expiry Package',
          session_count: 2,
          price: 19.99, // GBP
          duration_days: 2,
        });

      const pkgId = createRes.body.id;

      const res = await request(app)
        .post(`/api/packages/${pkgId}/purchase`)
        .set('Authorization', clientToken)
        .send({});

      expect(res.status).toBe(201);
      expect(res.body.subscription).toBeDefined();
    });

    test('should handle zero remaining sessions', async () => {
      const createRes = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Zero Sessions Package',
          session_count: 1,
          price: 9.99, // GBP
          duration_days: 10,
        });

      const pkgId = createRes.body.id;

      const subRes = await request(app)
        .post(`/api/packages/${pkgId}/purchase`)
        .set('Authorization', clientToken)
        .send({});

      const subId = subRes.body.subscription.id;

      // Activate
      await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: subId,
          amount: 9.99,
          payment_method: 'bank_transfer',
        });

      const sessionId = await createSession(testTrainerId);

      // Deduct last session
      const res1 = await request(app)
        .post(`/api/packages/subscription/${subId}/deduct-session`)
        .send({
          session_id: sessionId,
          is_no_show: false,
        });

      expect(res1.status).toBe(200);
      expect(res1.body.remaining_sessions).toBe(0);
    });

    test('should handle large session counts', async () => {
      const res = await request(app)
        .post('/api/packages')
        .set('Authorization', trainerToken)
        .send({
          name: 'Unlimited Package',
          session_count: 100,
          price: 999.99, // GBP
          duration_days: 365,
        });

      expect(res.status).toBe(201);
      expect(res.body.session_count).toBe(100);
    });
  });
});
