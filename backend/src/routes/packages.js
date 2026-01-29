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

// Get all packages (browsable)
router.get(
  '/',
  [
    query('trainer_id').optional().isUUID().withMessage('Invalid trainer ID'),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { trainer_id, limit = 20, offset = 0 } = req.query;

    try {
      let queryStr = `
        SELECT p.id, p.trainer_id, p.name, p.description, p.session_count, 
               p.price, p.duration_days, p.is_recurring, p.is_active, 
               p.created_at, u.first_name, u.last_name
        FROM packages p
        JOIN users u ON p.trainer_id = u.id
        WHERE p.is_active = true
      `;

      const params = [];

      if (trainer_id) {
        queryStr += ` AND p.trainer_id = $${params.length + 1}`;
        params.push(trainer_id);
      }

      queryStr += ` ORDER BY p.created_at DESC LIMIT $${params.length + 1} OFFSET $${
        params.length + 2
      }`;
      params.push(limit, offset);

      const result = await db.query(queryStr, params);

      // Get count
      let countQuery = 'SELECT COUNT(*) as total FROM packages WHERE is_active = true';
      const countParams = [];
      if (trainer_id) {
        countQuery += ` AND trainer_id = $${countParams.length + 1}`;
        countParams.push(trainer_id);
      }

      const countResult = await db.query(countQuery, countParams);
      const total = countResult.rows[0].total;

      res.json({
        packages: result.rows,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total,
        },
      });
    } catch (error) {
      console.error('Error fetching packages:', error);
      res.status(500).json({ error: 'Failed to fetch packages' });
    }
  }
);

// Get package by ID
router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid package ID')],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      const result = await db.query(
        `SELECT p.id, p.trainer_id, p.name, p.description, p.session_count,
                p.price, p.duration_days, p.is_recurring, p.is_active, p.created_at,
                u.first_name as trainer_first_name, u.last_name as trainer_last_name
         FROM packages p
         JOIN users u ON p.trainer_id = u.id
         WHERE p.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Package not found' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error fetching package:', error);
      res.status(500).json({ error: 'Failed to fetch package' });
    }
  }
);

// Create package (trainer only)
router.post(
  '/',
  [
    body('name')
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 3, max: 255 })
      .withMessage('Name must be 3-255 characters'),
    body('description').optional().isString().trim(),
    body('session_count')
      .isInt({ min: 1 })
      .withMessage('Session count must be at least 1'),
    body('price')
      .isFloat({ min: 0.01 })
      .withMessage('Price must be greater than 0'),
    body('duration_days')
      .isInt({ min: 1, max: 365 })
      .withMessage('Duration must be 1-365 days'),
    body('is_recurring').optional().isBoolean(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    // Check authorization - only trainers and admins can create
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can create packages' });
    }

    const trainer_id = req.user.id;
    const {
      name,
      description,
      session_count,
      price,
      duration_days,
      is_recurring = false,
    } = req.body;

    try {
      const result = await db.query(
        `INSERT INTO packages (trainer_id, name, description, session_count, price, duration_days, is_recurring, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, true)
         RETURNING id, trainer_id, name, description, session_count, price, duration_days, is_recurring, created_at`,
        [trainer_id, name, description || null, session_count, price, duration_days, is_recurring]
      );

      const pkg = result.rows[0];

      // Log audit
      await db.query(
        `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          trainer_id,
          'PACKAGE_CREATED',
          'package',
          pkg.id,
          JSON.stringify({ name, session_count, price }),
        ]
      );

      res.status(201).json(pkg);
    } catch (error) {
      console.error('Error creating package:', error);
      res.status(500).json({ error: 'Failed to create package' });
    }
  }
);

