const request = require('supertest');
const db = require('../db/db');
const app = require('../index');

describe('Session Management API', () => {
  let trainerId, clientId, sessionId, token, clientToken;

  beforeAll(async () => {
    // Create trainer user
    const trainerRes = await request(app)
      .post('/api/auth/signup')
      .send({
        email: `trainer${Date.now()}@test.com`,
        password: 'Test@123456',
        first_name: 'Trainer',
        last_name: 'Test',
        role: 'trainer'
      });
    trainerId = trainerRes.body.user.id;
    token = trainerRes.body.token;

    // Create client user
    const clientRes = await request(app)
      .post('/api/auth/signup')
      .send({
        email: `client${Date.now()}@test.com`,
        password: 'Test@123456',
        first_name: 'Client',
        last_name: 'Test',
        role: 'client'
      });
    clientId = clientRes.body.user.id;
    clientToken = clientRes.body.token;
  });

  afterAll(async () => {
    await db.query('DELETE FROM sessions');
    await db.query('DELETE FROM users');
  });

  // CREATE SESSION TESTS
  describe('POST /api/sessions - Create Session', () => {
    test('Create 1:1 session successfully', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      const endTime = new Date(tomorrow);
      endTime.setHours(11, 0, 0, 0);

      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio A',
          max_capacity: 1
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.session_type).toBe('1:1');
      expect(res.body.status).toBe('scheduled');
      sessionId = res.body.id;
    });

    test('Create small group session', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 2);
      tomorrow.setHours(14, 0, 0, 0);
      const endTime = new Date(tomorrow);
      endTime.setHours(15, 0, 0, 0);

      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: 'small_group',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio B',
          max_capacity: 5,
          notes: 'Beginner group fitness'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.session_type).toBe('small_group');
      expect(res.body.max_capacity).toBe(5);
    });

    test('Reject session with end time before start time', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const endTime = new Date(tomorrow);
      endTime.setDate(endTime.getDate() - 1);

      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio A'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toContain('End time must be after start time');
    });

    test('Reject session in the past', async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const endTime = new Date(yesterday);
      endTime.setHours(endTime.getHours() + 1);

      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: yesterday.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio A'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toContain('past');
    });

    test('Prevent overlapping sessions for trainer', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 3);
      tomorrow.setHours(10, 0, 0, 0);
      const endTime = new Date(tomorrow);
      endTime.setHours(11, 0, 0, 0);

      // Create first session
      await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio A'
        });

      // Try to create overlapping session
      const overlapStart = new Date(tomorrow);
      overlapStart.setHours(10, 30, 0, 0);
      const overlapEnd = new Date(overlapStart);
      overlapEnd.setHours(11, 30, 0, 0);

      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: overlapStart.toISOString(),
          end_time: overlapEnd.toISOString(),
          location: 'Studio B'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toContain('overlapping');
    });
  });

  // GET SESSIONS TESTS
  describe('GET /api/sessions - List Sessions', () => {
    test('Get all sessions', async () => {
      const res = await request(app)
        .get('/api/sessions')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    test('Filter sessions by status', async () => {
      const res = await request(app)
        .get('/api/sessions')
        .query({ status: 'scheduled' })
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      res.body.forEach(session => {
        expect(session.status).toBe('scheduled');
      });
    });

    test('Filter sessions by session_type', async () => {
      const res = await request(app)
        .get('/api/sessions')
        .query({ session_type: '1:1' })
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      res.body.forEach(session => {
        expect(session.session_type).toBe('1:1');
      });
    });

    test('Filter sessions by trainer', async () => {
      const res = await request(app)
        .get('/api/sessions')
        .query({ trainer_id: trainerId })
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      res.body.forEach(session => {
        expect(session.trainer_id).toBe(trainerId);
      });
    });
  });

  // GET SESSION DETAILS
  describe('GET /api/sessions/:id - Session Details', () => {
    test('Get session details successfully', async () => {
      const res = await request(app)
        .get(`/api/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.id).toBe(sessionId);
      expect(res.body).toHaveProperty('participants');
      expect(Array.isArray(res.body.participants)).toBe(true);
    });

    test('Return 404 for non-existent session', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440000';
      const res = await request(app)
        .get(`/api/sessions/${fakeId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(404);
    });
  });

  // BOOKING TESTS
  describe('POST /api/sessions/:id/book - Book Session', () => {
    test('Client books session successfully', async () => {
      const res = await request(app)
        .post(`/api/sessions/${sessionId}/book`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({});

      expect(res.statusCode).toBe(201);
      expect(res.body.client_id).toBe(clientId);
      expect(res.body.attendance_status).toBe('scheduled');
    });

    test('Prevent duplicate booking', async () => {
      const res = await request(app)
        .post(`/api/sessions/${sessionId}/book`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({});

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toContain('already booked');
    });

    test('Reject booking for cancelled session', async () => {
      // Create and cancel a session
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 5);
      tomorrow.setHours(16, 0, 0, 0);
      const endTime = new Date(tomorrow);
      endTime.setHours(17, 0, 0, 0);

      const createRes = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio C'
        });

      const cancelledSessionId = createRes.body.id;

      // Cancel the session
      await request(app)
        .post(`/api/sessions/${cancelledSessionId}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ reason: 'Trainer emergency' });

      // Try to book cancelled session
      const bookRes = await request(app)
        .post(`/api/sessions/${cancelledSessionId}/book`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({});

      expect(bookRes.statusCode).toBe(400);
      expect(bookRes.body.error).toContain('cancelled');
    });

    test('Enforce capacity limit', async () => {
      // Create session with capacity 1
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 6);
      tomorrow.setHours(9, 0, 0, 0);
      const endTime = new Date(tomorrow);
      endTime.setHours(10, 0, 0, 0);

      const createRes = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: 'small_group',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio D',
          max_capacity: 1
        });

      const capacitySessionId = createRes.body.id;

      // First client books
      await request(app)
        .post(`/api/sessions/${capacitySessionId}/book`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({});

      // Create second client
      const client2Res = await request(app)
        .post('/api/auth/signup')
        .send({
          email: `client2${Date.now()}@test.com`,
          password: 'Test@123456',
          first_name: 'Client2',
          last_name: 'Test',
          role: 'client'
        });

      // Second client tries to book full session
      const bookRes = await request(app)
        .post(`/api/sessions/${capacitySessionId}/book`)
        .set('Authorization', `Bearer ${client2Res.body.token}`)
        .send({});

      expect(bookRes.statusCode).toBe(400);
      expect(bookRes.body.error).toContain('full');
    });
  });

  // CANCELLATION TESTS
  describe('POST /api/sessions/:id/cancel - Cancel Session', () => {
    test('Cancel session 24+ hours before start', async () => {
      const in2Days = new Date();
      in2Days.setDate(in2Days.getDate() + 2);
      in2Days.setHours(12, 0, 0, 0);
      const endTime = new Date(in2Days);
      endTime.setHours(13, 0, 0, 0);

      const createRes = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: in2Days.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio E'
        });

      const cancelSessionId = createRes.body.id;

      const res = await request(app)
        .post(`/api/sessions/${cancelSessionId}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ reason: 'Trainer illness' });

      expect(res.statusCode).toBe(200);
      expect(res.body.refundPercentage).toBe(100);
      expect(res.body.hoursUntilSession).toBeGreaterThan(24);
    });

    test('Cancel within 24 hours applies penalty', async () => {
      const in12Hours = new Date();
      in12Hours.setHours(in12Hours.getHours() + 12);
      const endTime = new Date(in12Hours);
      endTime.setHours(endTime.getHours() + 1);

      const createRes = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: in12Hours.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio F'
        });

      const cancelSessionId = createRes.body.id;

      const res = await request(app)
        .post(`/api/sessions/${cancelSessionId}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ reason: 'Emergency' });

      expect(res.statusCode).toBe(200);
      expect(res.body.refundPercentage).toBe(50);
      expect(res.body.hoursUntilSession).toBeLessThan(24);
    });

    test('Cannot cancel completed sessions', async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const endTime = new Date(yesterday);
      endTime.setHours(endTime.getHours() + 1);

      // Manually create a completed session
      const result = await db.query(
        `INSERT INTO sessions (trainer_id, session_type, start_time, end_time, location, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [trainerId, '1:1', yesterday.toISOString(), endTime.toISOString(), 'Studio G', 'completed']
      );

      const completedSessionId = result.rows[0].id;

      const res = await request(app)
        .post(`/api/sessions/${completedSessionId}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ reason: 'Test' });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toContain('completed');
    });
  });

  // RESCHEDULE TESTS
  describe('POST /api/sessions/:id/reschedule - Reschedule Session', () => {
    test('Reschedule session successfully', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 7);
      tomorrow.setHours(15, 0, 0, 0);
      const endTime = new Date(tomorrow);
      endTime.setHours(16, 0, 0, 0);

      const createRes = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio H'
        });

      const rescheduleSessionId = createRes.body.id;

      // Set new time 2 days later
      const newStart = new Date(tomorrow);
      newStart.setDate(newStart.getDate() + 2);
      const newEnd = new Date(newStart);
      newEnd.setHours(newEnd.getHours() + 1);

      const res = await request(app)
        .post(`/api/sessions/${rescheduleSessionId}/reschedule`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          new_start_time: newStart.toISOString(),
          new_end_time: newEnd.toISOString(),
          reason: 'Trainer scheduling conflict'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('original_session');
      expect(res.body).toHaveProperty('new_session');
      expect(res.body.new_session.status).toBe('scheduled');
    });

    test('Cannot reschedule to overlapping time', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 8);
      tomorrow.setHours(10, 0, 0, 0);
      const endTime = new Date(tomorrow);
      endTime.setHours(11, 0, 0, 0);

      // Create two sessions
      const session1Res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio I'
        });

      const session2Start = new Date(tomorrow);
      session2Start.setHours(14, 0, 0, 0);
      const session2End = new Date(session2Start);
      session2End.setHours(15, 0, 0, 0);

      const session2Res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: session2Start.toISOString(),
          end_time: session2End.toISOString(),
          location: 'Studio J'
        });

      // Try to reschedule session1 to session2's time
      const res = await request(app)
        .post(`/api/sessions/${session1Res.body.id}/reschedule`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          new_start_time: session2Start.toISOString(),
          new_end_time: session2End.toISOString()
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toContain('overlapping');
    });
  });

  // UPDATE SESSION TESTS
  describe('PUT /api/sessions/:id - Update Session', () => {
    test('Update session details', async () => {
      const res = await request(app)
        .put(`/api/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          location: 'Studio Updated'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.location).toBe('Studio Updated');
    });

    test('Cannot update completed session', async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const endTime = new Date(yesterday);
      endTime.setHours(endTime.getHours() + 1);

      const result = await db.query(
        `INSERT INTO sessions (trainer_id, session_type, start_time, end_time, location, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [trainerId, '1:1', yesterday.toISOString(), endTime.toISOString(), 'Studio K', 'completed']
      );

      const completedSessionId = result.rows[0].id;

      const res = await request(app)
        .put(`/api/sessions/${completedSessionId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          location: 'New Location'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toContain('completed');
    });
  });

  // DELETE SESSION TESTS
  describe('DELETE /api/sessions/:id - Delete Session', () => {
    test('Admin can delete session', async () => {
      // Create admin token
      const adminRes = await request(app)
        .post('/api/auth/signup')
        .send({
          email: `admin${Date.now()}@test.com`,
          password: 'Test@123456',
          first_name: 'Admin',
          last_name: 'Test',
          role: 'admin'
        });

      const adminToken = adminRes.body.token;

      // Create a session to delete
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 10);
      tomorrow.setHours(11, 0, 0, 0);
      const endTime = new Date(tomorrow);
      endTime.setHours(12, 0, 0, 0);

      const createRes = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio L'
        });

      const deleteSessionId = createRes.body.id;

      const res = await request(app)
        .delete(`/api/sessions/${deleteSessionId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toContain('deleted');
    });

    test('Non-admin cannot delete session', async () => {
      const res = await request(app)
        .delete(`/api/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(403);
    });
  });

  // AVAILABILITY TESTS
  describe('GET /api/sessions/:id/availability - Get Available Slots', () => {
    test('Get available slots for rescheduling', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 11);
      tomorrow.setHours(9, 0, 0, 0);
      const endTime = new Date(tomorrow);
      endTime.setHours(10, 0, 0, 0);

      const createRes = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          session_type: '1:1',
          start_time: tomorrow.toISOString(),
          end_time: endTime.toISOString(),
          location: 'Studio M'
        });

      const availSessionId = createRes.body.id;

      const res = await request(app)
        .get(`/api/sessions/${availSessionId}/availability`)
        .query({ date: tomorrow.toISOString() })
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      
      // Verify slot structure
      res.body.forEach(slot => {
        expect(slot).toHaveProperty('start');
        expect(slot).toHaveProperty('end');
      });
    });
  });
});
