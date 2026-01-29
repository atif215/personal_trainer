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
 * GET /api/gamification/stats/:client_id - Get comprehensive gamification stats
 */
router.get(
  '/stats/:client_id',
  [param('client_id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { client_id } = req.params;

    // Verify authorization
    if (client_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    try {
      // Get leaderboard info
      const leaderboardResult = await db.query(
        `SELECT total_points, lifetime_points, rank, level, monthly_points
         FROM leaderboard WHERE client_id = $1`,
        [client_id]
      );

      const leaderboard = leaderboardResult.rows[0] || {
        total_points: 0,
        lifetime_points: 0,
        rank: null,
        level: 1,
        monthly_points: 0,
      };

      // Get achievements (badges)
      const achievementsResult = await db.query(
        `SELECT COUNT(*) as total_badges, COALESCE(SUM(points), 0) as badge_points
         FROM achievements WHERE client_id = $1`,
        [client_id]
      );

      const achievements = achievementsResult.rows[0];

      // Get streaks
      const streaksResult = await db.query(
        `SELECT 
          COUNT(*) as total_streaks,
          MAX(current_count) as longest_active_streak,
          MAX(best_count) as best_overall_streak
         FROM streaks WHERE client_id = $1`,
        [client_id]
      );

      const streaks = streaksResult.rows[0];

      // Get habits
      const habitsResult = await db.query(
        `SELECT 
          COUNT(*) as total_habits,
          COUNT(CASE WHEN is_active THEN 1 END) as active_habits,
          COALESCE(COUNT(DISTINCT hc.habit_id), 0) as habits_with_completions
         FROM habits h
         LEFT JOIN habit_completions hc ON h.id = hc.habit_id AND hc.completed_at >= NOW() - INTERVAL '7 days'
         WHERE h.client_id = $1`,
        [client_id]
      );

      const habits = habitsResult.rows[0];

      // Get milestones
      const milestonesResult = await db.query(
        `SELECT 
          COUNT(*) as total_milestones,
          COUNT(CASE WHEN is_completed THEN 1 END) as completed_milestones
         FROM milestones WHERE client_id = $1`,
        [client_id]
      );

      const milestones = milestonesResult.rows[0];

      res.json({
        leaderboard,
        achievements,
        streaks,
        habits,
        milestones,
      });
    } catch (error) {
      console.error('Error fetching gamification stats:', error);
      res.status(500).json({ error: 'Failed to fetch stats' });
    }
  }
);

/**
 * GET /api/gamification/leaderboard - Get global leaderboard
 */
router.get(
  '/leaderboard',
  [
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('period').optional().isIn(['monthly', 'lifetime']),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { limit = 50, period = 'lifetime' } = req.query;

    try {
      const orderBy = period === 'monthly' ? 'monthly_points' : 'lifetime_points';

      const result = await db.query(
        `SELECT 
          l.client_id,
          l.rank,
          l.level,
          l.total_points,
          l.lifetime_points,
          l.monthly_points,
          u.first_name,
          u.last_name,
          u.profile_picture_url
         FROM leaderboard l
         JOIN users u ON l.client_id = u.id
         WHERE l.rank IS NOT NULL
         ORDER BY ${orderBy} DESC
         LIMIT $1`,
        [limit]
      );

      res.json({
        leaderboard: result.rows,
        period,
        count: result.rows.length,
      });
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
  }
);

/**
 * GET /api/gamification/badges/:client_id - Get client's badges
 */
router.get(
  '/badges/:client_id',
  [param('client_id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { client_id } = req.params;

    // Verify authorization
    if (client_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    try {
      const result = await db.query(
        `SELECT id, badge_name, description, points, earned_at
         FROM achievements
         WHERE client_id = $1
         ORDER BY earned_at DESC`,
        [client_id]
      );

      res.json({
        badges: result.rows,
        count: result.rows.length,
      });
    } catch (error) {
      console.error('Error fetching badges:', error);
      res.status(500).json({ error: 'Failed to fetch badges' });
    }
  }
);

/**
 * POST /api/gamification/badges - Award a badge to a client
 * Admin only
 */
router.post(
  '/badges',
  [
    body('client_id').isUUID(),
    body('badge_name').trim().isLength({ min: 3, max: 255 }),
    body('description').optional().trim(),
    body('points').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    // Only admin can award badges
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin only' });
    }

    const { client_id, badge_name, description, points = 10 } = req.body;

    try {
      // Create achievement (badge)
      const result = await db.query(
        `INSERT INTO achievements (client_id, badge_name, description, points)
         VALUES ($1, $2, $3, $4)
         RETURNING id, client_id, badge_name, description, points, earned_at`,
        [client_id, badge_name, description || null, points]
      );

      const achievement = result.rows[0];

      // Award points to leaderboard
      await db.query(
        `UPDATE leaderboard SET 
          total_points = total_points + $1,
          lifetime_points = lifetime_points + $1
         WHERE client_id = $2`,
        [points, client_id]
      );

      // Send notification
      await notificationService.sendBadgeNotification(
        client_id,
        badge_name,
        description || 'You have earned a new badge!'
      );

      res.status(201).json(achievement);
    } catch (error) {
      console.error('Error awarding badge:', error);
      res.status(500).json({ error: 'Failed to award badge' });
    }
  }
);

/**
 * GET /api/gamification/streaks/:client_id - Get client's streaks
 */
router.get(
  '/streaks/:client_id',
  [param('client_id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { client_id } = req.params;

    // Verify authorization
    if (client_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    try {
      const result = await db.query(
        `SELECT id, streak_type, current_count, best_count, last_activity, created_at
         FROM streaks
         WHERE client_id = $1
         ORDER BY current_count DESC`,
        [client_id]
      );

      res.json({
        streaks: result.rows,
        count: result.rows.length,
      });
    } catch (error) {
      console.error('Error fetching streaks:', error);
      res.status(500).json({ error: 'Failed to fetch streaks' });
    }
  }
);

/**
 * POST /api/gamification/points - Award points to a client
 * Admin only
 */
router.post(
  '/points',
  [
    body('client_id').isUUID(),
    body('points').isInt({ min: 1 }).toInt(),
    body('reason').optional().trim().isLength({ max: 255 }),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    // Only admin can award points directly
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin only' });
    }

    const { client_id, points, reason = 'Admin award' } = req.body;

    try {
      // Update or create leaderboard entry
      const result = await db.query(
        `INSERT INTO leaderboard (client_id, total_points, lifetime_points, level)
         VALUES ($1, $2, $3, 1)
         ON CONFLICT (client_id) DO UPDATE
         SET total_points = leaderboard.total_points + $2,
             lifetime_points = leaderboard.lifetime_points + $2,
             last_updated = CURRENT_TIMESTAMP
         RETURNING *`,
        [client_id, points]
      );

      res.json({
        message: `${points} points awarded`,
        leaderboard: result.rows[0],
      });
    } catch (error) {
      console.error('Error awarding points:', error);
      res.status(500).json({ error: 'Failed to award points' });
    }
  }
);

/**
 * GET /api/gamification/achievements/:client_id - Get all achievements
 */
router.get(
  '/achievements/:client_id',
  [param('client_id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { client_id } = req.params;

    // Verify authorization
    if (client_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    try {
      const result = await db.query(
        `SELECT id, badge_name, description, points, earned_at
         FROM achievements
         WHERE client_id = $1
         ORDER BY earned_at DESC`,
        [client_id]
      );

      res.json({
        achievements: result.rows,
        count: result.rows.length,
        totalPoints: result.rows.reduce((sum, a) => sum + a.points, 0),
      });
    } catch (error) {
      console.error('Error fetching achievements:', error);
      res.status(500).json({ error: 'Failed to fetch achievements' });
    }
  }
);

/**
 * PUT /api/gamification/level/:client_id - Update client's level
 * Admin only
 */
router.put(
  '/level/:client_id',
  [
    param('client_id').isUUID(),
    body('level').isInt({ min: 1, max: 100 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin only' });
    }

    const { client_id } = req.params;
    const { level } = req.body;

    try {
      const result = await db.query(
        `UPDATE leaderboard SET level = $1 WHERE client_id = $2 RETURNING *`,
        [level, client_id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Leaderboard entry not found' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error updating level:', error);
      res.status(500).json({ error: 'Failed to update level' });
    }
  }
);

/**
 * POST /api/gamification/reset-monthly - Reset monthly points (run monthly)
 * Admin only
 */
router.post(
  '/reset-monthly',
  async (req, res) => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin only' });
    }

    try {
      const result = await db.query(
        `UPDATE leaderboard SET monthly_points = 0 RETURNING COUNT(*) as updated`
      );

      res.json({
        message: 'Monthly points reset for all clients',
        count: result.rows[0].updated,
      });
    } catch (error) {
      console.error('Error resetting monthly points:', error);
      res.status(500).json({ error: 'Failed to reset monthly points' });
    }
  }
);

/**
 * GET /api/gamification/weekly-summary/:client_id - Get weekly gamification summary
 */
router.get(
  '/weekly-summary/:client_id',
  [param('client_id').isUUID()],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { client_id } = req.params;

    // Verify authorization
    if (client_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    try {
      // Points earned this week
      const pointsResult = await db.query(
        `SELECT COALESCE(SUM(points), 0) as weekly_points
         FROM achievements
         WHERE client_id = $1 AND earned_at >= NOW() - INTERVAL '7 days'`,
        [client_id]
      );

      // Habits completed this week
      const habitsResult = await db.query(
        `SELECT COUNT(DISTINCT hc.habit_id) as habits_completed
         FROM habit_completions hc
         WHERE hc.client_id = $1 AND hc.completed_at >= NOW() - INTERVAL '7 days'`,
        [client_id]
      );

      // Milestones completed this week
      const milestonesResult = await db.query(
        `SELECT COUNT(*) as milestones_completed
         FROM milestones
         WHERE client_id = $1 AND is_completed = true
         AND completed_at >= NOW() - INTERVAL '7 days'`,
        [client_id]
      );

      // Best streak
      const streakResult = await db.query(
        `SELECT MAX(current_count) as best_current_streak
         FROM streaks WHERE client_id = $1`,
        [client_id]
      );

      res.json({
        weekly_summary: {
          points_earned: pointsResult.rows[0].weekly_points,
          habits_completed: habitsResult.rows[0].habits_completed,
          milestones_completed: milestonesResult.rows[0].milestones_completed,
          best_streak: streakResult.rows[0].best_current_streak || 0,
        },
      });
    } catch (error) {
      console.error('Error fetching weekly summary:', error);
      res.status(500).json({ error: 'Failed to fetch summary' });
    }
  }
);

module.exports = router;
