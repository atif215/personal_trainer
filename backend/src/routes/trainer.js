const express = require('express');
const router = express.Router();
const db = require('../db/db');
const { authorize } = require('../middleware/auth');

// Get trainer profile
router.get('/profile', authorize(['trainer']), async (req, res, next) => {
  try {
    const profile = await db.oneOrNone(
      `SELECT tp.*, u.email, u.first_name, u.last_name, u.phone
       FROM trainer_profiles tp
       JOIN users u ON tp.user_id = u.id
       WHERE tp.user_id = $1`,
      [req.userId]
    );

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json(profile);
  } catch (error) {
    next(error);
  }
});

// Get trainer dashboard
router.get('/dashboard', authorize(['trainer']), async (req, res, next) => {
  try {
    const clientCount = await db.one(
      `SELECT COUNT(*) as count FROM session_participants sp
       JOIN sessions s ON sp.session_id = s.id
       WHERE s.trainer_id = $1`,
      [req.userId]
    );

    const upcomingSessions = await db.any(
      `SELECT s.*, COUNT(sp.id) as participant_count
       FROM sessions s
       LEFT JOIN session_participants sp ON s.id = sp.session_id
       WHERE s.trainer_id = $1 AND s.start_time >= CURRENT_TIMESTAMP
       GROUP BY s.id
       ORDER BY s.start_time ASC
       LIMIT 10`,
      [req.userId]
    );

    const revenue = await db.one(
      `SELECT SUM(amount) as total FROM payments p
       JOIN packages pkg ON p.package_id = pkg.id
       WHERE pkg.trainer_id = $1 AND p.status = 'completed'`,
      [req.userId]
    );

    res.json({
      clientCount: clientCount.count,
      upcomingSessions,
      revenue: revenue.total || 0,
    });
  } catch (error) {
    next(error);
  }
});

// Get all trainer clients
router.get('/clients', authorize(['trainer']), async (req, res, next) => {
  try {
    const clients = await db.any(
      `SELECT DISTINCT u.id, u.email, u.first_name, u.last_name, u.phone
       FROM users u
       JOIN session_participants sp ON u.id = sp.client_id
       JOIN sessions s ON sp.session_id = s.id
       WHERE s.trainer_id = $1
       ORDER BY u.first_name ASC`,
      [req.userId]
    );

    res.json(clients);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
