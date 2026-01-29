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
 * POST /api/unlock-rules - Create unlock rule for content
 * Trainer/Admin only
 */
router.post(
  '/',
  [
    body('program_id').isUUID().withMessage('Invalid program ID'),
    body('content_id').isUUID().withMessage('Invalid content ID'),
    body('rule_type')
      .isIn(['time_based', 'completion_based', 'sequential', 'immediate'])
      .withMessage('Invalid rule type'),
    body('unlock_trigger').optional().isObject(),
    body('unlock_date').optional().isISO8601(),
    body('requires_previous_content').optional().isUUID(),
    body('completion_percentage_required').optional().isInt({ min: 0, max: 100 }),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const {
      program_id,
      content_id,
      rule_type,
      unlock_trigger,
      unlock_date,
      requires_previous_content,
      completion_percentage_required = 0,
    } = req.body;

    try {
      // Verify program exists and user is owner
      const programResult = await db.query(
        `SELECT trainer_id FROM programs WHERE id = $1`,
        [program_id]
      );

      if (programResult.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }

      const program = programResult.rows[0];

      if (program.trainer_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Verify content exists and belongs to program
      const contentResult = await db.query(
        `SELECT id FROM content WHERE id = $1 AND program_id = $2`,
        [content_id, program_id]
      );

      if (contentResult.rows.length === 0) {
        return res.status(404).json({ error: 'Content not found in this program' });
      }

      // Check for existing rule
      const existingRule = await db.query(
        `SELECT id FROM unlock_rules WHERE content_id = $1`,
        [content_id]
      );

      if (existingRule.rows.length > 0) {
        return res.status(400).json({
          error: 'Unlock rule already exists for this content',
          rule_id: existingRule.rows[0].id,
        });
      }

      // Create unlock rule
      const result = await db.query(
        `INSERT INTO unlock_rules (program_id, content_id, rule_type, unlock_trigger, unlock_date, requires_previous_content, completion_percentage_required)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, program_id, content_id, rule_type, unlock_date, requires_previous_content, completion_percentage_required, created_at`,
        [
          program_id,
          content_id,
          rule_type,
          unlock_trigger ? JSON.stringify(unlock_trigger) : null,
          unlock_date || null,
          requires_previous_content || null,
          completion_percentage_required,
        ]
      );

      const rule = result.rows[0];

      // Log audit
      await db.query(
        `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.id,
          'UNLOCK_RULE_CREATED',
          'unlock_rule',
          rule.id,
          JSON.stringify({ content_id, rule_type }),
        ]
      );

      // If immediate rule, unlock for all enrolled clients
      if (rule_type === 'immediate') {
        const clientsResult = await db.query(
          `SELECT DISTINCT pe.client_id
           FROM program_enrollment pe
           WHERE pe.program_id = $1 AND pe.is_completed = false`,
          [program_id]
        );

        for (const client of clientsResult.rows) {
          await db.query(
            `INSERT INTO content_access (content_id, client_id, is_unlocked, unlocked_at)
             VALUES ($1, $2, true, CURRENT_TIMESTAMP)
             ON CONFLICT (content_id, client_id) DO UPDATE
             SET is_unlocked = true, unlocked_at = CURRENT_TIMESTAMP`,
            [content_id, client.client_id]
          );
        }
      }

      res.status(201).json(rule);
    } catch (error) {
      console.error('Error creating unlock rule:', error);
      res.status(500).json({ error: 'Failed to create unlock rule' });
    }
  }
);

/**
 * GET /api/unlock-rules - List unlock rules
 */
router.get(
  '/',
  [
    query('program_id').optional().isUUID(),
    query('rule_type').optional().isIn(['time_based', 'completion_based', 'sequential', 'immediate']),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { program_id, rule_type, limit = 50, offset = 0 } = req.query;

    try {
      let queryStr = `
        SELECT ur.id, ur.program_id, ur.content_id, ur.rule_type,
               ur.unlock_date, ur.requires_previous_content, ur.completion_percentage_required,
               ur.created_at,
               c.title as content_title, c.section as content_section,
               p.name as program_name
        FROM unlock_rules ur
        JOIN content c ON ur.content_id = c.id
        JOIN programs p ON ur.program_id = p.id
        WHERE 1=1
      `;

      const params = [];
      let paramIndex = 1;

      if (program_id) {
        queryStr += ` AND ur.program_id = $${paramIndex}`;
        params.push(program_id);
        paramIndex++;
      }

      if (rule_type) {
        queryStr += ` AND ur.rule_type = $${paramIndex}`;
        params.push(rule_type);
        paramIndex++;
      }

      queryStr += ` ORDER BY ur.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await db.query(queryStr, params);

      // Get count
      let countQuery = 'SELECT COUNT(*) as total FROM unlock_rules WHERE 1=1';
      const countParams = [];
      if (program_id) {
        countQuery += ` AND program_id = $${countParams.length + 1}`;
        countParams.push(program_id);
      }
      if (rule_type) {
        countQuery += ` AND rule_type = $${countParams.length + 1}`;
        countParams.push(rule_type);
      }

      const countResult = await db.query(countQuery, countParams);
      const total = countResult.rows[0].total;

      res.json({
        rules: result.rows,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total,
        },
      });
    } catch (error) {
      console.error('Error fetching unlock rules:', error);
      res.status(500).json({ error: 'Failed to fetch unlock rules' });
    }
  }
);

/**
 * GET /api/unlock-rules/:id - Get unlock rule details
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
        `SELECT ur.*, c.title as content_title, p.name as program_name, p.trainer_id
         FROM unlock_rules ur
         JOIN content c ON ur.content_id = c.id
         JOIN programs p ON ur.program_id = p.id
         WHERE ur.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Unlock rule not found' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error fetching unlock rule:', error);
      res.status(500).json({ error: 'Failed to fetch unlock rule' });
    }
  }
);

/**
 * PUT /api/unlock-rules/:id - Update unlock rule
 */
router.put(
  '/:id',
  [
    param('id').isUUID(),
    body('rule_type').optional().isIn(['time_based', 'completion_based', 'sequential', 'immediate']),
    body('unlock_date').optional().isISO8601(),
    body('completion_percentage_required').optional().isInt({ min: 0, max: 100 }),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      // Get existing rule
      const ruleResult = await db.query(
        `SELECT ur.*, p.trainer_id
         FROM unlock_rules ur
         JOIN programs p ON ur.program_id = p.id
         WHERE ur.id = $1`,
        [id]
      );

      if (ruleResult.rows.length === 0) {
        return res.status(404).json({ error: 'Unlock rule not found' });
      }

      const rule = ruleResult.rows[0];

      if (rule.trainer_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Build update query
      const updates = [];
      const values = [id];
      let paramIndex = 2;

      if (req.body.rule_type) {
        updates.push(`rule_type = $${paramIndex}`);
        values.push(req.body.rule_type);
        paramIndex++;
      }

      if (req.body.unlock_date) {
        updates.push(`unlock_date = $${paramIndex}`);
        values.push(req.body.unlock_date);
        paramIndex++;
      }

      if (typeof req.body.completion_percentage_required === 'number') {
        updates.push(`completion_percentage_required = $${paramIndex}`);
        values.push(req.body.completion_percentage_required);
        paramIndex++;
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);

      const updateResult = await db.query(
        `UPDATE unlock_rules SET ${updates.join(', ')} WHERE id = $1 RETURNING id, rule_type, unlock_date, completion_percentage_required`,
        values
      );

      res.json(updateResult.rows[0]);
    } catch (error) {
      console.error('Error updating unlock rule:', error);
      res.status(500).json({ error: 'Failed to update unlock rule' });
    }
  }
);

/**
 * DELETE /api/unlock-rules/:id - Delete unlock rule
 */
router.delete(
  '/:id',
  [param('id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      const ruleResult = await db.query(
        `SELECT ur.*, p.trainer_id
         FROM unlock_rules ur
         JOIN programs p ON ur.program_id = p.id
         WHERE ur.id = $1`,
        [id]
      );

      if (ruleResult.rows.length === 0) {
        return res.status(404).json({ error: 'Unlock rule not found' });
      }

      const rule = ruleResult.rows[0];

      if (rule.trainer_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Delete rule
      await db.query(`DELETE FROM unlock_rules WHERE id = $1`, [id]);

      res.json({ message: 'Unlock rule deleted successfully' });
    } catch (error) {
      console.error('Error deleting unlock rule:', error);
      res.status(500).json({ error: 'Failed to delete unlock rule' });
    }
  }
);

/**
 * POST /api/unlock-rules/:id/trigger - Manually trigger unlock
 * Admin only
 */
router.post(
  '/:id/trigger',
  [
    param('id').isUUID(),
    body('client_id').optional().isUUID(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const { client_id } = req.body;

    try {
      // Only admins can trigger
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Only admins can trigger unlocks' });
      }

      // Get rule
      const ruleResult = await db.query(
        `SELECT * FROM unlock_rules WHERE id = $1`,
        [id]
      );

      if (ruleResult.rows.length === 0) {
        return res.status(404).json({ error: 'Unlock rule not found' });
      }

      const rule = ruleResult.rows[0];

      // Determine which clients to unlock for
      let clients = [];

      if (client_id) {
        clients = [{ client_id }];
      } else {
        // Unlock for all enrolled clients
        const enrollmentResult = await db.query(
          `SELECT DISTINCT client_id FROM program_enrollment WHERE program_id = $1 AND is_completed = false`,
          [rule.program_id]
        );
        clients = enrollmentResult.rows;
      }

      // Unlock for each client
      let unlockedCount = 0;

      for (const client of clients) {
        const result = await db.query(
          `INSERT INTO content_access (content_id, client_id, is_unlocked, unlocked_at)
           VALUES ($1, $2, true, CURRENT_TIMESTAMP)
           ON CONFLICT (content_id, client_id) DO UPDATE
           SET is_unlocked = true, unlocked_at = CURRENT_TIMESTAMP
           RETURNING id`,
          [rule.content_id, client.client_id]
        );

        if (result.rows.length > 0) {
          unlockedCount++;
        }
      }

      res.json({
        message: `Content unlocked for ${unlockedCount} client(s)`,
        unlocked_count: unlockedCount,
      });
    } catch (error) {
      console.error('Error triggering unlock:', error);
      res.status(500).json({ error: 'Failed to trigger unlock' });
    }
  }
);

/**
 * POST /api/unlock-rules/check - Check if content should be unlocked
 * Checks all conditions and auto-unlocks if applicable
 */
router.post(
  '/check/pending',
  async (req, res) => {
    try {
      // Find all pending time-based and completion-based unlocks
      const rulesResult = await db.query(
        `SELECT ur.* FROM unlock_rules ur
         WHERE ur.rule_type IN ('time_based', 'completion_based')
         AND ur.unlock_date <= CURRENT_TIMESTAMP`
      );

      let processedCount = 0;

      for (const rule of rulesResult.rows) {
        if (rule.rule_type === 'time_based' && rule.unlock_date <= new Date()) {
          // Unlock for all clients in the program
          const enrollmentResult = await db.query(
            `SELECT DISTINCT client_id FROM program_enrollment 
             WHERE program_id = $1 AND is_completed = false`,
            [rule.program_id]
          );

          for (const enrollment of enrollmentResult.rows) {
            await db.query(
              `INSERT INTO content_access (content_id, client_id, is_unlocked, unlocked_at)
               VALUES ($1, $2, true, CURRENT_TIMESTAMP)
               ON CONFLICT (content_id, client_id) DO UPDATE
               SET is_unlocked = true, unlocked_at = CURRENT_TIMESTAMP`,
              [rule.content_id, enrollment.client_id]
            );
            processedCount++;
          }
        }
      }

      res.json({
        message: `Processed ${processedCount} content unlocks`,
        processed_count: processedCount,
      });
    } catch (error) {
      console.error('Error checking pending unlocks:', error);
      res.status(500).json({ error: 'Failed to check pending unlocks' });
    }
  }
);

module.exports = router;
