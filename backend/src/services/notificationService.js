const nodemailer = require('nodemailer');
const db = require('../db/db');

/**
 * Notification Service
 * Handles email, push, and WhatsApp notifications
 */

// Configure email transporter
let emailTransporter;

const initEmailTransporter = () => {
  // Using environment variables for email configuration
  emailTransporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
};

if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
  initEmailTransporter();
}

/**
 * Send email notification
 */
const sendEmailNotification = async (toEmail, subject, htmlContent, textContent) => {
  try {
    if (!emailTransporter) {
      console.warn('Email transporter not configured');
      return { success: false, error: 'Email not configured' };
    }

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: toEmail,
      subject,
      html: htmlContent,
      text: textContent,
    };

    const result = await emailTransporter.sendMail(mailOptions);
    console.log(`Email sent to ${toEmail}:`, result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Create WhatsApp deep link
 */
const createWhatsAppLink = (phoneNumber, message) => {
  // Format phone number (remove spaces, dashes, ensure country code)
  const cleanPhone = phoneNumber.replace(/\D/g, '');
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
};

/**
 * Send push notification (placeholder for real push service)
 */
const sendPushNotification = async (userId, title, message, data = {}) => {
  try {
    // In production, this would integrate with Firebase Cloud Messaging, OneSignal, etc.
    console.log(`Push notification to user ${userId}:`, { title, message, data });

    // For now, just return success
    return { success: true, type: 'push' };
  } catch (error) {
    console.error('Error sending push notification:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Create in-app notification in database
 */
const createNotification = async (userId, title, message, type, actionUrl = null) => {
  try {
    const result = await db.query(
      `INSERT INTO notifications (user_id, title, message, type, action_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, title, message, type, is_read, action_url, created_at`,
      [userId, title, message, type, actionUrl]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

/**
 * Send notification through multiple channels
 */
const sendNotification = async (
  userId,
  title,
  message,
  type,
  options = {}
) => {
  try {
    // Get user email and phone
    const userResult = await db.query(
      `SELECT email, phone_number FROM users WHERE id = $1`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const { email, phone_number } = userResult.rows[0];

    // Get user notification preferences
    const prefResult = await db.query(
      `SELECT * FROM notification_preferences WHERE user_id = $1`,
      [userId]
    );

    const prefs = prefResult.rows[0] || {};

    // Create in-app notification
    const notification = await createNotification(
      userId,
      title,
      message,
      type,
      options.actionUrl || null
    );

    // Send email if enabled
    if (prefs.email_enabled && email) {
      await sendEmailNotification(
        email,
        title,
        `<p>${message}</p>${options.htmlContent || ''}`,
        message
      );
    }

    // Send push notification if enabled
    if (prefs.push_enabled) {
      await sendPushNotification(userId, title, message, options.data);
    }

    // Generate WhatsApp link if enabled
    if (prefs.whatsapp_enabled && phone_number) {
      const whatsappLink = createWhatsAppLink(
        phone_number,
        options.whatsappMessage || message
      );
      notification.whatsappLink = whatsappLink;
    }

    return notification;
  } catch (error) {
    console.error('Error sending notification:', error);
    throw error;
  }
};

/**
 * Send habit reminder
 */
const sendHabitReminder = async (clientId, habitName) => {
  try {
    const message = `Don't forget: Complete your "${habitName}" habit today!`;
    const title = 'Habit Reminder';

    await sendNotification(clientId, title, message, 'habit_reminder', {
      actionUrl: '/habits',
      whatsappMessage: `🎯 ${message}`,
    });
  } catch (error) {
    console.error('Error sending habit reminder:', error);
  }
};

/**
 * Send milestone notification
 */
const sendMilestoneNotification = async (clientId, milestoneName, rewardPoints) => {
  try {
    const message = `🎉 Congratulations! You've reached: ${milestoneName}`;
    const title = 'Milestone Achieved!';

    await sendNotification(clientId, title, message, 'milestone_achieved', {
      actionUrl: '/gamification',
      data: { rewardPoints },
      whatsappMessage: `${message} +${rewardPoints} points!`,
      htmlContent: `<p><strong>You've earned ${rewardPoints} points!</strong></p>`,
    });
  } catch (error) {
    console.error('Error sending milestone notification:', error);
  }
};

/**
 * Send badge earned notification
 */
const sendBadgeNotification = async (clientId, badgeName, description) => {
  try {
    const message = `🏆 New Badge: ${badgeName}`;
    const title = 'Badge Earned!';

    await sendNotification(clientId, title, message, 'badge_earned', {
      actionUrl: '/gamification',
      data: { badgeName },
      whatsappMessage: `${message}\n${description}`,
      htmlContent: `<p>${description}</p>`,
    });
  } catch (error) {
    console.error('Error sending badge notification:', error);
  }
};

/**
 * Send session reminder
 */
const sendSessionReminder = async (clientId, sessionName, sessionTime) => {
  try {
    const message = `📅 Upcoming Session: ${sessionName} at ${sessionTime}`;
    const title = 'Session Reminder';

    await sendNotification(clientId, title, message, 'session_reminder', {
      actionUrl: '/sessions',
      whatsappMessage: `${message}`,
    });
  } catch (error) {
    console.error('Error sending session reminder:', error);
  }
};

/**
 * Send content unlocked notification
 */
const sendContentUnlockedNotification = async (clientId, contentTitle, programName) => {
  try {
    const message = `✅ New Content Available: ${contentTitle} in ${programName}`;
    const title = 'Content Unlocked!';

    await sendNotification(clientId, title, message, 'content_unlocked', {
      actionUrl: '/programs',
      whatsappMessage: `${message}`,
    });
  } catch (error) {
    console.error('Error sending content unlocked notification:', error);
  }
};

/**
 * Mark notification as read
 */
const markNotificationAsRead = async (notificationId, userId) => {
  try {
    const result = await db.query(
      `UPDATE notifications SET is_read = true
       WHERE id = $1 AND user_id = $2
       RETURNING id, is_read, updated_at`,
      [notificationId, userId]
    );

    return result.rows[0] || null;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
};

/**
 * Delete notification
 */
const deleteNotification = async (notificationId, userId) => {
  try {
    const result = await db.query(
      `DELETE FROM notifications
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [notificationId, userId]
    );

    return result.rows.length > 0;
  } catch (error) {
    console.error('Error deleting notification:', error);
    throw error;
  }
};

/**
 * Mark all notifications as read
 */
const markAllNotificationsAsRead = async (userId) => {
  try {
    const result = await db.query(
      `UPDATE notifications SET is_read = true
       WHERE user_id = $1 AND is_read = false
       RETURNING COUNT(*) as updated_count`,
      [userId]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    throw error;
  }
};

/**
 * Get user's notifications
 */
const getUserNotifications = async (userId, limit = 20, offset = 0, filters = {}) => {
  try {
    let query = `SELECT * FROM notifications WHERE user_id = $1`;
    const params = [userId];
    let paramIndex = 2;

    // Apply filters
    if (filters.type) {
      query += ` AND type = $${paramIndex}`;
      params.push(filters.type);
      paramIndex++;
    }

    if (filters.unreadOnly) {
      query += ` AND is_read = false`;
    }

    if (filters.startDate) {
      query += ` AND created_at >= $${paramIndex}`;
      params.push(filters.startDate);
      paramIndex++;
    }

    // Order and pagination
    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await db.query(query, params);

    // Get count
    let countQuery = `SELECT COUNT(*) as total FROM notifications WHERE user_id = $1`;
    const countParams = [userId];

    if (filters.type) {
      countQuery += ` AND type = $2`;
      countParams.push(filters.type);
    }

    if (filters.unreadOnly) {
      countQuery += ` AND is_read = false`;
    }

    const countResult = await db.query(countQuery, countParams);

    return {
      notifications: result.rows,
      total: parseInt(countResult.rows[0].total),
      unreadCount: result.rows.filter((n) => !n.is_read).length,
    };
  } catch (error) {
    console.error('Error getting user notifications:', error);
    throw error;
  }
};

/**
 * Update notification preferences
 */
const updateNotificationPreferences = async (userId, preferences) => {
  try {
    const allowedFields = [
      'email_enabled',
      'push_enabled',
      'whatsapp_enabled',
      'habit_reminders',
      'milestone_alerts',
      'session_reminders',
      'promotional',
      'quiet_hours_start',
      'quiet_hours_end',
    ];

    // Build update query
    const updates = [];
    const values = [userId];
    let paramIndex = 2;

    for (const field of allowedFields) {
      if (preferences[field] !== undefined) {
        updates.push(`${field} = $${paramIndex}`);
        values.push(preferences[field]);
        paramIndex++;
      }
    }

    if (updates.length === 0) {
      throw new Error('No valid fields to update');
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    const result = await db.query(
      `INSERT INTO notification_preferences (user_id, ${allowedFields.join(', ')})
       VALUES ($1, ${Array.from({ length: allowedFields.length }, (_, i) => `$${i + 2}`).join(', ')})
       ON CONFLICT (user_id) DO UPDATE SET ${updates.join(', ')}
       RETURNING *`,
      values.length === 1
        ? [userId, ...Object.values(allowedFields.reduce((acc, field) => {
            acc[field] = preferences[field] !== undefined ? preferences[field] : null;
            return acc;
          }, {}))]
        : values
    );

    return result.rows[0];
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    throw error;
  }
};

module.exports = {
  sendNotification,
  sendHabitReminder,
  sendMilestoneNotification,
  sendBadgeNotification,
  sendSessionReminder,
  sendContentUnlockedNotification,
  createNotification,
  sendEmailNotification,
  createWhatsAppLink,
  sendPushNotification,
  markNotificationAsRead,
  deleteNotification,
  markAllNotificationsAsRead,
  getUserNotifications,
  updateNotificationPreferences,
};
