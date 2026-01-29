const express = require('express');
const router = express.Router();
const db = require('../db/db');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

/**
 * Onboarding Routes
 * Handles client onboarding form submission and file uploads
 */

// Submit health questionnaire
router.post(
  '/health-questionnaire',
  [
    body('health_questionnaire').notEmpty().isObject(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { health_questionnaire } = req.body;

      const updated = await db.oneOrNone(
        `UPDATE client_profiles
         SET health_questionnaire = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $2
         RETURNING *`,
        [JSON.stringify(health_questionnaire), req.userId]
      );

      res.json({
        message: 'Health questionnaire saved',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Submit injury history
router.post(
  '/injury-history',
  [
    body('injury_history').optional().isString(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { injury_history } = req.body;

      const updated = await db.oneOrNone(
        `UPDATE client_profiles
         SET injury_history = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $2
         RETURNING *`,
        [injury_history, req.userId]
      );

      res.json({
        message: 'Injury history saved',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Submit fitness goals
router.post(
  '/fitness-goals',
  [
    body('fitness_goals').notEmpty().isString(),
    body('experience_level').isIn(['beginner', 'intermediate', 'advanced']),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { fitness_goals, experience_level } = req.body;

      const updated = await db.oneOrNone(
        `UPDATE client_profiles
         SET fitness_goals = $1,
             experience_level = $2,
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $3
         RETURNING *`,
        [fitness_goals, experience_level, req.userId]
      );

      res.json({
        message: 'Fitness goals saved',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Submit body metrics
router.post(
  '/body-metrics',
  [
    body('body_metrics').notEmpty().isObject(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { body_metrics } = req.body;

      const updated = await db.oneOrNone(
        `UPDATE client_profiles
         SET body_metrics = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $2
         RETURNING *`,
        [JSON.stringify(body_metrics), req.userId]
      );

      res.json({
        message: 'Body metrics saved',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Submit emergency contact
router.post(
  '/emergency-contact',
  [
    body('emergency_contact').notEmpty().isObject(),
    body('emergency_contact.name').notEmpty().isString(),
    body('emergency_contact.phone').notEmpty().isMobilePhone(),
    body('emergency_contact.relationship').notEmpty().isString(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { emergency_contact } = req.body;

      const updated = await db.oneOrNone(
        `UPDATE client_profiles
         SET emergency_contact = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $2
         RETURNING *`,
        [JSON.stringify(emergency_contact), req.userId]
      );

      res.json({
        message: 'Emergency contact saved',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Upload medical waiver (file)
router.post('/medical-waiver', async (req, res, next) => {
  try {
    const { file_name, file_content, file_type } = req.body;

    // Validate file type (PDF or images)
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(file_type)) {
      return res.status(400).json({
        error: 'Invalid file type. Only PDF and images (JPEG, PNG) are allowed',
      });
    }

    // In production, upload to AWS S3 or similar
    // For now, store metadata in database
    const medicalWaiverData = {
      file_name,
      file_type,
      uploaded_at: new Date().toISOString(),
      file_id: uuidv4(),
    };

    const updated = await db.oneOrNone(
      `UPDATE client_profiles
       SET medical_waivers = COALESCE(medical_waivers, '[]'::jsonb) || $1::jsonb,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $2
       RETURNING *`,
      [JSON.stringify([medicalWaiverData]), req.userId]
    );

    res.status(201).json({
      message: 'Medical waiver uploaded',
      file_id: medicalWaiverData.file_id,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
});

// Upload progress photo (file)
router.post('/progress-photo', async (req, res, next) => {
  try {
    const { file_name, file_content, file_type } = req.body;

    // Validate file type (images only)
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file_type)) {
      return res.status(400).json({
        error: 'Invalid file type. Only JPEG and PNG images are allowed',
      });
    }

    // In production, upload to AWS S3 or similar
    // For now, create progress log with file metadata
    const photoData = {
      type: 'photo',
      file_name,
      file_type,
      uploaded_at: new Date().toISOString(),
      file_id: uuidv4(),
    };

    const log = await db.oneOrNone(
      `INSERT INTO progress_logs (id, client_id, log_type, data)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [uuidv4(), req.userId, 'photo', JSON.stringify(photoData)]
    );

    res.status(201).json({
      message: 'Progress photo uploaded',
      file_id: photoData.file_id,
      data: log,
    });
  } catch (error) {
    next(error);
  }
});

// Get complete onboarding status
router.get('/status', async (req, res, next) => {
  try {
    const profile = await db.oneOrNone(
      `SELECT 
         COALESCE(health_questionnaire, 'null'::jsonb) != 'null'::jsonb as health_completed,
         injury_history IS NOT NULL as injury_completed,
         fitness_goals IS NOT NULL as goals_completed,
         body_metrics IS NOT NULL as metrics_completed,
         medical_waivers IS NOT NULL as waivers_completed,
         emergency_contact IS NOT NULL as contact_completed
       FROM client_profiles
       WHERE user_id = $1`,
      [req.userId]
    );

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const allCompleted = Object.values(profile).every(v => v === true);

    res.json({
      status: allCompleted ? 'completed' : 'in_progress',
      steps: profile,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
