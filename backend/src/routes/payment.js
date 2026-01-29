const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
const db = require('../db/db');
const router = express.Router();

// Helper to generate confirmation code
const generateConfirmationCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 12; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Helper to handle validation errors
const handleValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  return null;
};

// Confirm offline payment
router.post(
  '/confirm',
  [
    body('subscription_id')
      .isUUID()
      .withMessage('Invalid subscription ID'),
    body('amount')
      .isFloat({ min: 0.01 })
      .withMessage('Amount must be a positive number'),
    body('payment_method')
      .isIn(['card', 'bank_transfer', 'cash', 'other'])
      .withMessage('Invalid payment method'),
    body('notes').optional().isString(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { subscription_id, amount, payment_method, notes } = req.body;
    const client_id = req.user.id;

    try {
      // Verify subscription exists and belongs to client
      const subscriptionResult = await db.query(
        `SELECT ps.id, ps.package_id, p.trainer_id, p.price, ps.status 
         FROM package_subscriptions ps
         JOIN packages p ON ps.package_id = p.id
         WHERE ps.id = $1 AND ps.client_id = $2`,
        [subscription_id, client_id]
      );

      if (subscriptionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Subscription not found' });
      }

      const subscription = subscriptionResult.rows[0];

      // Verify amount matches subscription price
      if (parseFloat(amount) !== parseFloat(subscription.price)) {
        return res.status(400).json({
          error: 'Payment amount does not match subscription price',
          expected: subscription.price,
          provided: amount,
        });
      }

      // Create payment with confirmation code
      const confirmationCode = generateConfirmationCode();
      const paymentResult = await db.query(
        `INSERT INTO payments (client_id, subscription_id, package_id, amount, payment_method, status, confirmation_code, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, confirmation_code, amount, status, created_at`,
        [
          client_id,
          subscription_id,
          subscription.package_id,
          amount,
          payment_method,
          'completed',
          confirmationCode,
          notes || null,
        ]
      );

      const payment = paymentResult.rows[0];

      // Update subscription status to active if it was pending
      if (subscription.status === 'pending') {
        await db.query(
          `UPDATE package_subscriptions SET status = $1 WHERE id = $2`,
          ['active', subscription_id]
        );
      }

      // Log audit
      await db.query(
        `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          client_id,
          'PAYMENT_CONFIRMED',
          'payment',
          payment.id,
          JSON.stringify({
            subscription_id,
            amount,
            payment_method,
            confirmation_code: confirmationCode,
          }),
        ]
      );

      res.status(201).json({
        message: 'Payment confirmed successfully',
        payment: {
          id: payment.id,
          amount: payment.amount,
          status: payment.status,
          confirmation_code: payment.confirmation_code,
          created_at: payment.created_at,
        },
      });
    } catch (error) {
      console.error('Error confirming payment:', error);
      res.status(500).json({ error: 'Failed to confirm payment' });
    }
  }
);

// Get payment history for client
router.get(
  '/',
  [
    query('status')
      .optional()
      .isIn(['pending', 'completed', 'failed', 'refunded'])
      .withMessage('Invalid status'),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const user_id = req.user.id;
    const { status, limit = 20, offset = 0 } = req.query;

    try {
      // Build query based on filters
      let queryStr = `
        SELECT p.id, p.amount, p.currency, p.payment_method, p.status, 
               p.confirmation_code, p.created_at, 
               pk.name as package_name, pk.session_count,
               ps.start_date as subscription_start, ps.end_date as subscription_end
        FROM payments p
        LEFT JOIN packages pk ON p.package_id = pk.id
        LEFT JOIN package_subscriptions ps ON p.subscription_id = ps.id
        WHERE p.client_id = $1
      `;

      const params = [user_id];
      let paramIndex = 2;

      if (status) {
        queryStr += ` AND p.status = $${paramIndex}`;
        params.push(status);
        paramIndex++;
      }

      queryStr += ` ORDER BY p.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await db.query(queryStr, params);

      // Get total count
      let countQuery = 'SELECT COUNT(*) as total FROM payments WHERE client_id = $1';
      const countParams = [user_id];
      if (status) {
        countQuery += ` AND status = $2`;
        countParams.push(status);
      }

      const countResult = await db.query(countQuery, countParams);
      const total = countResult.rows[0].total;

      res.json({
        payments: result.rows,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total,
        },
      });
    } catch (error) {
      console.error('Error fetching payments:', error);
      res.status(500).json({ error: 'Failed to fetch payment history' });
    }
  }
);

// Get payment details
router.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid payment ID')],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const user_id = req.user.id;

    try {
      const result = await db.query(
        `SELECT p.id, p.client_id, p.amount, p.currency, p.payment_method, p.status,
                p.confirmation_code, p.refund_amount, p.refunded_at, p.notes,
                p.created_at, p.updated_at,
                pk.name as package_name, pk.session_count,
                ps.start_date as subscription_start, ps.end_date as subscription_end,
                ps.remaining_sessions
         FROM payments p
         LEFT JOIN packages pk ON p.package_id = pk.id
         LEFT JOIN package_subscriptions ps ON p.subscription_id = ps.id
         WHERE p.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      const payment = result.rows[0];

      // Check authorization - client can see their own, admin can see all
      if (payment.client_id !== user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      res.json(payment);
    } catch (error) {
      console.error('Error fetching payment:', error);
      res.status(500).json({ error: 'Failed to fetch payment' });
    }
  }
);

// Request refund
router.post(
  '/:id/refund',
  [
    param('id').isUUID().withMessage('Invalid payment ID'),
    body('reason').isString().notEmpty().withMessage('Refund reason required'),
    body('refund_amount')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Invalid refund amount'),
  ],
  async (req, res) => {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const { reason, refund_amount } = req.body;
    const user_id = req.user.id;

    try {
      // Get payment details
      const paymentResult = await db.query(
        `SELECT p.id, p.client_id, p.amount, p.status, p.subscription_id,
                ps.remaining_sessions
         FROM payments p
         LEFT JOIN package_subscriptions ps ON p.subscription_id = ps.id
         WHERE p.id = $1`,
        [id]
      );

      if (paymentResult.rows.length === 0) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      const payment = paymentResult.rows[0];

      // Check authorization
      if (payment.client_id !== user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      // Can't refund already refunded payments
      if (payment.status === 'refunded') {
        return res.status(400).json({ error: 'Payment already refunded' });
      }

      // Can't refund failed payments
      if (payment.status === 'failed') {
        return res.status(400).json({ error: 'Cannot refund failed payments' });
      }

      // Calculate refund amount
      const finalRefundAmount = refund_amount || payment.amount;

      if (finalRefundAmount > payment.amount) {
        return res.status(400).json({
          error: 'Refund amount exceeds payment amount',
          max: payment.amount,
          requested: finalRefundAmount,
        });
      }

      // Update payment
      const updateResult = await db.query(
        `UPDATE payments 
         SET status = $1, refund_amount = $2, refunded_at = CURRENT_TIMESTAMP, notes = $3
         WHERE id = $4
         RETURNING id, status, refund_amount, refunded_at`,
        ['refunded', finalRefundAmount, `Refund reason: ${reason}`, id]
      );

      const updatedPayment = updateResult.rows[0];

      // Log audit
      await db.query(
        `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          user_id,
          'PAYMENT_REFUNDED',
          'payment',
          id,
          JSON.stringify({
            refund_amount: finalRefundAmount,
            reason,
            refunded_by: req.user.role === 'admin' ? 'admin' : 'client',
          }),
        ]
      );

      res.json({
        message: 'Refund processed successfully',
        payment: updatedPayment,
      });
    } catch (error) {
      console.error('Error processing refund:', error);
      res.status(500).json({ error: 'Failed to process refund' });
    }
  }
);

