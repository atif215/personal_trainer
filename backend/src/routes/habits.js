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
 * POST /api/habits - Create a new habit
 * Client only
 */
router.post(
  '/',
  [
    body('name').trim().isLength({ min: 3, max: 255 }).withMessage('Name must be 3-255 characters'),
    body('frequency').isIn(['daily', 'weekly', 'custom']).withMessage('Invalid frequency'),
    body('target_days_per_week').optional().isInt({ min: 1, max: 7 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { name, description, frequency, target_days_per_week = 7 } = req.body;
    const clientId = req.user.id;

    try {
      const result = await db.query(
        `INSERT INTO habits (client_id, name, description, frequency, target_days_per_week)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, client_id, name, description, frequency, target_days_per_week, is_active, created_at`,
        [clientId, name, description || null, frequency, target_days_per_week]
      );

      res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error('Error creating habit:', error);
      res.status(500).json({ error: 'Failed to create habit' });
    }
  }
);

/**
 * GET /api/habits - List user's habits
 */
router.get(
  '/',
  [
    query('status').optional().isIn(['active', 'inactive', 'all']),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const clientId = req.user.id;
    const { status = 'active', limit = 20, offset = 0 } = req.query;

    try {
      let query = `SELECT h.*, 
                   COUNT(DISTINCT hc.id) as completion_count,
                   MAX(hc.completed_at) as last_completed
                   FROM habits h
                   LEFT JOIN habit_completions hc ON h.id = hc.habit_id
                   WHERE h.client_id = $1`;

      const params = [clientId];
      let paramIndex = 2;

      if (status === 'active') {
        query += ` AND h.is_active = true`;
      } else if (status === 'inactive') {
        query += ` AND h.is_active = false`;
      }

      query += ` GROUP BY h.id
                 ORDER BY h.created_at DESC
                 LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await db.query(query, params);

      // Get total count
      let countQuery = `SELECT COUNT(*) as total FROM habits WHERE client_id = $1`;
      const countParams = [clientId];

      if (status === 'active') {
        countQuery += ` AND is_active = true`;
      } else if (status === 'inactive') {
        countQuery += ` AND is_active = false`;
      }

      const countResult = await db.query(countQuery, countParams);

      res.json({
        habits: result.rows,
        pagination: {
          total: parseInt(countResult.rows[0].total),
          limit,
          offset,
          hasMore: offset + limit < parseInt(countResult.rows[0].total),
        },
      });
    } catch (error) {
      console.error('Error fetching habits:', error);
      res.status(500).json({ error: 'Failed to fetch habits' });
    }
  }
);

/**
 * GET /api/habits/:id - Get habit details with completion history
 */
router.get(
  '/:id',
  [param('id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const clientId = req.user.id;

    try {
      const habitResult = await db.query(
        `SELECT h.*,
                COUNT(DISTINCT hc.id) as total_completions,
                MAX(hc.completed_at) as last_completed
         FROM habits h
         LEFT JOIN habit_completions hc ON h.id = hc.habit_id
         WHERE h.id = $1 AND h.client_id = $2
         GROUP BY h.id`,
        [id, clientId]
      );

      if (habitResult.rows.length === 0) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      const habit = habitResult.rows[0];

      // Get recent completions (last 30 days)
      const completionsResult = await db.query(
        `SELECT id, completed_at, notes
         FROM habit_completions
         WHERE habit_id = $1
         AND completed_at >= NOW() - INTERVAL '30 days'
         ORDER BY completed_at DESC
         LIMIT 100`,
        [id]
      );

      // Calculate current streak
      const streakResult = await db.query(
        `SELECT current_count as current_streak, best_count as best_streak
         FROM streaks
         WHERE client_id = $1 AND streak_type = $2`,
        [clientId, `habit_${id}`]
      );

      const streak = streakResult.rows[0] || {
        current_streak: 0,
        best_streak: 0,
      };

      res.json({
        ...habit,
        recent_completions: completionsResult.rows,
        streak,
      });
    } catch (error) {
      console.error('Error fetching habit:', error);
      res.status(500).json({ error: 'Failed to fetch habit' });
    }
  }
);

/**
 * PUT /api/habits/:id - Update habit
 */
router.put(
  '/:id',
  [
    param('id').isUUID(),
    body('name').optional().trim().isLength({ min: 3, max: 255 }),
    body('frequency').optional().isIn(['daily', 'weekly', 'custom']),
    body('target_days_per_week').optional().isInt({ min: 1, max: 7 }).toInt(),
    body('is_active').optional().isBoolean(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const clientId = req.user.id;

    try {
      // Verify ownership
      const habitResult = await db.query(
        `SELECT client_id FROM habits WHERE id = $1`,
        [id]
      );

      if (habitResult.rows.length === 0) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      if (habitResult.rows[0].client_id !== clientId) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Build update query
      const updates = [];
      const values = [id, clientId];
      let paramIndex = 3;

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

      if (req.body.frequency) {
        updates.push(`frequency = $${paramIndex}`);
        values.push(req.body.frequency);
        paramIndex++;
      }

      if (req.body.target_days_per_week) {
        updates.push(`target_days_per_week = $${paramIndex}`);
        values.push(req.body.target_days_per_week);
        paramIndex++;
      }

      if (req.body.is_active !== undefined) {
        updates.push(`is_active = $${paramIndex}`);
        values.push(req.body.is_active);
        paramIndex++;
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);

      const updateResult = await db.query(
        `UPDATE habits SET ${updates.join(', ')} WHERE id = $1 AND client_id = $2 RETURNING *`,
        values
      );

      res.json(updateResult.rows[0]);
    } catch (error) {
      console.error('Error updating habit:', error);
      res.status(500).json({ error: 'Failed to update habit' });
    }
  }
);

/**
 * DELETE /api/habits/:id - Delete habit
 */
router.delete(
  '/:id',
  [param('id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const clientId = req.user.id;

    try {
      // Verify ownership
      const habitResult = await db.query(
        `SELECT client_id FROM habits WHERE id = $1`,
        [id]
      );

      if (habitResult.rows.length === 0) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      if (habitResult.rows[0].client_id !== clientId) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Delete habit and its completions (cascade)
      await db.query(`DELETE FROM habit_completions WHERE habit_id = $1`, [id]);
      await db.query(`DELETE FROM habits WHERE id = $1`, [id]);

      res.json({ message: 'Habit deleted successfully' });
    } catch (error) {
      console.error('Error deleting habit:', error);
      res.status(500).json({ error: 'Failed to delete habit' });
    }
  }
);

/**
 * POST /api/habits/:id/log - Log a habit completion
 */
router.post(
  '/:id/log',
  [
    param('id').isUUID(),
    body('notes').optional().trim().isLength({ max: 500 }),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const { notes } = req.body;
    const clientId = req.user.id;

    try {
      // Verify habit ownership
      const habitResult = await db.query(
        `SELECT client_id FROM habits WHERE id = $1`,
        [id]
      );

      if (habitResult.rows.length === 0) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      if (habitResult.rows[0].client_id !== clientId) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Create completion record
      const completionResult = await db.query(
        `INSERT INTO habit_completions (habit_id, client_id, notes)
         VALUES ($1, $2, $3)
         RETURNING id, habit_id, client_id, completed_at, notes`,
        [id, clientId, notes || null]
      );

      const completion = completionResult.rows[0];

      // Update or create streak
      const streakKey = `habit_${id}`;
      const streakResult = await db.query(
        `SELECT current_count, best_count FROM streaks
         WHERE client_id = $1 AND streak_type = $2`,
        [clientId, streakKey]
      );

      let newStreak = 1;
      let bestStreak = 1;

      if (streakResult.rows.length > 0) {
        const streak = streakResult.rows[0];
        newStreak = streak.current_count + 1;
        bestStreak = Math.max(streak.best_count, newStreak);

        await db.query(
          `UPDATE streaks SET current_count = $1, best_count = $2, last_activity = CURRENT_TIMESTAMP
           WHERE client_id = $3 AND streak_type = $4`,
          [newStreak, bestStreak, clientId, streakKey]
        );
      } else {
        await db.query(
          `INSERT INTO streaks (client_id, streak_type, current_count, best_count, last_activity)
           VALUES ($1, $2, 1, 1, CURRENT_TIMESTAMP)`,
          [clientId, streakKey]
        );
      }

      res.status(201).json({
        ...completion,
        current_streak: newStreak,
        best_streak: bestStreak,
      });
    } catch (error) {
      console.error('Error logging habit completion:', error);
      res.status(500).json({ error: 'Failed to log completion' });
    }
  }
);

/**
 * GET /api/habits/:id/history - Get habit completion history
 */
router.get(
  '/:id/history',
  [
    param('id').isUUID(),
    query('days').optional().isInt({ min: 7, max: 365 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 500 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const { days = 90, limit = 100, offset = 0 } = req.query;
    const clientId = req.user.id;

    try {
      // Verify habit ownership
      const habitResult = await db.query(
        `SELECT client_id FROM habits WHERE id = $1`,
        [id]
      );

      if (habitResult.rows.length === 0) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      if (habitResult.rows[0].client_id !== clientId) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Get completion history
      const result = await db.query(
        `SELECT id, completed_at, notes,
                DATE(completed_at) as completion_date
         FROM habit_completions
         WHERE habit_id = $1
         AND completed_at >= NOW() - INTERVAL '${days} days'
         ORDER BY completed_at DESC
         LIMIT $2 OFFSET $3`,
        [id, limit, offset]
      );

      // Get stats
      const statsResult = await db.query(
        `SELECT 
          COUNT(*) as total_completions,
          COUNT(DISTINCT DATE(completed_at)) as days_completed,
          COUNT(*) FILTER (WHERE completed_at >= NOW() - INTERVAL '7 days') as last_7_days,
          COUNT(*) FILTER (WHERE completed_at >= NOW() - INTERVAL '30 days') as last_30_days
         FROM habit_completions
         WHERE habit_id = $1`,
        [id]
      );

      const stats = statsResult.rows[0];

      res.json({
        completions: result.rows,
        stats,
        pagination: { limit, offset },
      });
    } catch (error) {
      console.error('Error fetching habit history:', error);
      res.status(500).json({ error: 'Failed to fetch history' });
    }
  }
);

/**
 * GET /api/habits/:id/stats - Get habit statistics
 */
router.get(
  '/:id/stats',
  [param('id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const clientId = req.user.id;

    try {
      // Verify habit ownership
      const habitResult = await db.query(
        `SELECT client_id FROM habits WHERE id = $1`,
        [id]
      );

      if (habitResult.rows.length === 0) {
        return res.status(404).json({ error: 'Habit not found' });
      }

      if (habitResult.rows[0].client_id !== clientId) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      // Get comprehensive stats
      const statsResult = await db.query(
        `SELECT 
          COUNT(*) as total_completions,
          COUNT(DISTINCT DATE(completed_at)) as days_completed,
          COUNT(*) FILTER (WHERE completed_at >= NOW() - INTERVAL '7 days') as last_7_days,
          COUNT(*) FILTER (WHERE completed_at >= NOW() - INTERVAL '30 days') as last_30_days,
          COUNT(*) FILTER (WHERE completed_at >= NOW() - INTERVAL '365 days') as last_365_days,
          MIN(completed_at) as first_completion_at,
          MAX(completed_at) as last_completion_at,
          ROUND(COUNT(*)::numeric / NULLIF(EXTRACT(day FROM (NOW() - MIN(completed_at))), 0), 2) as avg_per_day
         FROM habit_completions
         WHERE habit_id = $1`,
        [id]
      );

      // Get streak info
      const streakResult = await db.query(
        `SELECT current_count, best_count FROM streaks
         WHERE client_id = $1 AND streak_type = $2`,
        [clientId, `habit_${id}`]
      );

      const streak = streakResult.rows[0] || { current_count: 0, best_count: 0 };

      res.json({
        stats: statsResult.rows[0],
        streak,
      });
    } catch (error) {
      console.error('Error fetching habit stats:', error);
      res.status(500).json({ error: 'Failed to fetch stats' });
    }
  }
);

module.exports = router;
