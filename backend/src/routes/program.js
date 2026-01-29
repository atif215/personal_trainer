const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const db = require('../db/db');

const router = express.Router();

// Validation helper
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

/**
 * GET /api/programs - List all program templates
 * Query params: trainer_id, program_type, difficulty_level, is_template
 */
router.get(
  '/',
  [
    query('trainer_id').optional().isUUID(),
    query('program_type').optional().isIn(['strength', 'cardio', 'rehab', 'hybrid']),
    query('difficulty_level').optional().isIn(['beginner', 'intermediate', 'advanced']),
    query('is_template').optional().isBoolean()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { trainer_id, program_type, difficulty_level, is_template } = req.query;
      
      let query = `
        SELECT p.*, 
               u.first_name as trainer_first_name,
               u.last_name as trainer_last_name,
               COUNT(e.id) as exercise_count,
               COUNT(pe.id) as enrollment_count
        FROM programs p
        JOIN users u ON p.trainer_id = u.id
        LEFT JOIN exercises e ON p.id = e.program_id
        LEFT JOIN program_enrollment pe ON p.id = pe.program_id
        WHERE 1=1
      `;
      
      const params = [];
      let paramCount = 1;
      
      if (trainer_id) {
        query += ` AND p.trainer_id = $${paramCount}`;
        params.push(trainer_id);
        paramCount++;
      }
      
      if (program_type) {
        query += ` AND p.program_type = $${paramCount}`;
        params.push(program_type);
        paramCount++;
      }
      
      if (difficulty_level) {
        query += ` AND p.difficulty_level = $${paramCount}`;
        params.push(difficulty_level);
        paramCount++;
      }
      
      if (is_template !== undefined) {
        query += ` AND p.is_template = $${paramCount}`;
        params.push(is_template === 'true');
        paramCount++;
      }
      
      query += ` GROUP BY p.id, u.id ORDER BY p.created_at DESC`;
      
      const result = await db.query(query, params);
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/programs/:id - Get program details with exercises
 */
router.get(
  '/:id',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const programResult = await db.query(
        `SELECT p.*, 
                u.first_name as trainer_first_name,
                u.last_name as trainer_last_name
         FROM programs p
         JOIN users u ON p.trainer_id = u.id
         WHERE p.id = $1`,
        [id]
      );
      
      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }
      
      const program = programResult.rows[0];
      
      // Get exercises for program
      const exercisesResult = await db.query(
        `SELECT * FROM exercises
         WHERE program_id = $1
         ORDER BY position ASC`,
        [id]
      );
      
      program.exercises = exercisesResult.rows;
      
      res.json(program);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/programs - Create new program template
 */
router.post(
  '/',
  [
    body('name').notEmpty().trim().isLength({ min: 3, max: 255 }),
    body('description').optional().trim(),
    body('program_type').isIn(['strength', 'cardio', 'rehab', 'hybrid']),
    body('difficulty_level').isIn(['beginner', 'intermediate', 'advanced']),
    body('duration_weeks').isInt({ min: 1, max: 52 }),
    body('target_goals').optional().isArray(),
    body('prerequisites').optional().trim()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { name, description, program_type, difficulty_level, duration_weeks, target_goals, prerequisites } = req.body;
      const trainer_id = req.user.id;
      
      // Verify user is trainer
      const userResult = await db.query('SELECT role FROM users WHERE id = $1', [trainer_id]);
      if (userResult.rows.length === 0 || userResult.rows[0].role !== 'trainer') {
        return res.status(403).json({ error: 'Only trainers can create programs' });
      }
      
      const result = await db.query(
        `INSERT INTO programs (trainer_id, name, description, program_type, difficulty_level, duration_weeks, is_template, target_goals, prerequisites)
         VALUES ($1, $2, $3, $4, $5, $6, true, $7, $8)
         RETURNING *`,
        [trainer_id, name, description || null, program_type, difficulty_level, duration_weeks, target_goals || [], prerequisites || null]
      );
      
      res.status(201).json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PUT /api/programs/:id - Update program
 */
router.put(
  '/:id',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, description, difficulty_level, duration_weeks, target_goals, prerequisites } = req.body;
      
      const programResult = await db.query('SELECT * FROM programs WHERE id = $1', [id]);
      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }
      
      const program = programResult.rows[0];
      
      // Authorization check
      if (req.user.role !== 'admin' && program.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      const result = await db.query(
        `UPDATE programs 
         SET name = COALESCE($2, name),
             description = COALESCE($3, description),
             difficulty_level = COALESCE($4, difficulty_level),
             duration_weeks = COALESCE($5, duration_weeks),
             target_goals = COALESCE($6, target_goals),
             prerequisites = COALESCE($7, prerequisites),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [id, name, description, difficulty_level, duration_weeks, target_goals, prerequisites]
      );
      
      res.json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /api/programs/:id - Delete program (trainer only)
 */
router.delete(
  '/:id',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const programResult = await db.query('SELECT * FROM programs WHERE id = $1', [id]);
      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }
      
      const program = programResult.rows[0];
      
      // Authorization check
      if (req.user.role !== 'admin' && program.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      const result = await db.query(
        'DELETE FROM programs WHERE id = $1 RETURNING *',
        [id]
      );
      
      res.json({ message: 'Program deleted', program: result.rows[0] });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/programs/:id/exercises - Add exercise to program
 */
router.post(
  '/:id/exercises',
  [
    param('id').isUUID(),
    body('name').notEmpty().trim().isLength({ min: 3, max: 255 }),
    body('description').optional().trim(),
    body('muscle_groups').isArray(),
    body('difficulty_level').isIn(['beginner', 'intermediate', 'advanced']),
    body('sets').optional().isInt({ min: 1, max: 10 }),
    body('reps').optional().isInt({ min: 1, max: 100 }),
    body('weight_lb').optional().isDecimal(),
    body('duration_seconds').optional().isInt({ min: 1 }),
    body('rest_seconds').optional().isInt({ min: 0 }),
    body('position').isInt({ min: 1 })
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, description, muscle_groups, difficulty_level, sets, reps, weight_lb, duration_seconds, rest_seconds, position, instructions, video_url, image_url } = req.body;
      
      // Get program and verify ownership
      const programResult = await db.query('SELECT * FROM programs WHERE id = $1', [id]);
      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }
      
      const program = programResult.rows[0];
      
      // Authorization check
      if (req.user.role !== 'admin' && program.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      const result = await db.query(
        `INSERT INTO exercises (program_id, name, description, muscle_groups, difficulty_level, sets, reps, weight_lb, duration_seconds, rest_seconds, instructions, video_url, image_url, position)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING *`,
        [id, name, description || null, muscle_groups, difficulty_level, sets || null, reps || null, weight_lb || null, duration_seconds || null, rest_seconds || 60, instructions || null, video_url || null, image_url || null, position]
      );
      
      res.status(201).json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/programs/:id/exercises - Get all exercises for a program
 */
router.get(
  '/:id/exercises',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await db.query(
        `SELECT * FROM exercises
         WHERE program_id = $1
         ORDER BY position ASC`,
        [id]
      );
      
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PUT /api/programs/:programId/exercises/:exerciseId - Update exercise
 */
router.put(
  '/:programId/exercises/:exerciseId',
  [
    param('programId').isUUID(),
    param('exerciseId').isUUID()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { programId, exerciseId } = req.params;
      const { name, description, muscle_groups, difficulty_level, sets, reps, weight_lb, duration_seconds, rest_seconds, position, instructions, video_url, image_url } = req.body;
      
      // Verify program ownership
      const programResult = await db.query('SELECT * FROM programs WHERE id = $1', [programId]);
      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }
      
      const program = programResult.rows[0];
      
      if (req.user.role !== 'admin' && program.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      const result = await db.query(
        `UPDATE exercises 
         SET name = COALESCE($2, name),
             description = COALESCE($3, description),
             muscle_groups = COALESCE($4, muscle_groups),
             difficulty_level = COALESCE($5, difficulty_level),
             sets = COALESCE($6, sets),
             reps = COALESCE($7, reps),
             weight_lb = COALESCE($8, weight_lb),
             duration_seconds = COALESCE($9, duration_seconds),
             rest_seconds = COALESCE($10, rest_seconds),
             instructions = COALESCE($11, instructions),
             video_url = COALESCE($12, video_url),
             image_url = COALESCE($13, image_url),
             position = COALESCE($14, position),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND program_id = $15
         RETURNING *`,
        [exerciseId, name, description, muscle_groups, difficulty_level, sets, reps, weight_lb, duration_seconds, rest_seconds, instructions, video_url, image_url, position, programId]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Exercise not found' });
      }
      
      res.json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /api/programs/:programId/exercises/:exerciseId - Delete exercise
 */
router.delete(
  '/:programId/exercises/:exerciseId',
  [
    param('programId').isUUID(),
    param('exerciseId').isUUID()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { programId, exerciseId } = req.params;
      
      // Verify program ownership
      const programResult = await db.query('SELECT * FROM programs WHERE id = $1', [programId]);
      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }
      
      const program = programResult.rows[0];
      
      if (req.user.role !== 'admin' && program.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      const result = await db.query(
        'DELETE FROM exercises WHERE id = $1 AND program_id = $2 RETURNING *',
        [exerciseId, programId]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Exercise not found' });
      }
      
      res.json({ message: 'Exercise deleted', exercise: result.rows[0] });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/programs/:id/assign - Assign program to client
 */
router.post(
  '/:id/assign',
  [
    param('id').isUUID(),
    body('client_id').isUUID(),
    body('start_date').optional().isISO8601()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { client_id, start_date } = req.body;
      
      // Get program
      const programResult = await db.query('SELECT * FROM programs WHERE id = $1', [id]);
      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }
      
      const program = programResult.rows[0];
      
      // Authorization check (trainer or admin)
      if (req.user.role !== 'admin' && program.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      // Verify client exists and is client role
      const clientResult = await db.query('SELECT role FROM users WHERE id = $1', [client_id]);
      if (clientResult.rows.length === 0 || clientResult.rows[0].role !== 'client') {
        return res.status(400).json({ error: 'Invalid client' });
      }
      
      // Check if already enrolled
      const existingResult = await db.query(
        'SELECT * FROM program_enrollment WHERE program_id = $1 AND client_id = $2 AND is_completed = false',
        [id, client_id]
      );
      
      if (existingResult.rows.length > 0) {
        return res.status(400).json({ error: 'Client already enrolled in this program' });
      }
      
      // Calculate end date
      const enrollment_start = new Date(start_date || new Date());
      const enrollment_end = new Date(enrollment_start);
      enrollment_end.setDate(enrollment_end.getDate() + (program.duration_weeks * 7));
      
      const result = await db.query(
        `INSERT INTO program_enrollment (program_id, client_id, start_date, end_date)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [id, client_id, enrollment_start, enrollment_end]
      );
      
      res.status(201).json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/programs/:id/enrollments - Get all enrollments for a program
 */
router.get(
  '/:id/enrollments',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      // Verify program ownership
      const programResult = await db.query('SELECT * FROM programs WHERE id = $1', [id]);
      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }
      
      const program = programResult.rows[0];
      
      if (req.user.role !== 'admin' && program.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      const result = await db.query(
        `SELECT pe.*, u.first_name, u.last_name, u.email
         FROM program_enrollment pe
         JOIN users u ON pe.client_id = u.id
         WHERE pe.program_id = $1
         ORDER BY pe.start_date DESC`,
        [id]
      );
      
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/programs/client/:client_id - Get programs enrolled by client
 */
router.get(
  '/client/:client_id',
  [param('client_id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { client_id } = req.params;
      
      // Authorization check
      if (req.user.id !== client_id && req.user.role !== 'admin' && req.user.role !== 'trainer') {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      const result = await db.query(
        `SELECT pe.*, p.*, u.first_name as trainer_first_name, u.last_name as trainer_last_name
         FROM program_enrollment pe
         JOIN programs p ON pe.program_id = p.id
         JOIN users u ON p.trainer_id = u.id
         WHERE pe.client_id = $1
         ORDER BY pe.start_date DESC`,
        [client_id]
      );
      
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/programs/:id/complete - Mark program enrollment as complete
 */
router.post(
  '/:id/complete',
  [
    param('id').isUUID(),
    body('client_id').isUUID()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { client_id } = req.body;
      
      // Get enrollment
      const enrollmentResult = await db.query(
        'SELECT * FROM program_enrollment WHERE program_id = $1 AND client_id = $2',
        [id, client_id]
      );
      
      if (enrollmentResult.rows.length === 0) {
        return res.status(404).json({ error: 'Enrollment not found' });
      }
      
      const enrollment = enrollmentResult.rows[0];
      
      // Verify trainer/admin authorization
      const programResult = await db.query('SELECT * FROM programs WHERE id = $1', [id]);
      const program = programResult.rows[0];
      
      if (req.user.role !== 'admin' && program.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      const result = await db.query(
        `UPDATE program_enrollment 
         SET is_completed = true,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [enrollment.id]
      );
      
      res.json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