// Get payment summary for trainer (revenue)
router.get(
  '/trainer/:trainer_id/summary',
  [param('trainer_id').isUUID().withMessage('Invalid trainer ID')],
  async (req, res) => {
    const { trainer_id } = req.params;
    const user_id = req.user.id;

    try {
      // Check authorization - trainers can only see their own
      if (trainer_id !== user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      const result = await db.query(
        `SELECT 
          COUNT(p.id) as total_payments,
          SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END) as total_revenue,
          SUM(CASE WHEN p.status = 'refunded' THEN p.refund_amount ELSE 0 END) as total_refunded,
          COUNT(CASE WHEN p.status = 'pending' THEN 1 END) as pending_payments,
          COUNT(DISTINCT p.client_id) as unique_clients
         FROM payments p
         JOIN package_subscriptions ps ON p.subscription_id = ps.id
         JOIN packages pk ON ps.package_id = pk.id
         WHERE pk.trainer_id = $1`,
        [trainer_id]
      );

      const summary = result.rows[0];

      res.json({
        trainer_id,
        summary: {
          total_payments: parseInt(summary.total_payments),
          total_revenue: parseFloat(summary.total_revenue) || 0,
          total_refunded: parseFloat(summary.total_refunded) || 0,
          pending_payments: parseInt(summary.pending_payments),
          unique_clients: parseInt(summary.unique_clients),
          net_revenue:
            (parseFloat(summary.total_revenue) || 0) -
            (parseFloat(summary.total_refunded) || 0),
        },
      });
    } catch (error) {
      console.error('Error fetching payment summary:', error);
      res.status(500).json({ error: 'Failed to fetch payment summary' });
    }
  }
);

module.exports = router;
