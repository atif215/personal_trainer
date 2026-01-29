// All currency amounts in this test file are in GBP (British Pounds - £)
const request = require('supertest');
const db = require('../../db/db');

let app;
let server;
let testClientId, testTrainerId, testPackageId, testSubscriptionId, testPaymentId;
let clientToken, trainerToken, adminToken;

// Mock user data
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

// Helper to create user
const createUser = async (userData) => {
  const result = await db.query(
    `INSERT INTO users (email, password_hash, first_name, last_name, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [userData.email, userData.password, userData.first_name, userData.last_name, userData.role]
  );
  return result.rows[0].id;
};

// Helper to create package
const createPackage = async (trainerId) => {
  const result = await db.query(
    `INSERT INTO packages (trainer_id, name, description, session_count, price, duration_days, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, true)
     RETURNING id`,
    [trainerId, 'Test Package', 'Test Description', 10, 99.99, 30] // 99.99 GBP
  );
  return result.rows[0].id;
};

// Helper to create subscription
const createSubscription = async (clientId, packageId) => {
  const start = new Date();
  const end = new Date();
  end.setDate(end.getDate() + 30);

  const result = await db.query(
    `INSERT INTO package_subscriptions (client_id, package_id, start_date, end_date, initial_sessions, remaining_sessions, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'active')
     RETURNING id`,
    [clientId, packageId, start, end, 10, 10] // 10 sessions each
  );
  return result.rows[0].id;
};

describe('Payment Routes', () => {
  beforeAll(async () => {
    // Initialize app
    process.env.NODE_ENV = 'test';
    app = require('../../../index.js');
    server = app.listen(3001);

    // Create test users
    testClientId = await createUser(testClient);
    testTrainerId = await createUser(testTrainer);

    // Create test package
    testPackageId = await createPackage(testTrainerId);

    // Create test subscription
    testSubscriptionId = await createSubscription(testClientId, testPackageId);

    // Generate mock tokens
    clientToken = `Bearer client_${testClientId}`;
    trainerToken = `Bearer trainer_${testTrainerId}`;
    adminToken = `Bearer admin_test`;
  });

  afterAll(async () => {
    // Cleanup
    await db.query(`DELETE FROM payments WHERE client_id = $1`, [testClientId]);
    await db.query(`DELETE FROM package_subscriptions WHERE client_id = $1`, [testClientId]);
    await db.query(`DELETE FROM packages WHERE trainer_id = $1`, [testTrainerId]);
    await db.query(`DELETE FROM users WHERE id IN ($1, $2)`, [testClientId, testTrainerId]);
    server.close();
  });

  describe('POST /api/payments/confirm', () => {
    test('should confirm payment successfully', async () => {
      const res = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: testSubscriptionId,
          amount: 99.99, // GBP
          payment_method: 'bank_transfer',
          notes: 'Test payment',
        });

      expect(res.status).toBe(201);
      expect(res.body.payment).toBeDefined();
      expect(res.body.payment.status).toBe('completed');
      expect(res.body.payment.confirmation_code).toBeDefined();
      testPaymentId = res.body.payment.id;
    });

    test('should fail with invalid subscription ID', async () => {
      const res = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: 'invalid-uuid',
          amount: 99.99, // GBP
          payment_method: 'bank_transfer',
        });

      expect(res.status).toBe(400);
      expect(res.body.errors).toBeDefined();
    });

    test('should fail with mismatched amount', async () => {
      const newSub = await createSubscription(testClientId, testPackageId);

      const res = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: newSub,
          amount: 50.00, // GBP
          payment_method: 'bank_transfer',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('does not match');
    });

    test('should fail if subscription not found', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';

      const res = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: fakeId,
          amount: 99.99, // GBP
          payment_method: 'bank_transfer',
        });

      expect(res.status).toBe(404);
      expect(res.body.error).toContain('not found');
    });

    test('should fail with invalid payment method', async () => {
      const newSub = await createSubscription(testClientId, testPackageId);

      const res = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: newSub,
          amount: 99.99, // GBP
          payment_method: 'invalid_method',
        });

      expect(res.status).toBe(400);
    });

    test('should accept multiple payment methods', async () => {
      const methods = ['card', 'cash', 'other'];

      for (const method of methods) {
        const newSub = await createSubscription(testClientId, testPackageId);

        const res = await request(app)
          .post('/api/payments/confirm')
          .set('Authorization', clientToken)
          .send({
            subscription_id: newSub,
            amount: 99.99, // GBP
            payment_method: method,
          });

        expect(res.status).toBe(201);
        expect(res.body.payment.status).toBe('completed');
      }
    });

    test('should require authentication', async () => {
      const res = await request(app)
        .post('/api/payments/confirm')
        .send({
          subscription_id: testSubscriptionId,
          amount: 99.99, // GBP
          payment_method: 'bank_transfer',
        });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/payments', () => {
    test('should get payment history for client', async () => {
      const res = await request(app)
        .get('/api/payments')
        .set('Authorization', clientToken);

      expect(res.status).toBe(200);
      expect(res.body.payments).toBeInstanceOf(Array);
      expect(res.body.pagination).toBeDefined();
      expect(res.body.pagination.total).toBeGreaterThan(0);
    });

    test('should filter by status', async () => {
      const res = await request(app)
        .get('/api/payments?status=completed')
        .set('Authorization', clientToken);

      expect(res.status).toBe(200);
      expect(res.body.payments).toBeInstanceOf(Array);
      res.body.payments.forEach((p) => {
        expect(p.status).toBe('completed');
      });
    });

    test('should handle pagination', async () => {
      const res = await request(app)
        .get('/api/payments?limit=5&offset=0')
        .set('Authorization', clientToken);

      expect(res.status).toBe(200);
      expect(res.body.pagination.limit).toBe(5);
      expect(res.body.pagination.offset).toBe(0);
    });

    test('should fail with invalid status filter', async () => {
      const res = await request(app)
        .get('/api/payments?status=invalid')
        .set('Authorization', clientToken);

      expect(res.status).toBe(400);
    });

    test('should require authentication', async () => {
      const res = await request(app).get('/api/payments');

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/payments/:id', () => {
    test('should get payment details', async () => {
      const res = await request(app)
        .get(`/api/payments/${testPaymentId}`)
        .set('Authorization', clientToken);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(testPaymentId);
      expect(res.body.amount).toBeDefined();
      expect(res.body.status).toBe('completed');
    });

    test('should fail with invalid payment ID', async () => {
      const res = await request(app)
        .get('/api/payments/invalid-id')
        .set('Authorization', clientToken);

      expect(res.status).toBe(400);
    });

    test('should return 404 for non-existent payment', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';

      const res = await request(app)
        .get(`/api/payments/${fakeId}`)
        .set('Authorization', clientToken);

      expect(res.status).toBe(404);
    });

    test('should prevent client from viewing other client payments', async () => {
      const otherClientId = await createUser({
        ...testClient,
        email: 'other@test.com',
      });

      const otherToken = `Bearer client_${otherClientId}`;

      const res = await request(app)
        .get(`/api/payments/${testPaymentId}`)
        .set('Authorization', otherToken);

      expect(res.status).toBe(403);

      // Cleanup
      await db.query(`DELETE FROM users WHERE id = $1`, [otherClientId]);
    });

    test('should allow admin to view any payment', async () => {
      const res = await request(app)
        .get(`/api/payments/${testPaymentId}`)
        .set('Authorization', adminToken);

      expect(res.status).toBe(200);
    });
  });

  describe('POST /api/payments/:id/refund', () => {
    test('should refund payment successfully', async () => {
      const res = await request(app)
        .post(`/api/payments/${testPaymentId}/refund`)
        .set('Authorization', clientToken)
        .send({
          reason: 'Client requested refund',
        });

      expect(res.status).toBe(200);
      expect(res.body.payment.status).toBe('refunded');
      expect(res.body.payment.refund_amount).toBe(99.99); // GBP
    });

    test('should allow partial refund', async () => {
      // Create another payment
      const newSub = await createSubscription(testClientId, testPackageId);
      const payRes = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: newSub,
          amount: 99.99, // GBP
          payment_method: 'bank_transfer',
        });

      const paymentId = payRes.body.payment.id;

      const res = await request(app)
        .post(`/api/payments/${paymentId}/refund`)
        .set('Authorization', clientToken)
        .send({
          reason: 'Partial refund',
          refund_amount: 50.00, // GBP
        });

      expect(res.status).toBe(200);
      expect(res.body.payment.refund_amount).toBe(50.00);
    });

    test('should fail to refund non-existent payment', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';

      const res = await request(app)
        .post(`/api/payments/${fakeId}/refund`)
        .set('Authorization', clientToken)
        .send({
          reason: 'Test refund',
        });

      expect(res.status).toBe(404);
    });

    test('should fail to refund already refunded payment', async () => {
      const res = await request(app)
        .post(`/api/payments/${testPaymentId}/refund`)
        .set('Authorization', clientToken)
        .send({
          reason: 'Duplicate refund attempt',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('already refunded');
    });

    test('should reject refund amount exceeding payment', async () => {
      const newSub = await createSubscription(testClientId, testPackageId);
      const payRes = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: newSub,
          amount: 99.99, // GBP
          payment_method: 'bank_transfer',
        });

      const paymentId = payRes.body.payment.id;

      const res = await request(app)
        .post(`/api/payments/${paymentId}/refund`)
        .set('Authorization', clientToken)
        .send({
          reason: 'Excessive refund',
          refund_amount: 150.00, // GBP
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('exceeds');
    });

    test('should require reason', async () => {
      const newSub = await createSubscription(testClientId, testPackageId);
      const payRes = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: newSub,
          amount: 99.99, // GBP
          payment_method: 'bank_transfer',
        });

      const paymentId = payRes.body.payment.id;

      const res = await request(app)
        .post(`/api/payments/${paymentId}/refund`)
        .set('Authorization', clientToken)
        .send({});

      expect(res.status).toBe(400);
    });

    test('should prevent unauthorized refund', async () => {
      const otherClientId = await createUser({
        ...testClient,
        email: 'other2@test.com',
      });
      const otherToken = `Bearer client_${otherClientId}`;

      const res = await request(app)
        .post(`/api/payments/${testPaymentId}/refund`)
        .set('Authorization', otherToken)
        .send({
          reason: 'Unauthorized refund',
        });

      expect(res.status).toBe(403);

      // Cleanup
      await db.query(`DELETE FROM users WHERE id = $1`, [otherClientId]);
    });
  });

  describe('GET /api/payments/trainer/:trainer_id/summary', () => {
    test('should get trainer payment summary', async () => {
      const res = await request(app)
        .get(`/api/payments/trainer/${testTrainerId}/summary`)
        .set('Authorization', trainerToken);

      expect(res.status).toBe(200);
      expect(res.body.summary).toBeDefined();
      expect(res.body.summary.total_payments).toBeGreaterThanOrEqual(0);
      expect(res.body.summary.total_revenue).toBeGreaterThanOrEqual(0);
    });

    test('should prevent trainer from viewing other trainer summary', async () => {
      const otherTrainerId = await createUser({
        ...testTrainer,
        email: 'other_trainer@test.com',
      });
      const otherToken = `Bearer trainer_${otherTrainerId}`;

      const res = await request(app)
        .get(`/api/payments/trainer/${testTrainerId}/summary`)
        .set('Authorization', otherToken);

      expect(res.status).toBe(403);

      // Cleanup
      await db.query(`DELETE FROM users WHERE id = $1`, [otherTrainerId]);
    });

    test('should allow admin to view any trainer summary', async () => {
      const res = await request(app)
        .get(`/api/payments/trainer/${testTrainerId}/summary`)
        .set('Authorization', adminToken);

      expect(res.status).toBe(200);
    });

    test('should return correct metrics', async () => {
      const res = await request(app)
        .get(`/api/payments/trainer/${testTrainerId}/summary`)
        .set('Authorization', trainerToken);

      expect(res.status).toBe(200);
      expect(res.body.summary.net_revenue).toBe(
        res.body.summary.total_revenue - res.body.summary.total_refunded
      );
    });

    test('should fail with invalid trainer ID', async () => {
      const res = await request(app)
        .get('/api/payments/trainer/invalid-id/summary')
        .set('Authorization', trainerToken);

      expect(res.status).toBe(400);
    });
  });

  describe('Edge cases and validation', () => {
    test('should handle missing required fields', async () => {
      const res = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: testSubscriptionId,
        });

      expect(res.status).toBe(400);
    });

    test('should handle negative amount', async () => {
      const res = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: testSubscriptionId,
          amount: -99.99,
          payment_method: 'bank_transfer',
        });

      expect(res.status).toBe(400);
    });

    test('should validate zero amount', async () => {
      const res = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: testSubscriptionId,
          amount: 0,
          payment_method: 'bank_transfer',
        });

      expect(res.status).toBe(400);
    });

    test('should handle large amounts', async () => {
      const newSub = await createSubscription(testClientId, testPackageId);
      const largeAmount = 999999.99;

      const res = await request(app)
        .post('/api/payments/confirm')
        .set('Authorization', clientToken)
        .send({
          subscription_id: newSub,
          amount: largeAmount,
          payment_method: 'bank_transfer',
        });

      expect([201, 400]).toContain(res.status);
    });
  });
});
