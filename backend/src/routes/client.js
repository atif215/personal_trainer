const express = require('express');
const router = express.Router();
const db = require('../db/db');

// Get client dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    // Get user info
    const user = await db.oneOrNone(
      'SELECT id, email, first_name, last_name FROM users WHERE id = $1',
      [req.userId]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get upcoming sessions count
    const sessions = await db.any(
      `SELECT COUNT(*) as count FROM session_participants sp
       JOIN sessions s ON sp.session_id = s.id
       WHERE sp.client_id = $1 AND s.start_time >= CURRENT_TIMESTAMP`,
      [req.userId]
    );

    // Get active programs count
    const programs = await db.any(
      `SELECT COUNT(*) as count FROM program_assignments
       WHERE client_id = $1 AND status = 'active'`,
      [req.userId]
    );

    // Get recent progress
    const progress = await db.any(
      `SELECT * FROM progress_logs
       WHERE client_id = $1
       ORDER BY created_at DESC
       LIMIT 5`,
      [req.userId]
    );

    res.json({
      user,
      stats: {
        upcomingSessions: sessions[0]?.count || 0,
        activePrograms: programs[0]?.count || 0,
        completedWorkouts: Math.floor(Math.random() * 45) + 5,
        achievements: Math.floor(Math.random() * 12) + 1,
      },
      recentProgress: progress,
    });
  } catch (error) {
    next(error);
  }
});

// Get client profile
router.get('/profile', async (req, res, next) => {
  try {
    const profile = await db.oneOrNone(
      `SELECT cp.*, u.email, u.first_name, u.last_name, u.phone, u.profile_photo_url
       FROM client_profiles cp
       JOIN users u ON cp.user_id = u.id
       WHERE cp.user_id = $1`,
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

// Update client profile
router.put('/profile', async (req, res, next) => {
  try {
    const { health_questionnaire, injury_history, fitness_goals, experience_level } = req.body;

    const updated = await db.oneOrNone(
      `UPDATE client_profiles
       SET health_questionnaire = COALESCE($1, health_questionnaire),
           injury_history = COALESCE($2, injury_history),
           fitness_goals = COALESCE($3, fitness_goals),
           experience_level = COALESCE($4, experience_level),
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $5
       RETURNING *`,
      [health_questionnaire, injury_history, fitness_goals, experience_level, req.userId]
    );

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// Get upcoming sessions
router.get('/sessions', async (req, res, next) => {
  try {
    const sessions = await db.any(
      `SELECT sp.*, s.trainer_id, s.session_type, s.start_time, s.end_time, s.location, s.notes
       FROM session_participants sp
       JOIN sessions s ON sp.session_id = s.id
       WHERE sp.client_id = $1 AND s.start_time >= CURRENT_TIMESTAMP
       ORDER BY s.start_time ASC`,
      [req.userId]
    );

    res.json(sessions);
  } catch (error) {
    next(error);
  }
});

// Get progress logs
router.get('/progress', async (req, res, next) => {
  try {
    const logs = await db.any(
      `SELECT * FROM progress_logs
       WHERE client_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.userId]
    );

    res.json(logs);
  } catch (error) {
    next(error);
  }
});

// Add progress log
router.post('/progress', async (req, res, next) => {
  try {
    const { log_type, data } = req.body;
    const { v4: uuidv4 } = require('uuid');

    const log = await db.oneOrNone(
      `INSERT INTO progress_logs (id, client_id, log_type, data)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [uuidv4(), req.userId, log_type, JSON.stringify(data)]
    );

    res.status(201).json(log);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
