const express = require('express');
const router = express.Router();
const db = require('../db/db');

// Get user notifications
router.get('/', async (req, res, next) => {
  try {
    const notifications = await db.any(
      `SELECT * FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.userId]
    );

    res.json(notifications);
  } catch (error) {
    next(error);
  }
});

// Mark notification as read
router.put('/:id/read', async (req, res, next) => {
  try {
    const notification = await db.oneOrNone(
      `UPDATE notifications
       SET is_read = true
       WHERE id = $1
       RETURNING *`,
      [req.params.id]
    );

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json(notification);
  } catch (error) {
    next(error);
  }
});

// Delete notification
router.delete('/:id', async (req, res, next) => {
  try {
    await db.query('DELETE FROM notifications WHERE id = $1', [req.params.id]);
    res.json({ message: 'Notification deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