// Update package (trainer/admin only)
router.put(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid package ID'),
    body('name').optional().isString().trim().isLength({ min: 3, max: 255 }),
    body('description').optional().isString().trim(),
    body('session_count').optional().isInt({ min: 1 }),
    body('price').optional().isFloat({ min: 0.01 }),
    body('duration_days').optional().isInt({ min: 1, max: 365 }),
    body('is_active').optional().isBoolean(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const user_id = req.user.id;

    try {
      // Verify package exists and user is owner or admin
      const pkgResult = await db.query(
        `SELECT trainer_id FROM packages WHERE id = $1`,
        [id]
      );

      if (pkgResult.rows.length === 0) {
        return res.status(404).json({ error: 'Package not found' });
      }

      const pkg = pkgResult.rows[0];

      if (pkg.trainer_id !== user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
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
      if (req.body.description) {
        updates.push(`description = $${paramIndex}`);
        values.push(req.body.description);
        paramIndex++;
      }
      if (req.body.session_count) {
        updates.push(`session_count = $${paramIndex}`);
        values.push(req.body.session_count);
        paramIndex++;
      }
      if (req.body.price) {
        updates.push(`price = $${paramIndex}`);
        values.push(req.body.price);
        paramIndex++;
      }
      if (req.body.duration_days) {
        updates.push(`duration_days = $${paramIndex}`);
        values.push(req.body.duration_days);
        paramIndex++;
      }
      if (typeof req.body.is_active === 'boolean') {
        updates.push(`is_active = $${paramIndex}`);
        values.push(req.body.is_active);
        paramIndex++;
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      const updateResult = await db.query(
        `UPDATE packages SET ${updates.join(', ')} WHERE id = $1 RETURNING id, name, price, session_count, is_active`,
        values
      );

      res.json(updateResult.rows[0]);
    } catch (error) {
      console.error('Error updating package:', error);
      res.status(500).json({ error: 'Failed to update package' });
    }
  }
);

// Delete package (trainer/admin only)
router.delete(
  '/:id',
  [param('id').isUUID().withMessage('Invalid package ID')],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const user_id = req.user.id;

    try {
      const pkgResult = await db.query(
        `SELECT trainer_id FROM packages WHERE id = $1`,
        [id]
      );

      if (pkgResult.rows.length === 0) {
        return res.status(404).json({ error: 'Package not found' });
      }

      const pkg = pkgResult.rows[0];

      if (pkg.trainer_id !== user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      // Instead of deleting, mark as inactive
      await db.query(`UPDATE packages SET is_active = false WHERE id = $1`, [id]);

      res.json({ message: 'Package deleted successfully' });
    } catch (error) {
      console.error('Error deleting package:', error);
      res.status(500).json({ error: 'Failed to delete package' });
    }
  }
);

// Purchase/subscribe to package (client)
router.post(
  '/:id/purchase',
  [
    param('id').isUUID().withMessage('Invalid package ID'),
    body('auto_renew').optional().isBoolean(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id: package_id } = req.params;
    const { auto_renew = false } = req.body;
    const client_id = req.user.id;

    try {
      // Verify package exists
      const pkgResult = await db.query(
        `SELECT id, session_count, price, duration_days, is_active FROM packages WHERE id = $1`,
        [package_id]
      );

      if (pkgResult.rows.length === 0) {
        return res.status(404).json({ error: 'Package not found' });
      }

      const pkg = pkgResult.rows[0];

      if (!pkg.is_active) {
        return res.status(400).json({ error: 'Package is no longer available' });
      }

      // Check if client already has active subscription to this package
      const existingResult = await db.query(
        `SELECT id FROM package_subscriptions 
         WHERE client_id = $1 AND package_id = $2 AND status = 'active'`,
        [client_id, package_id]
      );

      if (existingResult.rows.length > 0) {
        return res.status(400).json({
          error: 'You already have an active subscription to this package',
        });
      }

      // Create subscription with 'pending' status (waiting for payment)
      const start_date = new Date();
      const end_date = new Date();
      end_date.setDate(end_date.getDate() + pkg.duration_days);

      const subResult = await db.query(
        `INSERT INTO package_subscriptions 
         (client_id, package_id, start_date, end_date, initial_sessions, remaining_sessions, status, auto_renew)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, start_date, end_date, remaining_sessions, status`,
        [
          client_id,
          package_id,
          start_date,
          end_date,
          pkg.session_count,
          pkg.session_count,
          'pending',
          auto_renew,
        ]
      );

      const subscription = subResult.rows[0];

      res.status(201).json({
        message: 'Subscription created. Waiting for payment confirmation.',
        subscription: {
          id: subscription.id,
          status: subscription.status,
          start_date: subscription.start_date,
          end_date: subscription.end_date,
          remaining_sessions: subscription.remaining_sessions,
          price: pkg.price,
          next_step: 'Please confirm payment at /payments/confirm',
        },
      });
    } catch (error) {
      console.error('Error purchasing package:', error);
      res.status(500).json({ error: 'Failed to purchase package' });
    }
  }
);

// Get client's active subscriptions
router.get(
  '/my-subscriptions',
  [
    query('status')
      .optional()
      .isIn(['active', 'expired', 'completed', 'cancelled'])
      .withMessage('Invalid status'),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const client_id = req.user.id;
    const { status } = req.query;

    try {
      let queryStr = `
        SELECT ps.id, ps.package_id, ps.start_date, ps.end_date, 
               ps.initial_sessions, ps.remaining_sessions, ps.status, ps.auto_renew,
               p.name as package_name, p.session_count, p.price, p.duration_days,
               u.first_name as trainer_first_name, u.last_name as trainer_last_name
        FROM package_subscriptions ps
        JOIN packages p ON ps.package_id = p.id
        JOIN users u ON p.trainer_id = u.id
        WHERE ps.client_id = $1
      `;

      const params = [client_id];

      if (status) {
        queryStr += ` AND ps.status = $2`;
        params.push(status);
      }

      queryStr += ` ORDER BY ps.created_at DESC`;

      const result = await db.query(queryStr, params);

      res.json({
        subscriptions: result.rows,
        total: result.rows.length,
      });
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      res.status(500).json({ error: 'Failed to fetch subscriptions' });
    }
  }
);

// Get subscription details
router.get(
  '/subscription/:id',
  [param('id').isUUID().withMessage('Invalid subscription ID')],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const user_id = req.user.id;

    try {
      const result = await db.query(
        `SELECT ps.id, ps.client_id, ps.package_id, ps.start_date, ps.end_date,
                ps.initial_sessions, ps.remaining_sessions, ps.status, ps.auto_renew,
                p.name as package_name, p.session_count, p.price,
                u.first_name as trainer_first_name, u.last_name as trainer_last_name
         FROM package_subscriptions ps
         JOIN packages p ON ps.package_id = p.id
         JOIN users u ON p.trainer_id = u.id
         WHERE ps.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Subscription not found' });
      }

      const subscription = result.rows[0];

      // Check authorization - client can see own, admin can see all
      if (subscription.client_id !== user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      // Get associated sessions
      const sessionsResult = await db.query(
        `SELECT s.id, s.start_time, s.end_time, s.location, s.status,
                u.first_name, u.last_name
         FROM payment_sessions ps
         JOIN sessions s ON ps.session_id = s.id
         JOIN users u ON s.trainer_id = u.id
         WHERE ps.subscription_id = $1
         ORDER BY s.start_time DESC`,
        [id]
      );

      res.json({
        ...subscription,
        sessions_used: sessionsResult.rows.length,
        sessions: sessionsResult.rows,
      });
    } catch (error) {
      console.error('Error fetching subscription:', error);
      res.status(500).json({ error: 'Failed to fetch subscription' });
    }
  }
);

// Deduct session from package (called when session completes)
router.post(
  '/subscription/:subscription_id/deduct-session',
  [
    param('subscription_id').isUUID().withMessage('Invalid subscription ID'),
    body('session_id').isUUID().withMessage('Invalid session ID'),
    body('is_no_show').optional().isBoolean(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { subscription_id } = req.params;
    const { session_id, is_no_show = false } = req.body;

    try {
      // Get subscription
      const subResult = await db.query(
        `SELECT id, client_id, remaining_sessions, end_date, status FROM package_subscriptions WHERE id = $1`,
        [subscription_id]
      );

      if (subResult.rows.length === 0) {
        return res.status(404).json({ error: 'Subscription not found' });
      }

      const subscription = subResult.rows[0];

      // Check if expired
      if (new Date(subscription.end_date) < new Date()) {
        return res.status(400).json({
          error: 'Subscription has expired',
          end_date: subscription.end_date,
        });
      }

      // Check if already deducted for this session
      const existingResult = await db.query(
        `SELECT id FROM payment_sessions 
         WHERE subscription_id = $1 AND session_id = $2`,
        [subscription_id, session_id]
      );

      if (existingResult.rows.length > 0) {
        return res.status(400).json({
          error: 'Session already deducted from this subscription',
        });
      }

      // If no_show, don't deduct session
      const sessionsToDeduct = is_no_show ? 0 : 1;

      // Create payment session record
      const psResult = await db.query(
        `INSERT INTO payment_sessions (subscription_id, session_id, sessions_used, is_no_show)
         VALUES ($1, $2, $3, $4)
         RETURNING id, deducted_at`,
        [subscription_id, session_id, sessionsToDeduct, is_no_show]
      );

      // Update remaining sessions
      if (!is_no_show) {
        await db.query(
          `UPDATE package_subscriptions SET remaining_sessions = remaining_sessions - $1 WHERE id = $2`,
          [sessionsToDeduct, subscription_id]
        );
      }

      res.json({
        message: is_no_show
          ? 'Session marked as no-show. No sessions deducted.'
          : 'Session deducted from package',
        payment_session: psResult.rows[0],
        remaining_sessions: subscription.remaining_sessions - sessionsToDeduct,
      });
    } catch (error) {
      console.error('Error deducting session:', error);
      res.status(500).json({ error: 'Failed to deduct session' });
    }
  }
);

// Check package expiration (utility endpoint)
router.post(
  '/subscription/:id/check-expiration',
  [param('id').isUUID().withMessage('Invalid subscription ID')],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;

    try {
      const result = await db.query(
        `SELECT id, status, end_date, remaining_sessions FROM package_subscriptions WHERE id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Subscription not found' });
      }

      const subscription = result.rows[0];
      const now = new Date();
      const endDate = new Date(subscription.end_date);
      const isExpired = endDate < now;

      if (isExpired && subscription.status === 'active') {
        // Mark as expired
        await db.query(`UPDATE package_subscriptions SET status = $1 WHERE id = $2`, [
          'expired',
          id,
        ]);
      }

      res.json({
        id,
        status: isExpired ? 'expired' : subscription.status,
        end_date: subscription.end_date,
        remaining_sessions: subscription.remaining_sessions,
        is_expired: isExpired,
        days_until_expiration: Math.ceil((endDate - now) / (1000 * 60 * 60 * 24)),
      });
    } catch (error) {
      console.error('Error checking expiration:', error);
      res.status(500).json({ error: 'Failed to check expiration' });
    }
  }
);

module.exports = router;
