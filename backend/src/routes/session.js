const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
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

// CANCELLATION POLICY: 24 hours before session = free, less than 24h = 50% penalty, no-show = 100% penalty
const CANCELLATION_POLICY = {
  hoursMinimum: 24,
  withinHoursPenalty: 50,
  noShowPenalty: 100
};

/**
 * GET /api/sessions - List sessions with filtering
 * Query params: trainer_id, client_id, status, start_date, end_date, session_type
 */
router.get(
  '/',
  [
    query('trainer_id').optional().isUUID(),
    query('client_id').optional().isUUID(),
    query('status').optional().isIn(['scheduled', 'completed', 'cancelled', 'no_show', 'rescheduled']),
    query('session_type').optional().isIn(['1:1', 'small_group', 'hybrid']),
    query('start_date').optional().isISO8601(),
    query('end_date').optional().isISO8601()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { trainer_id, client_id, status, session_type, start_date, end_date } = req.query;
      
      let query = `
        SELECT s.*, 
               u.first_name as trainer_first_name, 
               u.last_name as trainer_last_name,
               COUNT(sp.id) as participant_count
        FROM sessions s
        JOIN users u ON s.trainer_id = u.id
        LEFT JOIN session_participants sp ON s.id = sp.session_id
        WHERE 1=1
      `;
      
      const params = [];
      let paramCount = 1;
      
      if (trainer_id) {
        query += ` AND s.trainer_id = $${paramCount}`;
        params.push(trainer_id);
        paramCount++;
      }
      
      if (status) {
        query += ` AND s.status = $${paramCount}`;
        params.push(status);
        paramCount++;
      }
      
      if (session_type) {
        query += ` AND s.session_type = $${paramCount}`;
        params.push(session_type);
        paramCount++;
      }
      
      if (start_date) {
        query += ` AND s.start_time >= $${paramCount}`;
        params.push(start_date);
        paramCount++;
      }
      
      if (end_date) {
        query += ` AND s.end_time <= $${paramCount}`;
        params.push(end_date);
        paramCount++;
      }
      
      if (client_id) {
        query += ` AND s.id IN (SELECT session_id FROM session_participants WHERE client_id = $${paramCount})`;
        params.push(client_id);
        paramCount++;
      }
      
      query += ` GROUP BY s.id, u.id ORDER BY s.start_time ASC`;
      
      const result = await db.query(query, params);
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/sessions/:id - Get session details
 */
router.get(
  '/:id',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      
      const result = await db.query(
        `SELECT s.*, 
                u.first_name as trainer_first_name, 
                u.last_name as trainer_last_name,
                p.name as program_name,
                COUNT(sp.id) as participant_count
         FROM sessions s
         JOIN users u ON s.trainer_id = u.id
         LEFT JOIN programs p ON s.program_id = p.id
         LEFT JOIN session_participants sp ON s.id = sp.session_id
         WHERE s.id = $1
         GROUP BY s.id, u.id, p.id`,
        [id]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      const session = result.rows[0];
      
      // Get all participants
      const participantsResult = await db.query(
        `SELECT sp.*, u.first_name, u.last_name, u.email
         FROM session_participants sp
         JOIN users u ON sp.client_id = u.id
         WHERE sp.session_id = $1
         ORDER BY sp.created_at ASC`,
        [id]
      );
      
      session.participants = participantsResult.rows;
      
      res.json(session);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/sessions - Create new session
 */
router.post(
  '/',
  [
    body('session_type').isIn(['1:1', 'small_group', 'hybrid']),
    body('start_time').isISO8601(),
    body('end_time').isISO8601(),
    body('location').notEmpty().trim(),
    body('max_capacity').optional().isInt({ min: 1, max: 50 })
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { session_type, start_time, end_time, location, max_capacity, program_id, notes } = req.body;
      const trainer_id = req.user.id;
      
      // Validation
      const startDate = new Date(start_time);
      const endDate = new Date(end_time);
      
      if (startDate >= endDate) {
        return res.status(400).json({ error: 'End time must be after start time' });
      }
      
      if (startDate < new Date()) {
        return res.status(400).json({ error: 'Cannot create sessions in the past' });
      }
      
      // Check for overlapping sessions
      const overlapResult = await db.query(
        `SELECT COUNT(*) as count FROM sessions 
         WHERE trainer_id = $1 
         AND status != 'cancelled'
         AND (
           (start_time, end_time) OVERLAPS ($2::timestamp, $3::timestamp)
         )`,
        [trainer_id, start_time, end_time]
      );
      
      if (overlapResult.rows[0].count > 0) {
        return res.status(400).json({ error: 'Trainer has overlapping session' });
      }
      
      // Verify program exists if provided
      if (program_id) {
        const programResult = await db.query(
          'SELECT id FROM programs WHERE id = $1 AND trainer_id = $2',
          [program_id, trainer_id]
        );
        if (programResult.rows.length === 0) {
          return res.status(404).json({ error: 'Program not found' });
        }
      }
      
      const result = await db.query(
        `INSERT INTO sessions (trainer_id, session_type, start_time, end_time, location, max_capacity, program_id, notes, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'scheduled')
         RETURNING *`,
        [trainer_id, session_type, start_time, end_time, location, max_capacity || null, program_id || null, notes || null]
      );
      
      res.status(201).json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PUT /api/sessions/:id - Update session
 */
router.put(
  '/:id',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { session_type, start_time, end_time, location, max_capacity, notes } = req.body;
      
      // Get existing session
      const sessionResult = await db.query('SELECT * FROM sessions WHERE id = $1', [id]);
      if (sessionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      const session = sessionResult.rows[0];
      
      // Only trainers can edit their own sessions, admins can edit any
      if (req.user.role !== 'admin' && session.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      // Cannot edit completed or cancelled sessions
      if (['completed', 'cancelled'].includes(session.status)) {
        return res.status(400).json({ error: `Cannot edit ${session.status} sessions` });
      }
      
      // Validate time if changing
      if (start_time && end_time) {
        const startDate = new Date(start_time);
        const endDate = new Date(end_time);
        
        if (startDate >= endDate) {
          return res.status(400).json({ error: 'End time must be after start time' });
        }
        
        if (startDate < new Date()) {
          return res.status(400).json({ error: 'Cannot create sessions in the past' });
        }
      }
      
      const updateResult = await db.query(
        `UPDATE sessions 
         SET session_type = COALESCE($2, session_type),
             start_time = COALESCE($3, start_time),
             end_time = COALESCE($4, end_time),
             location = COALESCE($5, location),
             max_capacity = COALESCE($6, max_capacity),
             notes = COALESCE($7, notes),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [id, session_type, start_time, end_time, location, max_capacity, notes]
      );
      
      res.json(updateResult.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/sessions/:id/book - Book a client into session
 */
router.post(
  '/:id/book',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const client_id = req.body.client_id || req.user.id;
      
      // Verify client role
      const userResult = await db.query('SELECT role FROM users WHERE id = $1', [client_id]);
      if (userResult.rows.length === 0 || userResult.rows[0].role !== 'client') {
        return res.status(400).json({ error: 'Invalid client' });
      }
      
      // Get session
      const sessionResult = await db.query(
        'SELECT * FROM sessions WHERE id = $1',
        [id]
      );
      
      if (sessionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      const session = sessionResult.rows[0];
      
      // Check session availability
      if (session.status !== 'scheduled') {
        return res.status(400).json({ error: `Cannot book ${session.status} session` });
      }
      
      // Check capacity
      if (session.max_capacity) {
        const countResult = await db.query(
          'SELECT COUNT(*) as count FROM session_participants WHERE session_id = $1 AND attendance_status != $2',
          [id, 'cancelled']
        );
        if (countResult.rows[0].count >= session.max_capacity) {
          return res.status(400).json({ error: 'Session is full' });
        }
      }
      
      // Check if already booked
      const existingResult = await db.query(
        'SELECT * FROM session_participants WHERE session_id = $1 AND client_id = $2',
        [id, client_id]
      );
      
      if (existingResult.rows.length > 0) {
        return res.status(400).json({ error: 'Client already booked for this session' });
      }
      
      // Book session
      const result = await db.query(
        `INSERT INTO session_participants (session_id, client_id, attendance_status)
         VALUES ($1, $2, 'scheduled')
         RETURNING *`,
        [id, client_id]
      );
      
      res.status(201).json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/sessions/:id/cancel - Cancel session or client's participation
 */
router.post(
  '/:id/cancel',
  [
    param('id').isUUID(),
    body('reason').notEmpty().trim()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { reason, client_id } = req.body;
      
      const sessionResult = await db.query(
        'SELECT * FROM sessions WHERE id = $1',
        [id]
      );
      
      if (sessionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      const session = sessionResult.rows[0];
      
      // Check authorization
      if (req.user.role !== 'admin' && session.trainer_id !== req.user.id && !client_id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      // If cancelling entire session (trainer/admin)
      if (!client_id) {
        if (session.status === 'completed') {
          return res.status(400).json({ error: 'Cannot cancel completed sessions' });
        }
        
        // Calculate hours until session
        const now = new Date();
        const sessionStart = new Date(session.start_time);
        const hoursUntil = (sessionStart - now) / (1000 * 60 * 60);
        
        const result = await db.query(
          `UPDATE sessions 
           SET status = 'cancelled',
               cancellation_reason = $2,
               cancelled_by = $3,
               cancellation_time = CURRENT_TIMESTAMP,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $1
           RETURNING *`,
          [id, reason, req.user.id]
        );
        
        // Cancel all participants
        await db.query(
          'UPDATE session_participants SET attendance_status = $2, updated_at = CURRENT_TIMESTAMP WHERE session_id = $1',
          [id, 'cancelled']
        );
        
        return res.json({
          session: result.rows[0],
          hoursUntilSession: hoursUntil,
          refundPercentage: hoursUntil >= CANCELLATION_POLICY.hoursMinimum ? 100 : CANCELLATION_POLICY.withinHoursPenalty
        });
      }
      
      // Cancel client's participation
      const participantResult = await db.query(
        'SELECT * FROM session_participants WHERE session_id = $1 AND client_id = $2',
        [id, client_id]
      );
      
      if (participantResult.rows.length === 0) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      
      const booking = participantResult.rows[0];
      
      // Calculate hours and refund
      const now = new Date();
      const sessionStart = new Date(session.start_time);
      const hoursUntil = (sessionStart - now) / (1000 * 60 * 60);
      
      const refundPercentage = hoursUntil >= CANCELLATION_POLICY.hoursMinimum ? 100 : CANCELLATION_POLICY.withinHoursPenalty;
      
      const updateResult = await db.query(
        `UPDATE session_participants 
         SET attendance_status = 'cancelled',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [booking.id]
      );
      
      res.json({
        booking: updateResult.rows[0],
        hoursUntilSession: hoursUntil,
        refundPercentage
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/sessions/:id/complete - Mark session as completed and deduct from packages
 */
router.post(
  '/:id/complete',
  [
    param('id').isUUID(),
    body('attendance_data').optional().isObject()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { attendance_data } = req.body;
      
      const sessionResult = await db.query(
        'SELECT * FROM sessions WHERE id = $1',
        [id]
      );
      
      if (sessionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      const session = sessionResult.rows[0];
      
      // Authorization - only trainer or admin
      if (req.user.role !== 'admin' && session.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      // Only scheduled sessions can be completed
      if (session.status !== 'scheduled') {
        return res.status(400).json({ error: `Cannot complete ${session.status} sessions` });
      }
      
      // Get all participants
      const participantsResult = await db.query(
        `SELECT sp.id, sp.client_id, sp.attendance_status
         FROM session_participants sp
         WHERE sp.session_id = $1`,
        [id]
      );
      
      const participants = participantsResult.rows;
      
      // Update session status
      const completedSessionResult = await db.query(
        `UPDATE sessions 
         SET status = 'completed', 
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [id]
      );
      
      const completedSession = completedSessionResult.rows[0];
      
      // Process each participant
      const deductionResults = [];
      
      for (const participant of participants) {
        const isNoShow = attendance_data && attendance_data[participant.client_id] === 'no_show';
        
        // Update attendance status
        await db.query(
          `UPDATE session_participants 
           SET attendance_status = $2
           WHERE id = $1`,
          [participant.id, isNoShow ? 'no_show' : 'attended']
        );
        
        // Find active subscription for this client and deduct session
        const subResult = await db.query(
          `SELECT ps.id, ps.remaining_sessions
           FROM package_subscriptions ps
           WHERE ps.client_id = $1 AND ps.status = 'active' AND ps.end_date > CURRENT_TIMESTAMP
           ORDER BY ps.created_at DESC
           LIMIT 1`,
          [participant.client_id]
        );
        
        if (subResult.rows.length > 0) {
          const subscription = subResult.rows[0];
          
          // Deduct session via payment_sessions table
          await db.query(
            `INSERT INTO payment_sessions (subscription_id, session_id, sessions_used, is_no_show)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT DO NOTHING`,
            [subscription.id, id, isNoShow ? 0 : 1, isNoShow]
          );
          
          // Update remaining sessions if not no-show
          if (!isNoShow) {
            await db.query(
              `UPDATE package_subscriptions 
               SET remaining_sessions = GREATEST(0, remaining_sessions - 1)
               WHERE id = $1`,
              [subscription.id]
            );
          }
          
          deductionResults.push({
            client_id: participant.client_id,
            subscription_id: subscription.id,
            is_no_show: isNoShow,
            remaining_sessions: subscription.remaining_sessions - (isNoShow ? 0 : 1)
          });
        }
      }
      
      res.json({
        session: completedSession,
        participants_processed: participants.length,
        deductions: deductionResults
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/sessions/:id/reschedule - Reschedule session
 */
router.post(
  '/:id/reschedule',
  [
    param('id').isUUID(),
    body('new_start_time').isISO8601(),
    body('new_end_time').isISO8601()
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { new_start_time, new_end_time, reason } = req.body;
      
      const sessionResult = await db.query(
        'SELECT * FROM sessions WHERE id = $1',
        [id]
      );
      
      if (sessionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      const session = sessionResult.rows[0];
      
      // Authorization check
      if (req.user.role !== 'admin' && session.trainer_id !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      
      // Cannot reschedule completed or cancelled sessions
      if (['completed', 'cancelled'].includes(session.status)) {
        return res.status(400).json({ error: `Cannot reschedule ${session.status} sessions` });
      }
      
      // Validate new times
      const newStart = new Date(new_start_time);
      const newEnd = new Date(new_end_time);
      
      if (newStart >= newEnd) {
        return res.status(400).json({ error: 'End time must be after start time' });
      }
      
      if (newStart < new Date()) {
        return res.status(400).json({ error: 'Cannot reschedule to past' });
      }
      
      // Check for conflicts
      const overlapResult = await db.query(
        `SELECT COUNT(*) as count FROM sessions 
         WHERE trainer_id = $1 
         AND id != $4
         AND status != 'cancelled'
         AND (
           (start_time, end_time) OVERLAPS ($2::timestamp, $3::timestamp)
         )`,
        [session.trainer_id, new_start_time, new_end_time, id]
      );
      
      if (overlapResult.rows[0].count > 0) {
        return res.status(400).json({ error: 'Trainer has overlapping session at new time' });
      }
      
      // Create new session and mark old one as rescheduled
      const newSessionResult = await db.query(
        `INSERT INTO sessions (trainer_id, session_type, start_time, end_time, location, max_capacity, program_id, notes, status, rescheduled_from)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'scheduled', $9)
         RETURNING *`,
        [
          session.trainer_id,
          session.session_type,
          new_start_time,
          new_end_time,
          session.location,
          session.max_capacity,
          session.program_id,
          session.notes,
          id
        ]
      );
      
      const newSession = newSessionResult.rows[0];
      
      // Mark old session as rescheduled
      await db.query(
        `UPDATE sessions 
         SET status = 'rescheduled',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [id]
      );
      
      // Migrate participants to new session
      await db.query(
        `INSERT INTO session_participants (session_id, client_id, attendance_status)
         SELECT $1, client_id, 'scheduled'
         FROM session_participants
         WHERE session_id = $2`,
        [newSession.id, id]
      );
      
      res.json({
        original_session: id,
        new_session: newSession
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /api/sessions/:id - Delete session (admin only)
 */
router.delete(
  '/:id',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Only admins can delete sessions' });
      }
      
      const { id } = req.params;
      
      const result = await db.query(
        'DELETE FROM sessions WHERE id = $1 RETURNING *',
        [id]
      );
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      res.json({ message: 'Session deleted', session: result.rows[0] });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/sessions/:id/availability - Get trainer availability for rescheduling
 */
router.get(
  '/:id/availability',
  [param('id').isUUID()],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { date } = req.query;
      
      const sessionResult = await db.query(
        'SELECT * FROM sessions WHERE id = $1',
        [id]
      );
      
      if (sessionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      const session = sessionResult.rows[0];
      
      // Get all sessions for that trainer on the requested date
      const allSessionsResult = await db.query(
        `SELECT start_time, end_time FROM sessions
         WHERE trainer_id = $1
         AND DATE(start_time) = DATE($2::timestamp)
         AND id != $3
         AND status != 'cancelled'
         ORDER BY start_time ASC`,
        [session.trainer_id, date || new Date().toISOString(), id]
      );
      
      const duration = (new Date(session.end_time) - new Date(session.start_time)) / (1000 * 60); // minutes
      const bookedSlots = allSessionsResult.rows;
      
      // Generate available time slots (30-minute intervals between 6 AM and 8 PM)
      const availableSlots = [];
      const dayStart = new Date(date || new Date().toISOString());
      dayStart.setHours(6, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(20, 0, 0, 0);
      
      let currentSlot = new Date(dayStart);
      
      while (currentSlot < dayEnd) {
        const slotEnd = new Date(currentSlot);
        slotEnd.setMinutes(slotEnd.getMinutes() + duration);
        
        // Check if slot is available
        const isBooked = bookedSlots.some(slot => {
          const slotStart = new Date(slot.start_time);
          const slotEndTime = new Date(slot.end_time);
          return (currentSlot < slotEndTime && slotEnd > slotStart);
        });
        
        if (!isBooked) {
          availableSlots.push({
            start: new Date(currentSlot),
            end: new Date(slotEnd)
          });
        }
        
        currentSlot.setMinutes(currentSlot.getMinutes() + 30);
      }
      
      res.json(availableSlots);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
