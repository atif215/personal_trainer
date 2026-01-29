const request = require('supertest');
const db = require('../db/db');
const app = require('../index');

describe('Program Management API', () => {
  let trainerId, clientId, programId, token, clientToken, exerciseId;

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
    await db.query('DELETE FROM exercises');
    await db.query('DELETE FROM programs');
    await db.query('DELETE FROM users');
  });

  // CREATE PROGRAM TESTS
  describe('POST /api/programs - Create Program', () => {
    test('Create program successfully', async () => {
      const res = await request(app)
        .post('/api/programs')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Beginner Strength Training',
          description: 'Perfect for getting started with weightlifting',
          program_type: 'strength',
          difficulty_level: 'beginner',
          duration_weeks: 8,
          target_goals: ['Build muscle', 'Increase strength'],
          prerequisites: 'None'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.name).toBe('Beginner Strength Training');
      expect(res.body.is_template).toBe(true);
      expect(res.body.trainer_id).toBe(trainerId);
      programId = res.body.id;
    });

    test('Create cardio program', async () => {
      const res = await request(app)
        .post('/api/programs')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'HIIT Cardio Blitz',
          description: 'High intensity interval training',
          program_type: 'cardio',
          difficulty_level: 'intermediate',
          duration_weeks: 6
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.program_type).toBe('cardio');
    });

    test('Reject program with invalid type', async () => {
      const res = await request(app)
        .post('/api/programs')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Invalid Program',
          program_type: 'invalid_type',
          difficulty_level: 'beginner',
          duration_weeks: 8
        });

      expect(res.statusCode).toBe(400);
    });

    test('Reject program with short name', async () => {
      const res = await request(app)
        .post('/api/programs')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'AB',
          program_type: 'strength',
          difficulty_level: 'beginner',
          duration_weeks: 8
        });

      expect(res.statusCode).toBe(400);
    });

    test('Only trainers can create programs', async () => {
      const res = await request(app)
        .post('/api/programs')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({
          name: 'Unauthorized Program',
          program_type: 'strength',
          difficulty_level: 'beginner',
          duration_weeks: 8
        });

      expect(res.statusCode).toBe(403);
    });
  });

  // GET PROGRAMS TESTS
  describe('GET /api/programs - List Programs', () => {
    test('Get all programs', async () => {
      const res = await request(app)
        .get('/api/programs')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    test('Filter programs by type', async () => {
      const res = await request(app)
        .get('/api/programs')
        .query({ program_type: 'strength' })
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      res.body.forEach(program => {
        expect(program.program_type).toBe('strength');
      });
    });

    test('Filter programs by difficulty', async () => {
      const res = await request(app)
        .get('/api/programs')
        .query({ difficulty_level: 'beginner' })
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      res.body.forEach(program => {
        expect(program.difficulty_level).toBe('beginner');
      });
    });

    test('Filter programs by trainer', async () => {
      const res = await request(app)
        .get('/api/programs')
        .query({ trainer_id: trainerId })
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      res.body.forEach(program => {
        expect(program.trainer_id).toBe(trainerId);
      });
    });

    test('Filter templates only', async () => {
      const res = await request(app)
        .get('/api/programs')
        .query({ is_template: true })
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      res.body.forEach(program => {
        expect(program.is_template).toBe(true);
      });
    });
  });

  // GET PROGRAM DETAILS
  describe('GET /api/programs/:id - Program Details', () => {
    test('Get program with exercises', async () => {
      const res = await request(app)
        .get(`/api/programs/${programId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.id).toBe(programId);
      expect(res.body).toHaveProperty('exercises');
      expect(Array.isArray(res.body.exercises)).toBe(true);
    });

    test('Return 404 for invalid program', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440000';
      const res = await request(app)
        .get(`/api/programs/${fakeId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(404);
    });
  });

  // ADD EXERCISE TESTS
  describe('POST /api/programs/:id/exercises - Add Exercise', () => {
    test('Add exercise to program', async () => {
      const res = await request(app)
        .post(`/api/programs/${programId}/exercises`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Barbell Squat',
          description: 'Full body compound movement',
          muscle_groups: ['legs', 'glutes'],
          difficulty_level: 'beginner',
          sets: 3,
          reps: 12,
          weight_lb: 185,
          rest_seconds: 90,
          position: 1,
          instructions: 'Lower until thighs parallel to ground'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.name).toBe('Barbell Squat');
      expect(res.body.sets).toBe(3);
      expect(res.body.reps).toBe(12);
      exerciseId = res.body.id;
    });

    test('Add cardio exercise with duration', async () => {
      const res = await request(app)
        .post(`/api/programs/${programId}/exercises`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Running',
          muscle_groups: ['cardiovascular'],
          difficulty_level: 'intermediate',
          duration_seconds: 600,
          position: 2
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.duration_seconds).toBe(600);
    });

    test('Reject exercise with invalid position', async () => {
      const res = await request(app)
        .post(`/api/programs/${programId}/exercises`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Test Exercise',
          muscle_groups: ['legs'],
          difficulty_level: 'beginner',
          position: 'invalid'
        });

      expect(res.statusCode).toBe(400);
    });

    test('Only trainer who created program can add exercises', async () => {
      const res = await request(app)
        .post(`/api/programs/${programId}/exercises`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({
          name: 'Unauthorized Exercise',
          muscle_groups: ['legs'],
          difficulty_level: 'beginner',
          position: 3
        });

      expect(res.statusCode).toBe(403);
    });
  });

  // GET EXERCISES
  describe('GET /api/programs/:id/exercises - List Exercises', () => {
    test('Get all exercises for program', async () => {
      const res = await request(app)
        .get(`/api/programs/${programId}/exercises`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    test('Exercises ordered by position', async () => {
      const res = await request(app)
        .get(`/api/programs/${programId}/exercises`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      for (let i = 1; i < res.body.length; i++) {
        expect(res.body[i].position).toBeGreaterThanOrEqual(res.body[i - 1].position);
      }
    });
  });

  // UPDATE EXERCISE
  describe('PUT /api/programs/:programId/exercises/:exerciseId - Update Exercise', () => {
    test('Update exercise details', async () => {
      const res = await request(app)
        .put(`/api/programs/${programId}/exercises/${exerciseId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          reps: 15,
          rest_seconds: 120
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.reps).toBe(15);
      expect(res.body.rest_seconds).toBe(120);
    });

    test('Trainer can only update own program exercises', async () => {
      const res = await request(app)
        .put(`/api/programs/${programId}/exercises/${exerciseId}`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({
          reps: 20
        });

      expect(res.statusCode).toBe(403);
    });
  });

  // DELETE EXERCISE
  describe('DELETE /api/programs/:programId/exercises/:exerciseId - Delete Exercise', () => {
    test('Delete exercise from program', async () => {
      // Create exercise first
      const createRes = await request(app)
        .post(`/api/programs/${programId}/exercises`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Exercise to Delete',
          muscle_groups: ['arms'],
          difficulty_level: 'beginner',
          position: 10
        });

      const deleteExerciseId = createRes.body.id;

      // Delete it
      const res = await request(app)
        .delete(`/api/programs/${programId}/exercises/${deleteExerciseId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toContain('deleted');
    });

    test('Cannot delete exercise from other trainer\'s program', async () => {
      const res = await request(app)
        .delete(`/api/programs/${programId}/exercises/${exerciseId}`)
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.statusCode).toBe(403);
    });
  });

  // ASSIGN PROGRAM
  describe('POST /api/programs/:id/assign - Assign Program', () => {
    test('Trainer assigns program to client', async () => {
      const res = await request(app)
        .post(`/api/programs/${programId}/assign`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          client_id: clientId,
          start_date: new Date().toISOString()
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.client_id).toBe(clientId);
      expect(res.body.program_id).toBe(programId);
      expect(res.body.is_completed).toBe(false);
    });

    test('Prevent duplicate enrollment', async () => {
      const res = await request(app)
        .post(`/api/programs/${programId}/assign`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          client_id: clientId
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toContain('already enrolled');
    });

    test('Only trainer can assign programs', async () => {
      const res = await request(app)
        .post(`/api/programs/${programId}/assign`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({
          client_id: clientId
        });

      expect(res.statusCode).toBe(403);
    });
  });

  // GET ENROLLMENTS
  describe('GET /api/programs/:id/enrollments - Get Enrollments', () => {
    test('Get program enrollments', async () => {
      const res = await request(app)
        .get(`/api/programs/${programId}/enrollments`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    test('Only trainer can view enrollments', async () => {
      const res = await request(app)
        .get(`/api/programs/${programId}/enrollments`)
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.statusCode).toBe(403);
    });
  });

  // GET CLIENT PROGRAMS
  describe('GET /api/programs/client/:client_id - Client Programs', () => {
    test('Get client\'s enrolled programs', async () => {
      const res = await request(app)
        .get(`/api/programs/client/${clientId}`)
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      
      // Verify enrolled program is in list
      const enrolledProgram = res.body.find(p => p.id === programId);
      expect(enrolledProgram).toBeDefined();
    });

    test('Prevent unauthorized access to other client\'s programs', async () => {
      // Create another client
      const otherClientRes = await request(app)
        .post('/api/auth/signup')
        .send({
          email: `client2${Date.now()}@test.com`,
          password: 'Test@123456',
          first_name: 'Other',
          last_name: 'Client',
          role: 'client'
        });

      // Try to access first client's programs
      const res = await request(app)
        .get(`/api/programs/client/${clientId}`)
        .set('Authorization', `Bearer ${otherClientRes.body.token}`);

      expect(res.statusCode).toBe(403);
    });
  });

  // COMPLETE PROGRAM
  describe('POST /api/programs/:id/complete - Complete Program', () => {
    test('Mark program as complete', async () => {
      const res = await request(app)
        .post(`/api/programs/${programId}/complete`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          client_id: clientId
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.is_completed).toBe(true);
    });
  });

  // UPDATE PROGRAM
  describe('PUT /api/programs/:id - Update Program', () => {
    test('Update program details', async () => {
      const res = await request(app)
        .put(`/api/programs/${programId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: 'Updated description'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.description).toBe('Updated description');
    });

    test('Cannot update other trainer\'s program', async () => {
      // Create another trainer
      const otherTrainerRes = await request(app)
        .post('/api/auth/signup')
        .send({
          email: `trainer2${Date.now()}@test.com`,
          password: 'Test@123456',
          first_name: 'Other',
          last_name: 'Trainer',
          role: 'trainer'
        });

      const res = await request(app)
        .put(`/api/programs/${programId}`)
        .set('Authorization', `Bearer ${otherTrainerRes.body.token}`)
        .send({
          description: 'Hacked!'
        });

      expect(res.statusCode).toBe(403);
    });
  });

  // DELETE PROGRAM
  describe('DELETE /api/programs/:id - Delete Program', () => {
    test('Trainer can delete program', async () => {
      // Create program to delete
      const createRes = await request(app)
        .post('/api/programs')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Program to Delete',
          program_type: 'strength',
          difficulty_level: 'beginner',
          duration_weeks: 8
        });

      const deleteProgId = createRes.body.id;

      const res = await request(app)
        .delete(`/api/programs/${deleteProgId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toContain('deleted');
    });

    test('Cannot delete other trainer\'s program', async () => {
      const res = await request(app)
        .delete(`/api/programs/${programId}`)
        .set('Authorization', `Bearer ${clientToken}`);

      expect(res.statusCode).toBe(403);
    });
  });
});
