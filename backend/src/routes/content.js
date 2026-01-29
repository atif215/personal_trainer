const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
const db = require('../db/db');
const router = express.Router();

// Helper to handle validation errors
const handleValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  return null;
};

/**
 * POST /api/content - Add content to a program
 * Trainer/Admin only
 */
router.post(
  '/',
  [
    body('program_id').isUUID().withMessage('Invalid program ID'),
    body('title')
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 3, max: 255 })
      .withMessage('Title must be 3-255 characters'),
    body('description').optional().isString().trim(),
    body('content_type')
      .isIn(['video', 'pdf', 'document', 'image', 'other'])
      .withMessage('Invalid content type'),
    body('file_url')
      .isString()
      .notEmpty()
      .isURL()
      .withMessage('File URL must be valid'),
    body('file_size_bytes').optional().isInt({ min: 0 }),
    body('duration_seconds').optional().isInt({ min: 0 }),
    body('section').optional().isString().trim(),
    body('position').optional().isInt({ min: 0 }),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const {
      program_id,
      title,
      description,
      content_type,
      file_url,
      file_size_bytes,
      duration_seconds,
      section,
      position = 0,
    } = req.body;

    try {
      // Verify program exists and user is owner or admin
      const programResult = await db.query(
        `SELECT trainer_id FROM programs WHERE id = $1`,
        [program_id]
      );

      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }

      const program = programResult.rows[0];

      // Authorization check
      if (program.trainer_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to add content to this program' });
      }

      // Create content
      const result = await db.query(
        `INSERT INTO content (program_id, title, description, content_type, file_url, file_size_bytes, duration_seconds, section, position)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, program_id, title, content_type, section, position, created_at`,
        [
          program_id,
          title,
          description || null,
          content_type,
          file_url,
          file_size_bytes || null,
          duration_seconds || null,
          section || null,
          position,
        ]
      );

      const content = result.rows[0];

      // Log audit
      await db.query(
        `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.id,
          'CONTENT_CREATED',
          'content',
          content.id,
          JSON.stringify({ program_id, title, content_type }),
        ]
      );

      res.status(201).json(content);
    } catch (error) {
      console.error('Error creating content:', error);
      res.status(500).json({ error: 'Failed to create content' });
    }
  }
);

/**
 * GET /api/content - List content with filters
 */
router.get(
  '/',
  [
    query('program_id').optional().isUUID(),
    query('content_type').optional().isIn(['video', 'pdf', 'document', 'image', 'other']),
    query('section').optional().isString(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { program_id, content_type, section, limit = 50, offset = 0 } = req.query;

    try {
      let queryStr = `
        SELECT c.id, c.program_id, c.title, c.description, c.content_type,
               c.file_url, c.file_size_bytes, c.duration_seconds, c.section, c.position,
               c.is_published, c.created_at,
               p.name as program_name
        FROM content c
        JOIN programs p ON c.program_id = p.id
        WHERE 1=1
      `;

      const params = [];
      let paramIndex = 1;

      if (program_id) {
        queryStr += ` AND c.program_id = $${paramIndex}`;
        params.push(program_id);
        paramIndex++;
      }

      if (content_type) {
        queryStr += ` AND c.content_type = $${paramIndex}`;
        params.push(content_type);
        paramIndex++;
      }

      if (section) {
        queryStr += ` AND c.section = $${paramIndex}`;
        params.push(section);
        paramIndex++;
      }

      queryStr += ` ORDER BY c.section, c.position ASC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await db.query(queryStr, params);

      // Get count
      let countQuery = 'SELECT COUNT(*) as total FROM content WHERE 1=1';
      const countParams = [];
      if (program_id) {
        countQuery += ` AND program_id = $${countParams.length + 1}`;
        countParams.push(program_id);
      }
      if (content_type) {
        countQuery += ` AND content_type = $${countParams.length + 1}`;
        countParams.push(content_type);
      }
      if (section) {
        countQuery += ` AND section = $${countParams.length + 1}`;
        countParams.push(section);
      }

      const countResult = await db.query(countQuery, countParams);
      const total = countResult.rows[0].total;

      res.json({
        content: result.rows,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total,
        },
      });
    } catch (error) {
      console.error('Error fetching content:', error);
      res.status(500).json({ error: 'Failed to fetch content' });
    }
  }
);

/**
 * GET /api/content/:id - Get content details
 */
