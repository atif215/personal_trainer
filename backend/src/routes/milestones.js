const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
const db = require('../db/db');
const notificationService = require('../services/notificationService');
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
 * POST /api/milestones - Create a new milestone
 * Trainer can create for their clients, clients for themselves
 */
router.post(
  '/',
  [
    body('name').trim().isLength({ min: 3, max: 255 }).withMessage('Name must be 3-255 characters'),
    body('milestone_type')
      .isIn(['sessions_completed', 'total_duration', 'consistency', 'revenue_earned', 'custom'])
      .withMessage('Invalid milestone type'),
    body('target_value').isInt({ min: 1 }).withMessage('Target value must be positive'),
    body('reward_points').optional().isInt({ min: 0 }).toInt(),
    body('badge_reward').optional().trim().isLength({ max: 255 }),
    body('client_id').optional().isUUID(),
    body('program_id').optional().isUUID(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    let { name, description, milestone_type, target_value, reward_points = 0, badge_reward, client_id, program_id } = req.body;

    // Default to current user if not specified
    if (!client_id) {
      client_id = req.user.id;
    }

    // Verify authorization
    if (client_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    try {
      const result = await db.query(
        `INSERT INTO milestones (client_id, program_id, name, description, milestone_type, target_value, reward_points, badge_reward)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, client_id, program_id, name, description, milestone_type, target_value, current_value, reward_points, badge_reward, is_completed, created_at`,
        [client_id, program_id || null, name, description || null, milestone_type, target_value, reward_points, badge_reward || null]
      );

      res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error('Error creating milestone:', error);
      res.status(500).json({ error: 'Failed to create milestone' });
    }
  }
);

/**
 * GET /api/milestones - List milestones
 */
router.get(
  '/',
  [
    query('client_id').optional().isUUID(),
    query('type').optional().isIn(['sessions_completed', 'total_duration', 'consistency', 'revenue_earned', 'custom']),
    query('status').optional().isIn(['active', 'completed', 'all']),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    let { client_id, type, status = 'active', limit = 20, offset = 0 } = req.query;

    // Default to current user
    if (!client_id) {
      client_id = req.user.id;
    }

    // Verify authorization
    if (client_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    try {
      let query = `SELECT * FROM milestones WHERE client_id = $1`;
      const params = [client_id];
      let paramIndex = 2;

      if (type) {
        query += ` AND milestone_type = $${paramIndex}`;
        params.push(type);
        paramIndex++;
      }

      if (status === 'active') {
        query += ` AND is_completed = false`;
      } else if (status === 'completed') {
        query += ` AND is_completed = true`;
      }

      query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await db.query(query, params);

      // Get count
      let countQuery = `SELECT COUNT(*) as total FROM milestones WHERE client_id = $1`;
      const countParams = [client_id];

      if (type) {
        countQuery += ` AND milestone_type = $2`;
        countParams.push(type);
      }

      if (status === 'active') {
        countQuery += ` AND is_completed = false`;
      } else if (status === 'completed') {
        countQuery += ` AND is_completed = true`;
      }

      const countResult = await db.query(countQuery, countParams);

      res.json({
        milestones: result.rows,
        pagination: {
          total: parseInt(countResult.rows[0].total),
          limit,
          offset,
          hasMore: offset + limit < parseInt(countResult.rows[0].total),
        },
      });
    } catch (error) {
      console.error('Error fetching milestones:', error);
      res.status(500).json({ error: 'Failed to fetch milestones' });
    }
  }
);

/**
 * GET /api/milestones/:id - Get milestone details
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
        `SELECT * FROM milestones WHERE id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Milestone not found' });
      }

      const milestone = result.rows[0];

      // Verify authorization
      if (milestone.client_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      res.json(milestone);
    } catch (error) {
      console.error('Error fetching milestone:', error);
      res.status(500).json({ error: 'Failed to fetch milestone' });
    }
  }
);

/**
 * PUT /api/milestones/:id - Update milestone
 */
router.put(
  '/:id',
  [
    param('id').isUUID(),
    body('name').optional().trim().isLength({ min: 3, max: 255 }),
    body('target_value').optional().isInt({ min: 1 }).toInt(),
    body('reward_points').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      // Get existing milestone
      const milestoneResult = await db.query(
        `SELECT * FROM milestones WHERE id = $1`,
        [id]
      );

      if (milestoneResult.rows.length === 0) {
        return res.status(404).json({ error: 'Milestone not found' });
      }

      const milestone = milestoneResult.rows[0];

      // Verify authorization
      if (milestone.client_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Build update query
      const updates = [];
      const values = [id];
      let paramIndex = 2;

      if (req.body.name) {
        updates.push(`name = $${paramIndex}`);
        values.push(req.body.name);
        paramIndex++;
      }

      if (req.body.description !== undefined) {
        updates.push(`description = $${paramIndex}`);
        values.push(req.body.description || null);
        paramIndex++;
      }

      if (req.body.target_value) {
        updates.push(`target_value = $${paramIndex}`);
        values.push(req.body.target_value);
        paramIndex++;
      }

      if (req.body.reward_points !== undefined) {
        updates.push(`reward_points = $${paramIndex}`);
        values.push(req.body.reward_points);
        paramIndex++;
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);

      const result = await db.query(
        `UPDATE milestones SET ${updates.join(', ')} WHERE id = $1 RETURNING *`,
        values
      );

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error updating milestone:', error);
      res.status(500).json({ error: 'Failed to update milestone' });
    }
  }
);

/**
 * DELETE /api/milestones/:id - Delete milestone
 */
router.delete(
  '/:id',
  [param('id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      // Get milestone
      const milestoneResult = await db.query(
        `SELECT * FROM milestones WHERE id = $1`,
        [id]
      );

      if (milestoneResult.rows.length === 0) {
        return res.status(404).json({ error: 'Milestone not found' });
      }

      const milestone = milestoneResult.rows[0];

      // Verify authorization
      if (milestone.client_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      await db.query(`DELETE FROM milestones WHERE id = $1`, [id]);

      res.json({ message: 'Milestone deleted successfully' });
    } catch (error) {
      console.error('Error deleting milestone:', error);
      res.status(500).json({ error: 'Failed to delete milestone' });
    }
  }
);

/**
 * POST /api/milestones/:id/update-progress - Update milestone progress and check completion
 */
router.post(
  '/:id/update-progress',
  [
    param('id').isUUID(),
    body('progress_value').isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const { progress_value } = req.body;

    try {
      // Get milestone
      const milestoneResult = await db.query(
        `SELECT * FROM milestones WHERE id = $1`,
        [id]
      );

      if (milestoneResult.rows.length === 0) {
        return res.status(404).json({ error: 'Milestone not found' });
      }

      const milestone = milestoneResult.rows[0];

      // Verify authorization
      if (milestone.client_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Check if milestone should be completed
      const isCompleted = progress_value >= milestone.target_value;

      // Update milestone
      const updateResult = await db.query(
        `UPDATE milestones SET 
          current_value = $1,
          is_completed = $2,
          completed_at = CASE WHEN $2 THEN CURRENT_TIMESTAMP ELSE NULL END,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [progress_value, isCompleted, id]
      );

      const updatedMilestone = updateResult.rows[0];

      // If completed, send notification and award badge
      if (isCompleted && !milestone.is_completed) {
        // Award points
        await db.query(
          `UPDATE leaderboard SET 
            total_points = total_points + $1,
            lifetime_points = lifetime_points + $1
           WHERE client_id = $2`,
          [milestone.reward_points, milestone.client_id]
        );

        // Send milestone notification
        await notificationService.sendMilestoneNotification(
          milestone.client_id,
          milestone.name,
          milestone.reward_points
        );

        // Award badge if specified
        if (milestone.badge_reward) {
          await db.query(
            `INSERT INTO achievements (client_id, badge_name, description, points)
             VALUES ($1, $2, $3, $4)`,
            [milestone.client_id, milestone.badge_reward, milestone.description, milestone.reward_points]
          );

          await notificationService.sendBadgeNotification(
            milestone.client_id,
            milestone.badge_reward,
            milestone.description
          );
        }
      }

      res.json(updatedMilestone);
    } catch (error) {
      console.error('Error updating milestone progress:', error);
      res.status(500).json({ error: 'Failed to update progress' });
    }
  }
);

/**
 * GET /api/milestones/:id/progress - Get milestone progress
 */
router.get(
  '/:id/progress',
  [param('id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      const result = await db.query(
        `SELECT id, name, milestone_type, target_value, current_value, is_completed, completed_at,
                ROUND((current_value::numeric / target_value::numeric) * 100, 2) as progress_percentage
         FROM milestones WHERE id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Milestone not found' });
      }

      const milestone = result.rows[0];

      // Verify authorization
      const fullMilestone = await db.query(
        `SELECT client_id FROM milestones WHERE id = $1`,
        [id]
      );

      if (fullMilestone.rows[0].client_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      res.json(milestone);
    } catch (error) {
      console.error('Error fetching milestone progress:', error);
      res.status(500).json({ error: 'Failed to fetch progress' });
    }
  }
);

module.exports = router;
