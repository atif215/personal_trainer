// Analytics Service for Personal Trainer Platform
// Provides aggregated metrics and analytics calculations
// All currency values in this service are in GBP (British Pounds - £)

const db = require('../db/db');

class AnalyticsService {
  /**
   * Get comprehensive client progress metrics
   * @param {string} clientId - Client UUID
   * @param {Date} startDate - Period start
   * @param {Date} endDate - Period end
   * @returns {Promise<Object>} Client metrics object
   */
  async getClientProgressMetrics(clientId, startDate = null, endDate = null) {
    if (!startDate) startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
    if (!endDate) endDate = new Date();

    try {
      // Get session completion stats
      const sessionStats = await db.query(
        `SELECT 
          COUNT(CASE WHEN sp.attendance_status = 'attended' THEN 1 END) as sessions_completed,
          COUNT(*) as sessions_booked,
          COUNT(CASE WHEN sp.attendance_status = 'no_show' THEN 1 END) as sessions_missed
        FROM session_participants sp
        JOIN sessions s ON sp.session_id = s.id
        WHERE sp.client_id = $1 AND s.start_time >= $2 AND s.start_time <= $3`,
        [clientId, startDate, endDate]
      );

      // Get program enrollment stats
      const programStats = await db.query(
        `SELECT 
          COUNT(DISTINCT CASE WHEN pe.status = 'active' THEN pe.id END) as programs_active,
          COUNT(DISTINCT CASE WHEN pe.status = 'completed' THEN pe.id END) as programs_completed,
          COUNT(DISTINCT pe.id) as programs_total
        FROM program_enrollment pe
        WHERE pe.client_id = $1`,
        [clientId]
      );

      // Get achievement data
      const achievementStats = await db.query(
        `SELECT COUNT(*) as achievements_earned FROM achievements WHERE client_id = $1 AND earned_at >= $2 AND earned_at <= $3`,
        [clientId, startDate, endDate]
      );

      // Get habit tracking data
      const habitStats = await db.query(
        `SELECT 
          COUNT(DISTINCT h.id) as habits_active,
          COUNT(CASE WHEN hc.completed_at IS NOT NULL THEN 1 END) as habit_completions,
          AVG(CASE WHEN h.current_streak IS NOT NULL THEN h.current_streak ELSE 0 END) as avg_streak
        FROM habits h
        LEFT JOIN habit_completions hc ON h.id = hc.habit_id AND hc.completed_at >= $1 AND hc.completed_at <= $2
        WHERE h.client_id = $3 AND h.is_active = true`,
        [startDate, endDate, clientId]
      );

      // Get milestone progress
      const milestoneStats = await db.query(
        `SELECT 
          COUNT(CASE WHEN is_completed = true THEN 1 END) as milestones_completed,
          COUNT(*) as milestones_total
        FROM milestones
        WHERE client_id = $1 AND created_at >= $2 AND created_at <= $3`,
        [clientId, startDate, endDate]
      );

      // Get engagement score (calculated metric)
      const engagementMetrics = await db.query(
        `SELECT 
          (
            (COUNT(DISTINCT sp.session_id)::DECIMAL / NULLIF(COUNT(DISTINCT sp.id), 0) * 100) +
            (COUNT(DISTINCT a.id)::DECIMAL * 5) +
            (COUNT(DISTINCT hc.id)::DECIMAL * 2) +
            (COUNT(DISTINCT m.id) FILTER (WHERE m.is_completed = true)::DECIMAL * 10)
          ) / 4 as engagement_score
        FROM session_participants sp
        LEFT JOIN achievements a ON sp.client_id = a.client_id AND a.earned_at >= $2 AND a.earned_at <= $3
        LEFT JOIN habit_completions hc ON sp.client_id IN (
          SELECT client_id FROM habits WHERE client_id = $1
        ) AND hc.completed_at >= $2 AND hc.completed_at <= $3
        LEFT JOIN milestones m ON sp.client_id = m.client_id AND m.created_at >= $2 AND m.created_at <= $3
        WHERE sp.client_id = $1 AND sp.session_id IN (
          SELECT id FROM sessions WHERE start_time >= $2 AND start_time <= $3
        )`,
        [clientId, startDate, endDate]
      );

      // Compile results
      const sessions = sessionStats.rows[0] || { sessions_completed: 0, sessions_booked: 0, sessions_missed: 0 };
      const programs = programStats.rows[0] || { programs_active: 0, programs_completed: 0, programs_total: 0 };
      const achievements = achievementStats.rows[0] || { achievements_earned: 0 };
      const habits = habitStats.rows[0] || { habits_active: 0, habit_completions: 0, avg_streak: 0 };
      const milestones = milestoneStats.rows[0] || { milestones_completed: 0, milestones_total: 0 };
      const engagement = engagementMetrics.rows[0]?.engagement_score || 0;

      const completionRate = sessions.sessions_booked > 0
        ? ((sessions.sessions_completed / sessions.sessions_booked) * 100).toFixed(2)
        : 0;

      return {
        period: { start: startDate, end: endDate },
        sessions: {
          completed: parseInt(sessions.sessions_completed),
          booked: parseInt(sessions.sessions_booked),
          missed: parseInt(sessions.sessions_missed),
          completionRate: parseFloat(completionRate),
        },
        programs: {
          active: parseInt(programs.programs_active),
          completed: parseInt(programs.programs_completed),
          total: parseInt(programs.programs_total),
        },
        achievements: {
          earned: parseInt(achievements.achievements_earned),
        },
        habits: {
          active: parseInt(habits.habits_active),
          completions: parseInt(habits.habit_completions),
          averageStreak: Math.round(parseFloat(habits.avg_streak) || 0),
        },
        milestones: {
          completed: parseInt(milestones.milestones_completed),
          total: parseInt(milestones.milestones_total),
        },
        engagement: {
          score: Math.min(100, Math.round(engagement * 10) / 10), // 0-100 scale
        },
      };
    } catch (error) {
      console.error('Error calculating client progress metrics:', error);
      throw error;
    }
  }

