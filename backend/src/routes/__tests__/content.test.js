// All currency amounts in this test file are in GBP (British Pounds - £)
const request = require('supertest');
const express = require('express');
const db = require('../../db/db');
const contentRoutes = require('../content');
const { authenticate } = require('../../middleware/auth');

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

app.use('/api/content', contentRoutes);

describe('Content Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/content - Create Content', () => {
    test('should create content with valid data', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockContent = {
        rows: [{
          id: 'content-123',
          program_id: 'program-456',
          title: 'Video Lesson 1',
          content_type: 'video',
          file_url: 'https://example.com/video1.mp4',
          file_size_bytes: 52428800,
          created_at: new Date().toISOString(),
        }],
      };

      db.query
        .mockResolvedValueOnce(mockProgram)
        .mockResolvedValueOnce(mockContent)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'program-456',
          title: 'Video Lesson 1',
          description: 'Introduction to basics',
          content_type: 'video',
          file_url: 'https://example.com/video1.mp4',
          file_size_bytes: 52428800,
          section: 'Week 1',
          position: 1,
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Video Lesson 1');
      expect(res.body.content_type).toBe('video');
    });

    test('should reject invalid program_id', async () => {
      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'invalid-id',
          title: 'Video Lesson 1',
          content_type: 'video',
          file_url: 'https://example.com/video1.mp4',
        });

      expect(res.status).toBe(400);
    });

    test('should reject invalid content_type', async () => {
      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'program-456',
          title: 'Video Lesson 1',
          content_type: 'invalid-type',
          file_url: 'https://example.com/video1.mp4',
        });

      expect(res.status).toBe(400);
    });

    test('should reject invalid file_url', async () => {
      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'program-456',
          title: 'Video Lesson 1',
          content_type: 'video',
          file_url: 'not-a-url',
        });

      expect(res.status).toBe(400);
    });

    test('should reject if program not found', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'program-456',
          title: 'Video Lesson 1',
          content_type: 'video',
          file_url: 'https://example.com/video1.mp4',
        });

      expect(res.status).toBe(404);
      expect(res.body.error).toContain('Program not found');
    });

    test('should reject if user is not program owner', async () => {
      const mockProgram = { rows: [{ trainer_id: 'other-trainer' }] };
      db.query.mockResolvedValueOnce(mockProgram);

      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'program-456',
          title: 'Video Lesson 1',
          content_type: 'video',
          file_url: 'https://example.com/video1.mp4',
        });

      expect(res.status).toBe(403);
    });

    test('should reject title shorter than 3 characters', async () => {
      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'program-456',
          title: 'ab',
          content_type: 'video',
          file_url: 'https://example.com/video1.mp4',
        });

      expect(res.status).toBe(400);
    });

    test('should accept all valid content types', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const contentTypes = ['video', 'pdf', 'document', 'image', 'other'];

      for (const contentType of contentTypes) {
        db.query.mockClear();
        db.query
          .mockResolvedValueOnce(mockProgram)
          .mockResolvedValueOnce({
            rows: [{
              id: 'content-123',
              content_type: contentType,
            }],
          })
          .mockResolvedValueOnce({ rows: [{}] });

        const res = await request(app)
          .post('/api/content')
          .send({
            program_id: 'program-456',
            title: `Lesson - ${contentType}`,
            content_type: contentType,
            file_url: 'https://example.com/file.mp4',
          });

        expect(res.status).toBe(201);
        expect(res.body.content_type).toBe(contentType);
      }
    });
  });

  describe('GET /api/content - List Content', () => {
    test('should list all content', async () => {
      const mockContent = {
        rows: [
          {
            id: 'content-1',
            title: 'Video 1',
            content_type: 'video',
            section: 'Week 1',
            position: 1,
          },
          {
            id: 'content-2',
            title: 'PDF 1',
            content_type: 'pdf',
            section: 'Week 1',
            position: 2,
          },
        ],
      };

      db.query.mockResolvedValueOnce(mockContent);

      const res = await request(app).get('/api/content');

      expect(res.status).toBe(200);
      expect(res.body.content.length).toBe(2);
      expect(res.body.content[0].content_type).toBe('video');
    });

    test('should filter by program_id', async () => {
      const mockContent = {
        rows: [
          {
            id: 'content-1',
            title: 'Video 1',
            program_id: 'program-456',
          },
        ],
      };

      db.query.mockResolvedValueOnce(mockContent);

      const res = await request(app)
        .get('/api/content')
        .query({ program_id: 'program-456' });

      expect(res.status).toBe(200);
      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('program_id'),
        expect.any(Array)
      );
    });

    test('should filter by content_type', async () => {
      const mockContent = {
        rows: [
          { id: 'content-1', content_type: 'video' },
        ],
      };

      db.query.mockResolvedValueOnce(mockContent);

      const res = await request(app)
        .get('/api/content')
        .query({ content_type: 'video' });

      expect(res.status).toBe(200);
      expect(res.body.content[0].content_type).toBe('video');
    });

    test('should filter by section', async () => {
      const mockContent = {
        rows: [
          { id: 'content-1', section: 'Week 1' },
        ],
      };

      db.query.mockResolvedValueOnce(mockContent);

      const res = await request(app)
        .get('/api/content')
        .query({ section: 'Week 1' });

      expect(res.status).toBe(200);
    });

    test('should support pagination', async () => {
      const mockContent = { rows: Array(20).fill({ id: 'content-1' }) };
      db.query.mockResolvedValueOnce(mockContent);

      const res = await request(app)
        .get('/api/content')
        .query({ limit: 20, offset: 0 });

      expect(res.status).toBe(200);
      expect(res.body.content.length).toBe(20);
    });

    test('should enforce maximum limit of 50', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .get('/api/content')
        .query({ limit: 100 });

      expect(res.status).toBe(400);
    });

    test('should reject negative offset', async () => {
      const res = await request(app)
        .get('/api/content')
        .query({ offset: -1 });

      expect(res.status).toBe(400);
    });

    test('should order by section then position', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      await request(app).get('/api/content');

      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('ORDER BY section'),
        expect.any(Array)
      );
    });
  });

  describe('GET /api/content/:id - Get Content Details', () => {
    test('should retrieve content by ID', async () => {
      const mockContent = {
        rows: [{
          id: 'content-123',
          title: 'Video Lesson 1',
          program_name: 'Fitness 101',
          trainer_id: 'trainer-123',
        }],
      };

      db.query.mockResolvedValueOnce(mockContent);

      const res = await request(app).get('/api/content/content-123');

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Video Lesson 1');
      expect(res.body.program_name).toBe('Fitness 101');
    });

    test('should reject invalid content ID format', async () => {
      const res = await request(app).get('/api/content/invalid-id');

      expect(res.status).toBe(400);
    });

    test('should return 404 for non-existent content', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).get('/api/content/content-999');

      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/content/:id - Update Content', () => {
    test('should update content title', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };
      const mockUpdated = {
        rows: [{
          title: 'Updated Title',
        }],
      };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce(mockUpdated)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app)
        .put('/api/content/content-123')
        .send({ title: 'Updated Title' });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated Title');
    });

    test('should update multiple fields', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };
      const mockUpdated = {
        rows: [{
          title: 'New Title',
          description: 'New description',
          is_published: true,
        }],
      };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce(mockUpdated)
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app)
        .put('/api/content/content-123')
        .send({
          title: 'New Title',
          description: 'New description',
          is_published: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('New Title');
    });

    test('should reject if not program owner', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ trainer_id: 'other-trainer' }] });

      const res = await request(app)
        .put('/api/content/content-123')
        .send({ title: 'New Title' });

      expect(res.status).toBe(403);
    });

    test('should return 404 if content not found', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .put('/api/content/content-999')
        .send({ title: 'New Title' });

      expect(res.status).toBe(404);
    });

    test('should reject if no fields to update', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };

      db.query.mockResolvedValueOnce(mockExisting);

      const res = await request(app)
        .put('/api/content/content-123')
        .send({});

      expect(res.status).toBe(400);
    });

    test('should validate new values', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };

      db.query.mockResolvedValueOnce(mockExisting);

      const res = await request(app)
        .put('/api/content/content-123')
        .send({
          title: 'ab', // Too short
        });

      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/content/:id - Delete Content', () => {
    test('should delete content successfully', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce({ rows: [{ id: 'content-123' }] })
        .mockResolvedValueOnce({ rows: [{}] })
        .mockResolvedValueOnce({ rows: [{}] });

      const res = await request(app).delete('/api/content/content-123');

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('deleted');
    });

    test('should reject if not program owner', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ trainer_id: 'other-trainer' }] });

      const res = await request(app).delete('/api/content/content-123');

      expect(res.status).toBe(403);
    });

    test('should cascade delete unlock_rules and content_access', async () => {
      const mockExisting = {
        rows: [{ trainer_id: 'trainer-123' }],
      };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce({ rows: [{ id: 'content-123' }] })
        .mockResolvedValueOnce({ rows: [{}] }) // Delete unlock_rules
        .mockResolvedValueOnce({ rows: [{}] }); // Delete content_access

      await request(app).delete('/api/content/content-123');

      // Verify cascade deletes were called
      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM unlock_rules'),
        expect.any(Array)
      );
      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM content_access'),
        expect.any(Array)
      );
    });

    test('should return 404 if content not found', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).delete('/api/content/content-999');

      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/content/:id/check-access - Check Client Access', () => {
    test('should return access status for client', async () => {
      const mockAccess = {
        rows: [{
          is_unlocked: true,
          unlocked_at: new Date().toISOString(),
          completion_percentage: 75,
          is_completed: false,
        }],
      };

      db.query.mockResolvedValueOnce(mockAccess);

      const res = await request(app).get('/api/content/content-123/check-access');

      expect(res.status).toBe(200);
      expect(res.body.is_unlocked).toBe(true);
      expect(res.body.completion_percentage).toBe(75);
    });

    test('should return false if no access record exists', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).get('/api/content/content-123/check-access');

      expect(res.status).toBe(200);
      expect(res.body.is_unlocked).toBe(false);
    });

    test('should include completion details', async () => {
      const mockAccess = {
        rows: [{
          is_unlocked: true,
          is_completed: true,
          completion_percentage: 100,
          completed_at: new Date().toISOString(),
        }],
      };

      db.query.mockResolvedValueOnce(mockAccess);

      const res = await request(app).get('/api/content/content-123/check-access');

      expect(res.status).toBe(200);
      expect(res.body.is_completed).toBe(true);
    });
  });

  describe('POST /api/content/:id/access - Record Access', () => {
    test('should record content access with completion', async () => {
      const mockAccess = {
        rows: [{
          id: 'access-123',
          content_id: 'content-123',
          client_id: 'trainer-123',
          is_unlocked: true,
          completion_percentage: 100,
          is_completed: true,
        }],
      };

      db.query.mockResolvedValueOnce(mockAccess);

      const res = await request(app)
        .post('/api/content/content-123/access')
        .send({ completion_percentage: 100 });

      expect(res.status).toBe(200);
      expect(res.body.completion_percentage).toBe(100);
    });

    test('should accept partial completion', async () => {
      const mockAccess = {
        rows: [{
          completion_percentage: 50,
          is_completed: false,
        }],
      };

      db.query.mockResolvedValueOnce(mockAccess);

      const res = await request(app)
        .post('/api/content/content-123/access')
        .send({ completion_percentage: 50 });

      expect(res.status).toBe(200);
      expect(res.body.completion_percentage).toBe(50);
    });

    test('should reject completion > 100%', async () => {
      const res = await request(app)
        .post('/api/content/content-123/access')
        .send({ completion_percentage: 101 });

      expect(res.status).toBe(400);
    });

    test('should reject completion < 0%', async () => {
      const res = await request(app)
        .post('/api/content/content-123/access')
        .send({ completion_percentage: -1 });

      expect(res.status).toBe(400);
    });

    test('should update existing access record', async () => {
      const mockAccess = {
        rows: [{
          last_accessed_at: new Date().toISOString(),
          completion_percentage: 75,
        }],
      };

      db.query.mockResolvedValueOnce(mockAccess);

      const res = await request(app)
        .post('/api/content/content-123/access')
        .send({ completion_percentage: 75 });

      expect(res.status).toBe(200);
    });

    test('should auto-complete at 100%', async () => {
      const mockAccess = {
        rows: [{
          is_completed: true,
          completed_at: expect.any(String),
        }],
      };

      db.query.mockResolvedValueOnce(mockAccess);

      const res = await request(app)
        .post('/api/content/content-123/access')
        .send({ completion_percentage: 100 });

      expect(res.status).toBe(200);
      expect(res.body.is_completed).toBe(true);
    });
  });

  describe('Authorization Tests', () => {
    test('should not allow trainers to modify other trainer content', async () => {
      const otherTrainerApp = express();
      otherTrainerApp.use(express.json());

      otherTrainerApp.use((req, res, next) => {
        req.user = {
          id: 'other-trainer',
          role: 'trainer',
        };
        next();
      });

      otherTrainerApp.use('/api/content', contentRoutes);

      db.query.mockResolvedValueOnce({ rows: [{ trainer_id: 'trainer-123' }] });

      const res = await request(otherTrainerApp)
        .delete('/api/content/content-123');

      expect(res.status).toBe(403);
    });

    test('should allow admin to modify any content', async () => {
      const adminApp = express();
      adminApp.use(express.json());

      adminApp.use((req, res, next) => {
        req.user = {
          id: 'admin-user',
          role: 'admin',
        };
        next();
      });

      adminApp.use('/api/content', contentRoutes);

      const mockExisting = { rows: [{ trainer_id: 'trainer-123' }] };
      const mockUpdated = { rows: [{ title: 'Updated' }] };
      const mockAudit = { rows: [{}] };

      db.query
        .mockResolvedValueOnce(mockExisting)
        .mockResolvedValueOnce(mockUpdated)
        .mockResolvedValueOnce(mockAudit);

      const res = await request(adminApp)
        .put('/api/content/content-123')
        .send({ title: 'Updated' });

      expect(res.status).toBe(200);
    });
  });

  describe('Validation and Constraints', () => {
    test('should validate file_url is valid URL', async () => {
      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'program-456',
          title: 'Video Lesson',
          content_type: 'video',
          file_url: 'invalid-url-format',
        });

      expect(res.status).toBe(400);
    });

    test('should accept valid file_url formats', async () => {
      const mockProgram = { rows: [{ trainer_id: 'trainer-123' }] };
      const urls = [
        'https://example.com/video.mp4',
        'https://s3.amazonaws.com/bucket/file.pdf',
        'https://cloudinary.com/path/to/image.jpg',
      ];

      for (const url of urls) {
        db.query.mockClear();
        db.query
          .mockResolvedValueOnce(mockProgram)
          .mockResolvedValueOnce({ rows: [{ id: 'content-123' }] })
          .mockResolvedValueOnce({ rows: [{}] });

        const res = await request(app)
          .post('/api/content')
          .send({
            program_id: 'program-456',
            title: 'Content',
            content_type: 'video',
            file_url: url,
          });

        expect(res.status).toBe(201);
      }
    });

    test('should validate file_size_bytes is positive integer', async () => {
      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'program-456',
          title: 'Video',
          content_type: 'video',
          file_url: 'https://example.com/video.mp4',
          file_size_bytes: -100,
        });

      expect(res.status).toBe(400);
    });

    test('should validate duration_seconds is non-negative', async () => {
      const res = await request(app)
        .post('/api/content')
        .send({
          program_id: 'program-456',
          title: 'Video',
          content_type: 'video',
          file_url: 'https://example.com/video.mp4',
          duration_seconds: -30,
        });

      expect(res.status).toBe(400);
    });
  });
});