router.get(
  '/:id',
  [param('id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      const result = await db.query(
        `SELECT c.*, p.name as program_name, p.trainer_id
         FROM content c
         JOIN programs p ON c.program_id = p.id
         WHERE c.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Content not found' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error fetching content:', error);
      res.status(500).json({ error: 'Failed to fetch content' });
    }
  }
);

/**
 * PUT /api/content/:id - Update content
 */
router.put(
  '/:id',
  [
    param('id').isUUID(),
    body('title').optional().isString().trim().isLength({ min: 3, max: 255 }),
    body('description').optional().isString().trim(),
    body('file_url').optional().isURL(),
    body('file_size_bytes').optional().isInt({ min: 0 }),
    body('duration_seconds').optional().isInt({ min: 0 }),
    body('section').optional().isString().trim(),
    body('position').optional().isInt({ min: 0 }),
    body('is_published').optional().isBoolean(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      // Get existing content
      const contentResult = await db.query(
        `SELECT c.*, p.trainer_id
         FROM content c
         JOIN programs p ON c.program_id = p.id
         WHERE c.id = $1`,
        [id]
      );

      if (contentResult.rows.length === 0) {
        return res.status(404).json({ error: 'Content not found' });
      }

      const content = contentResult.rows[0];

      // Authorization check
      if (content.trainer_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Build update query
      const updates = [];
      const values = [id];
      let paramIndex = 2;

      if (req.body.title) {
        updates.push(`title = $${paramIndex}`);
        values.push(req.body.title);
        paramIndex++;
      }
      if (req.body.description) {
        updates.push(`description = $${paramIndex}`);
        values.push(req.body.description);
        paramIndex++;
      }
      if (req.body.file_url) {
        updates.push(`file_url = $${paramIndex}`);
        values.push(req.body.file_url);
        paramIndex++;
      }
      if (req.body.file_size_bytes) {
        updates.push(`file_size_bytes = $${paramIndex}`);
        values.push(req.body.file_size_bytes);
        paramIndex++;
      }
      if (req.body.duration_seconds) {
        updates.push(`duration_seconds = $${paramIndex}`);
        values.push(req.body.duration_seconds);
        paramIndex++;
      }
      if (req.body.section) {
        updates.push(`section = $${paramIndex}`);
        values.push(req.body.section);
        paramIndex++;
      }
      if (typeof req.body.position === 'number') {
        updates.push(`position = $${paramIndex}`);
        values.push(req.body.position);
        paramIndex++;
      }
      if (typeof req.body.is_published === 'boolean') {
        updates.push(`is_published = $${paramIndex}`);
        values.push(req.body.is_published);
        paramIndex++;
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);

      const updateResult = await db.query(
        `UPDATE content SET ${updates.join(', ')} WHERE id = $1 RETURNING id, title, section, position, is_published`,
        values
      );

      res.json(updateResult.rows[0]);
    } catch (error) {
      console.error('Error updating content:', error);
      res.status(500).json({ error: 'Failed to update content' });
    }
  }
);

/**
 * DELETE /api/content/:id - Delete content
 */
router.delete(
  '/:id',
  [param('id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      // Get content
      const contentResult = await db.query(
        `SELECT c.*, p.trainer_id
         FROM content c
         JOIN programs p ON c.program_id = p.id
         WHERE c.id = $1`,
        [id]
      );

      if (contentResult.rows.length === 0) {
        return res.status(404).json({ error: 'Content not found' });
      }

      const content = contentResult.rows[0];

      // Authorization check
      if (content.trainer_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Delete unlock rules associated with this content
      await db.query(`DELETE FROM unlock_rules WHERE content_id = $1`, [id]);

      // Delete content access records
      await db.query(`DELETE FROM content_access WHERE content_id = $1`, [id]);

      // Delete content
      await db.query(`DELETE FROM content WHERE id = $1`, [id]);

      res.json({ message: 'Content deleted successfully' });
    } catch (error) {
      console.error('Error deleting content:', error);
      res.status(500).json({ error: 'Failed to delete content' });
    }
  }
);

/**
 * GET /api/content/:id/check-access - Check if client can access content
 */
router.get(
  '/:id/check-access',
  [param('id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const client_id = req.user.id;

    try {
      const result = await db.query(
        `SELECT ca.is_unlocked, ca.unlocked_at, ca.completion_percentage, ca.is_completed
         FROM content_access ca
         WHERE ca.content_id = $1 AND ca.client_id = $2`,
        [id, client_id]
      );

      if (result.rows.length === 0) {
        return res.json({
          is_unlocked: false,
          unlocked_at: null,
          completion_percentage: 0,
          is_completed: false,
        });
      }

      const access = result.rows[0];
      res.json(access);
    } catch (error) {
      console.error('Error checking content access:', error);
      res.status(500).json({ error: 'Failed to check access' });
    }
  }
);

/**
 * POST /api/content/:id/access - Record content access
 */
router.post(
  '/:id/access',
  [
    param('id').isUUID(),
    body('completion_percentage').optional().isInt({ min: 0, max: 100 }),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const { completion_percentage = 0 } = req.body;
    const client_id = req.user.id;

    try {
      // Get or create content access record
      const accessResult = await db.query(
        `SELECT id FROM content_access WHERE content_id = $1 AND client_id = $2`,
        [id, client_id]
      );

      let access;

      if (accessResult.rows.length === 0) {
        // Create new access record
        const createResult = await db.query(
          `INSERT INTO content_access (content_id, client_id, first_accessed_at, last_accessed_at, completion_percentage)
           VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $3)
           RETURNING id, first_accessed_at, last_accessed_at, completion_percentage`,
          [id, client_id, completion_percentage]
        );
        access = createResult.rows[0];
      } else {
        // Update existing access record
        const updateResult = await db.query(
          `UPDATE content_access
           SET last_accessed_at = CURRENT_TIMESTAMP,
               completion_percentage = GREATEST(completion_percentage, $3),
               is_completed = CASE WHEN $3 >= 100 THEN true ELSE is_completed END,
               completed_at = CASE WHEN $3 >= 100 THEN CURRENT_TIMESTAMP ELSE completed_at END
           WHERE content_id = $1 AND client_id = $2
           RETURNING id, last_accessed_at, completion_percentage, is_completed`,
          [id, client_id, completion_percentage]
        );
        access = updateResult.rows[0];
      }

      res.json({
        message: 'Content access recorded',
        access,
      });
    } catch (error) {
      console.error('Error recording content access:', error);
      res.status(500).json({ error: 'Failed to record access' });
    }
  }
);

module.exports = router;