  /**
   * Get trainer revenue analytics
   * @param {string} trainerId - Trainer UUID
   * @param {Date} startDate - Period start
   * @param {Date} endDate - Period end
   * @returns {Promise<Object>} Revenue metrics
   */
  async getTrainerRevenue(trainerId, startDate = null, endDate = null) {
    if (!startDate) startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000); // Last 90 days
    if (!endDate) endDate = new Date();

    try {
      // Get payment revenue (completed payments only)
      const paymentRevenue = await db.query(
        `SELECT 
          SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END) as total_revenue,
          SUM(CASE WHEN p.status = 'refunded' THEN p.amount ELSE 0 END) as total_refunded,
          COUNT(CASE WHEN p.status = 'completed' THEN 1 END) as payments_completed,
          COUNT(CASE WHEN p.status = 'refunded' THEN 1 END) as refunds_issued
        FROM payments p
        JOIN package_subscriptions ps ON p.subscription_id = ps.id
        WHERE ps.trainer_id = $1 AND p.created_at >= $2 AND p.created_at <= $3`,
        [trainerId, startDate, endDate]
      );

      // Get subscription metrics
      const subscriptionMetrics = await db.query(
        `SELECT 
          COUNT(CASE WHEN ps.status = 'active' THEN 1 END) as subscriptions_active,
          COUNT(CASE WHEN ps.status = 'expired' THEN 1 END) as subscriptions_expired,
          COUNT(CASE WHEN ps.status = 'cancelled' THEN 1 END) as subscriptions_cancelled,
          COUNT(*) as subscriptions_total
        FROM package_subscriptions ps
        WHERE ps.trainer_id = $1`,
        [trainerId]
      );

      // Get payment method breakdown
      const paymentMethods = await db.query(
        `SELECT 
          p.payment_method,
          COUNT(*) as count,
          SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END) as amount
        FROM payments p
        JOIN package_subscriptions ps ON p.subscription_id = ps.id
        WHERE ps.trainer_id = $1 AND p.created_at >= $2 AND p.created_at <= $3
        GROUP BY p.payment_method`,
        [trainerId, startDate, endDate]
      );

      // Get session count for revenue calculation
      const sessionCount = await db.query(
        `SELECT COUNT(*) as sessions_completed
        FROM sessions s
        JOIN session_participants sp ON s.id = sp.session_id
        WHERE s.trainer_id = $1 AND s.status = 'completed' AND s.start_time >= $2 AND s.start_time <= $3`,
        [trainerId, startDate, endDate]
      );

      const revenue = paymentRevenue.rows[0] || { total_revenue: 0, total_refunded: 0 };
      const subscriptions = subscriptionMetrics.rows[0] || { subscriptions_active: 0, subscriptions_expired: 0 };
      const totalRevenue = parseFloat(revenue.total_revenue) || 0;
      const totalRefunded = parseFloat(revenue.total_refunded) || 0;

      return {
        period: { start: startDate, end: endDate },
        revenue: {
          total: totalRevenue,
          refunded: totalRefunded,
          net: totalRevenue - totalRefunded,
          currency: 'GBP',
        },
        payments: {
          completed: parseInt(revenue.payments_completed || 0),
          refunded: parseInt(revenue.refunds_issued || 0),
          paymentMethods: paymentMethods.rows.map(pm => ({
            method: pm.payment_method,
            count: parseInt(pm.count),
            amount: parseFloat(pm.amount) || 0,
          })),
        },
        subscriptions: {
          active: parseInt(subscriptions.subscriptions_active),
          expired: parseInt(subscriptions.subscriptions_expired),
          cancelled: parseInt(subscriptions.subscriptions_cancelled),
          total: parseInt(subscriptions.subscriptions_total),
        },
        sessions: {
          completed: parseInt(sessionCount.rows[0]?.sessions_completed || 0),
        },
      };
    } catch (error) {
      console.error('Error calculating trainer revenue:', error);
      throw error;
    }
  }

  /**
   * Get program effectiveness metrics
   * @param {string} programId - Program UUID
   * @returns {Promise<Object>} Program metrics
   */
  async getProgramEffectiveness(programId) {
    try {
      // Get enrollment and completion stats
      const enrollmentStats = await db.query(
        `SELECT 
          COUNT(*) as total_enrollments,
          COUNT(CASE WHEN pe.status = 'completed' THEN 1 END) as completed_enrollments,
          COUNT(CASE WHEN pe.status = 'active' THEN 1 END) as active_enrollments,
          COUNT(CASE WHEN pe.status = 'dropped' THEN 1 END) as dropped_enrollments
        FROM program_enrollment pe
        WHERE pe.program_id = $1`,
        [programId]
      );

      // Get average progression
      const progressionStats = await db.query(
        `SELECT 
          AVG(pp.completion_percentage) as avg_completion,
          MAX(pp.completion_percentage) as max_completion,
          MIN(pp.completion_percentage) as min_completion,
          COUNT(DISTINCT pp.client_id) as clients_tracked
        FROM program_progression pp
        WHERE pp.program_id = $1`,
        [programId]
      );

      // Get client feedback summary (from progress logs or notes)
      const feedbackStats = await db.query(
        `SELECT 
          COUNT(DISTINCT pe.client_id) as feedback_count
        FROM program_enrollment pe
        LEFT JOIN progress_logs pl ON pe.client_id = pl.client_id
        WHERE pe.program_id = $1 AND pl.notes IS NOT NULL`,
        [programId]
      );

      // Get session attendance for this program
      const sessionStats = await db.query(
        `SELECT 
          COUNT(*) as total_sessions,
          COUNT(CASE WHEN sp.attendance_status = 'attended' THEN 1 END) as attended,
          COUNT(CASE WHEN sp.attendance_status = 'no_show' THEN 1 END) as no_shows
        FROM sessions s
        JOIN session_participants sp ON s.id = sp.session_id
        WHERE s.program_id = $1`,
        [programId]
      );

      const enrollments = enrollmentStats.rows[0] || { total_enrollments: 0, completed_enrollments: 0 };
      const progression = progressionStats.rows[0] || { avg_completion: 0 };
      const sessions = sessionStats.rows[0] || { total_sessions: 0, attended: 0 };
      const totalEnrollments = parseInt(enrollments.total_enrollments);

      const completionRate = totalEnrollments > 0
        ? ((parseInt(enrollments.completed_enrollments) / totalEnrollments) * 100).toFixed(2)
        : 0;

      const dropoutRate = totalEnrollments > 0
        ? ((parseInt(enrollments.dropped_enrollments) / totalEnrollments) * 100).toFixed(2)
        : 0;

      const attendanceRate = sessions.total_sessions > 0
        ? ((parseInt(sessions.attended) / parseInt(sessions.total_sessions)) * 100).toFixed(2)
        : 0;

      return {
        programId,
        enrollment: {
          total: totalEnrollments,
          completed: parseInt(enrollments.completed_enrollments),
          active: parseInt(enrollments.active_enrollments),
          dropped: parseInt(enrollments.dropped_enrollments),
          completionRate: parseFloat(completionRate),
          dropoutRate: parseFloat(dropoutRate),
        },
        progression: {
          averageCompletion: Math.round(parseFloat(progression.avg_completion || 0)),
          maxCompletion: Math.round(parseFloat(progression.max_completion || 0)),
          minCompletion: Math.round(parseFloat(progression.min_completion || 0)),
          clientsTracked: parseInt(progression.clients_tracked || 0),
        },
        sessions: {
          total: parseInt(sessions.total_sessions),
          attended: parseInt(sessions.attended),
          noShows: parseInt(sessions.no_shows),
          attendanceRate: parseFloat(attendanceRate),
        },
        feedback: {
          count: parseInt(feedbackStats.rows[0]?.feedback_count || 0),
        },
      };
    } catch (error) {
      console.error('Error calculating program effectiveness:', error);
      throw error;
    }
  }

  /**
   * Get gamification analytics
   * @param {string} trainerId - Trainer UUID
   * @returns {Promise<Object>} Gamification metrics
   */
  async getGamificationAnalytics(trainerId) {
    try {
      // Get achievement unlock rates
      const achievementStats = await db.query(
        `SELECT 
          COUNT(DISTINCT a.id) as total_achievements_earned,
          COUNT(DISTINCT a.client_id) as unique_clients,
          a.badge_name,
          COUNT(*) as times_earned
        FROM achievements a
        JOIN users u ON a.client_id = u.id
        WHERE u.id IN (
          SELECT DISTINCT client_id FROM package_subscriptions WHERE trainer_id = $1
        )
        GROUP BY a.badge_name
        ORDER BY times_earned DESC`,
        [trainerId]
      );

      // Get streak statistics
      const streakStats = await db.query(
        `SELECT 
          AVG(s.current_streak) as avg_streak,
          MAX(s.current_streak) as max_streak,
          MIN(s.current_streak) as min_streak,
          COUNT(DISTINCT s.client_id) as clients_with_streaks
        FROM streaks s
        WHERE s.client_id IN (
          SELECT DISTINCT client_id FROM package_subscriptions WHERE trainer_id = $1
        )`,
        [trainerId]
      );

      // Get leaderboard metrics
      const leaderboardStats = await db.query(
        `SELECT 
          AVG(l.total_points) as avg_points,
          MAX(l.total_points) as max_points,
          COUNT(*) as total_participants,
          COUNT(CASE WHEN l.monthly_points > 0 THEN 1 END) as active_this_month
        FROM leaderboard l
        WHERE l.client_id IN (
          SELECT DISTINCT client_id FROM package_subscriptions WHERE trainer_id = $1
        )`,
        [trainerId]
      );

      // Get habit engagement
      const habitEngagement = await db.query(
        `SELECT 
          COUNT(DISTINCT h.id) as habits_created,
          COUNT(DISTINCT hc.client_id) as clients_tracking_habits,
          COUNT(DISTINCT hc.id) as total_completions
        FROM habits h
        LEFT JOIN habit_completions hc ON h.id = hc.habit_id
        WHERE h.client_id IN (
          SELECT DISTINCT client_id FROM package_subscriptions WHERE trainer_id = $1
        )`,
        [trainerId]
      );

      const achievements = achievementStats.rows || [];
      const streaks = streakStats.rows[0] || { avg_streak: 0, max_streak: 0 };
      const leaderboard = leaderboardStats.rows[0] || { avg_points: 0, max_points: 0, total_participants: 0 };
      const habits = habitEngagement.rows[0] || { habits_created: 0, clients_tracking_habits: 0, total_completions: 0 };

      return {
        trainerId,
        achievements: {
          totalEarned: achievements.reduce((sum, a) => sum + parseInt(a.times_earned || 0), 0),
          uniqueClients: achievements.length > 0 ? achievements.reduce((sum, a) => sum + 1, 0) : 0,
          breakdown: achievements.map(a => ({
            badge: a.badge_name,
            timesEarned: parseInt(a.times_earned),
          })),
        },
        streaks: {
          averageStreak: Math.round(parseFloat(streaks.avg_streak || 0)),
          maxStreak: Math.round(parseFloat(streaks.max_streak || 0)),
          minStreak: Math.round(parseFloat(streaks.min_streak || 0)),
          clientsWithStreaks: parseInt(streaks.clients_with_streaks || 0),
        },
        leaderboard: {
          averagePoints: Math.round(parseFloat(leaderboard.avg_points || 0)),
          maxPoints: Math.round(parseFloat(leaderboard.max_points || 0)),
          totalParticipants: parseInt(leaderboard.total_participants || 0),
          activeThisMonth: parseInt(leaderboard.active_this_month || 0),
        },
        habits: {
          habitsCreated: parseInt(habits.habits_created || 0),
          clientsTracking: parseInt(habits.clients_tracking_habits || 0),
          totalCompletions: parseInt(habits.total_completions || 0),
        },
      };
    } catch (error) {
      console.error('Error calculating gamification analytics:', error);
      throw error;
    }
  }

  /**
   * Create analytics snapshot for reporting
   * @param {string} trainerId - Trainer UUID
   * @param {string} clientId - Client UUID (optional)
   * @param {Date} periodStart - Period start
   * @param {Date} periodEnd - Period end
   * @returns {Promise<Object>} Created snapshot
   */
  async createAnalyticsSnapshot(trainerId, clientId = null, periodStart, periodEnd) {
    try {
      let metrics;

      if (clientId) {
        // Client-specific snapshot
        metrics = await this.getClientProgressMetrics(clientId, periodStart, periodEnd);
      } else {
        // Trainer-wide snapshot
        metrics = await this.getTrainerRevenue(trainerId, periodStart, periodEnd);
      }

      const result = await db.query(
        `INSERT INTO analytics_snapshots (
          trainer_id, client_id, period_start, period_end,
          sessions_completed, sessions_total, completion_rate,
          programs_enrolled, programs_completed, achievements_earned,
          revenue_total, revenue_refunded, net_revenue, engagement_score
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *`,
        [
          trainerId,
          clientId,
          periodStart,
          periodEnd,
          metrics.sessions?.completed || 0,
          metrics.sessions?.booked || metrics.revenue?.total || 0,
          metrics.sessions?.completionRate || metrics.revenue?.net || 0,
          metrics.programs?.total || 0,
          metrics.programs?.completed || 0,
          metrics.achievements?.earned || 0,
          metrics.revenue?.total || 0,
          metrics.revenue?.refunded || 0,
          metrics.revenue?.net || 0,
          metrics.engagement?.score || 0,
        ]
      );

      return result.rows[0];
    } catch (error) {
      console.error('Error creating analytics snapshot:', error);
      throw error;
    }
  }

  /**
   * Get revenue trend over time
   * @param {string} trainerId - Trainer UUID
   * @param {number} months - Number of months to retrieve
   * @returns {Promise<Array>} Monthly revenue trend
   */
  async getRevenueByMonth(trainerId, months = 12) {
    try {
      const result = await db.query(
        `SELECT 
          DATE_TRUNC('month', p.created_at) as month,
          SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END) as revenue,
          SUM(CASE WHEN p.status = 'refunded' THEN p.amount ELSE 0 END) as refunded,
          COUNT(CASE WHEN p.status = 'completed' THEN 1 END) as transactions
        FROM payments p
        JOIN package_subscriptions ps ON p.subscription_id = ps.id
        WHERE ps.trainer_id = $1 AND p.created_at >= NOW() - INTERVAL '${months} months'
        GROUP BY DATE_TRUNC('month', p.created_at)
        ORDER BY month ASC`,
        [trainerId]
      );

      return result.rows.map(row => ({
        month: row.month,
        revenue: parseFloat(row.revenue || 0),
        refunded: parseFloat(row.refunded || 0),
        net: (parseFloat(row.revenue || 0)) - (parseFloat(row.refunded || 0)),
        transactions: parseInt(row.transactions || 0),
      }));
    } catch (error) {
      console.error('Error calculating monthly revenue:', error);
      throw error;
    }
  }

  /**
   * Get client engagement score
   * @param {string} clientId - Client UUID
   * @returns {Promise<number>} Engagement score (0-100)
   */
  async getClientEngagementScore(clientId) {
    try {
      const result = await db.query(
        `SELECT 
          (
            COALESCE(
              (SELECT COUNT(*) FROM session_participants 
               WHERE client_id = $1 AND attendance_status = 'attended')::DECIMAL, 0
            ) +
            COALESCE(
              (SELECT COUNT(*) FROM achievements WHERE client_id = $1)::DECIMAL * 5, 0
            ) +
            COALESCE(
              (SELECT COUNT(*) FROM habit_completions hc
               WHERE hc.habit_id IN (SELECT id FROM habits WHERE client_id = $1))::DECIMAL * 2, 0
            ) +
            COALESCE(
              (SELECT COUNT(*) FROM milestones WHERE client_id = $1 AND is_completed = true)::DECIMAL * 10, 0
            )
          ) / 4 as score
        `,
        [clientId]
      );

      const score = parseFloat(result.rows[0]?.score || 0);
      return Math.min(100, Math.round(score * 10) / 10); // Cap at 100
    } catch (error) {
      console.error('Error calculating engagement score:', error);
      throw error;
    }
  }
}

module.exports = new AnalyticsService();
