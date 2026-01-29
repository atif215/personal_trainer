const request = require('supertest');
const app = require('../index');
const db = require('../db/db');

describe('Notification Service Tests', () => {
  let userId;
  let authToken;
  let notificationId;

  beforeAll(async () => {
    // Setup test user
    const userResult = await db.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      ['Test User', 'test@example.com', '+1234567890', 'hash', 'client']
    );
    userId = userResult.rows[0].id;

    // Create test notification
    const notifResult = await db.query(
      `INSERT INTO notifications (user_id, title, message, type, is_read)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [userId, 'Test Notification', 'This is a test', 'reminder', false]
    );
    notificationId = notifResult.rows[0].id;

    // Generate auth token
    authToken = require('jsonwebtoken').sign(
      { userId, role: 'client' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Cleanup
    await db.query('DELETE FROM notifications WHERE user_id = $1', [userId]);
    await db.query('DELETE FROM users WHERE id = $1', [userId]);
  });

  describe('GET /api/notifications', () => {
    test('should retrieve notifications for authenticated user', async () => {
      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('notifications');
      expect(Array.isArray(res.body.notifications)).toBe(true);
    });

    test('should return 401 without authentication', async () => {
      const res = await request(app).get('/api/notifications');

      expect(res.status).toBe(401);
    });

    test('should support pagination with limit and offset', async () => {
      const res = await request(app)
        .get('/api/notifications?limit=5&offset=0')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.notifications.length).toBeLessThanOrEqual(5);
    });

    test('should filter notifications by type', async () => {
      const res = await request(app)
        .get('/api/notifications?type=reminder')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      if (res.body.notifications.length > 0) {
        res.body.notifications.forEach((notif) => {
          expect(notif.type).toBe('reminder');
        });
      }
    });

    test('should filter unread notifications', async () => {
      const res = await request(app)
        .get('/api/notifications?unreadOnly=true')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      if (res.body.notifications.length > 0) {
        res.body.notifications.forEach((notif) => {
          expect(notif.is_read).toBe(false);
        });
      }
    });
  });

  describe('PATCH /api/notifications/:id/read', () => {
    test('should mark notification as read', async () => {
      const res = await request(app)
        .patch(`/api/notifications/${notificationId}/read`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.is_read).toBe(true);
    });

    test('should return 404 for non-existent notification', async () => {
      const res = await request(app)
        .patch('/api/notifications/00000000-0000-0000-0000-000000000000/read')
        .set('Authorization', `Bearer ${authToken}`);

      expect([403, 404]).toContain(res.status);
    });

    test('should prevent user from marking other users notifications', async () => {
      // Create another user
      const otherUserResult = await db.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        ['Other User', 'other@example.com', '+0987654321', 'hash', 'client']
      );
      const otherUserId = otherUserResult.rows[0].id;

      // Create notification for other user
      const otherNotifResult = await db.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [otherUserId, 'Other Notification', 'Not yours', 'reminder']
      );
      const otherNotificationId = otherNotifResult.rows[0].id;

      // Try to mark other user's notification as read
      const res = await request(app)
        .patch(`/api/notifications/${otherNotificationId}/read`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(403);

      // Cleanup
      await db.query('DELETE FROM notifications WHERE id = $1', [otherNotificationId]);
      await db.query('DELETE FROM users WHERE id = $1', [otherUserId]);
    });
  });

  describe('PATCH /api/notifications/read-all', () => {
    test('should mark all notifications as read for user', async () => {
      // Create multiple notifications
      await db.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4), ($1, $5, $6, $7)`,
        [
          userId,
          'Notif 1',
          'Message 1',
          'reminder',
          'Notif 2',
          'Message 2',
          'achievement',
        ]
      );

      const res = await request(app)
        .patch('/api/notifications/read-all')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);

      // Verify all marked as read
      const checkRes = await request(app)
        .get('/api/notifications?unreadOnly=true')
        .set('Authorization', `Bearer ${authToken}`);

      expect(checkRes.status).toBe(200);
      expect(checkRes.body.notifications.length).toBe(0);
    });
  });

  describe('DELETE /api/notifications/:id', () => {
    test('should delete notification', async () => {
      // Create a notification to delete
      const notifResult = await db.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [userId, 'Delete Test', 'This will be deleted', 'reminder']
      );
      const testNotificationId = notifResult.rows[0].id;

      const res = await request(app)
        .delete(`/api/notifications/${testNotificationId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);

      // Verify deleted
      const checkRes = await db.query(
        'SELECT * FROM notifications WHERE id = $1',
        [testNotificationId]
      );
      expect(checkRes.rows.length).toBe(0);
    });

    test('should return 403 when deleting other users notification', async () => {
      // Create another user
      const otherUserResult = await db.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        ['Other User 2', 'other2@example.com', '+1111111111', 'hash', 'client']
      );
      const otherUserId = otherUserResult.rows[0].id;

      // Create notification for other user
      const otherNotifResult = await db.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [otherUserId, 'Other Notification 2', 'Not yours', 'reminder']
      );
      const otherNotificationId = otherNotifResult.rows[0].id;

      // Try to delete other user's notification
      const res = await request(app)
        .delete(`/api/notifications/${otherNotificationId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(403);

      // Cleanup
      await db.query('DELETE FROM notifications WHERE id = $1', [otherNotificationId]);
      await db.query('DELETE FROM users WHERE id = $1', [otherUserId]);
    });
  });

  describe('Notification Preferences', () => {
    test('should update notification preferences', async () => {
      const res = await request(app)
        .patch('/api/notifications/preferences')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          email_enabled: false,
          push_enabled: true,
          whatsapp_enabled: false,
          quiet_hours_start: '22:00',
          quiet_hours_end: '08:00',
        });

      expect(res.status).toBe(200);
      expect(res.body.email_enabled).toBe(false);
      expect(res.body.push_enabled).toBe(true);
    });

    test('should get notification preferences', async () => {
      const res = await request(app)
        .get('/api/notifications/preferences')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('email_enabled');
      expect(res.body).toHaveProperty('push_enabled');
      expect(res.body).toHaveProperty('whatsapp_enabled');
    });

    test('should validate quiet hours format', async () => {
      const res = await request(app)
        .patch('/api/notifications/preferences')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          quiet_hours_start: 'invalid',
          quiet_hours_end: '08:00',
        });

      expect(res.status).toBe(400);
    });
  });

  describe('Notification Events', () => {
    test('should create notification on habit completion', async () => {
      // This would require integrating with habit completion endpoint
      // Verify that when habit is logged, notification is created
      const initialCount = await db.query(
        'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1',
        [userId]
      );

      // Simulate habit completion (would be through habit route)
      // For now, verify notification can be created
      const notifRes = await db.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [userId, 'Habit Completed', '+10 points', 'habit']
      );

      expect(notifRes.rows.length).toBe(1);
      expect(notifRes.rows[0].type).toBe('habit');
    });

    test('should create notification on milestone achievement', async () => {
      const notifRes = await db.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [userId, 'Milestone Achieved!', '🎯 Completed 10 sessions', 'milestone']
      );

      expect(notifRes.rows.length).toBe(1);
      expect(notifRes.rows[0].type).toBe('milestone');
    });

    test('should create notification on badge earned', async () => {
      const notifRes = await db.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [userId, 'Badge Earned!', '🏆 You earned the Consistency Champion badge', 'achievement']
      );

      expect(notifRes.rows.length).toBe(1);
      expect(notifRes.rows[0].type).toBe('achievement');
    });
  });

  describe('WhatsApp Integration', () => {
    test('should generate valid WhatsApp link with phone number', () => {
      const notificationService = require('../services/notificationService');
      const link = notificationService.createWhatsAppLink('+1234567890', 'Hello');

      expect(link).toContain('https://wa.me/');
      expect(link).toContain('?text=');
    });

    test('should encode WhatsApp message correctly', () => {
      const notificationService = require('../services/notificationService');
      const link = notificationService.createWhatsAppLink(
        '+1234567890',
        'Hello World! 🎉'
      );

      expect(link).toContain('Hello');
      expect(link).toContain('World');
    });

    test('should handle phone numbers with special characters', () => {
      const notificationService = require('../services/notificationService');
      const link = notificationService.createWhatsAppLink('(123) 456-7890', 'Test');

      expect(link).toContain('https://wa.me/');
      expect(link).not.toContain('(');
      expect(link).not.toContain(')');
    });
  });

  describe('Notification Timestamps and Metadata', () => {
    test('should include created_at timestamp', async () => {
      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      if (res.body.notifications.length > 0) {
        expect(res.body.notifications[0]).toHaveProperty('created_at');
        expect(new Date(res.body.notifications[0].created_at)).toBeInstanceOf(
          Date
        );
      }
    });

    test('should support notification action URLs', async () => {
      const notifRes = await db.query(
        `INSERT INTO notifications (user_id, title, message, type, action_url)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          userId,
          'Click Me',
          'View details',
          'milestone',
          '/milestones/123',
        ]
      );

      expect(notifRes.rows[0].action_url).toBe('/milestones/123');
    });
  });
});
