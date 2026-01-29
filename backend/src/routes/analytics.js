// Analytics API Routes
// Provides endpoints for analytics queries, reporting, and metric aggregation
// All currency values in GBP (British Pounds - £)

const express = require('express');
const router = express.Router();
const db = require('../db/db');
const analyticsService = require('../services/analyticsService');

/**
 * Client Analytics Endpoints
 */

/**
 * GET /api/analytics/clients/:client_id/progress
 * Get comprehensive progress metrics for a specific client
 */
router.get('/clients/:client_id/progress', async (req, res) => {
  try {
    const { client_id } = req.params;
    const { days = 30 } = req.query;

    // Only allow clients to view their own data or trainers/admins to view their clients
    if (req.user.id !== client_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const endDate = new Date();
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const metrics = await analyticsService.getClientProgressMetrics(client_id, startDate, endDate);
    res.json({ metrics, period: { days: parseInt(days) } });
  } catch (error) {
    console.error('Error fetching client progress:', error);
    res.status(500).json({ error: 'Failed to fetch client progress metrics' });
  }
});

/**
 * GET /api/analytics/clients/:client_id/sessions
 * Get session-based statistics for a client
 */
router.get('/clients/:client_id/sessions', async (req, res) => {
  try {
    const { client_id } = req.params;
    const { days = 30, status } = req.query;

    if (req.user.id !== client_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const endDate = new Date();
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    let query = `
      SELECT 
        s.id, s.start_time, s.end_time, s.session_type,
        sp.attendance_status,
        u.first_name as trainer_first_name, u.last_name as trainer_last_name,
        EXTRACT(EPOCH FROM (s.end_time - s.start_time)) / 60 as duration_minutes
      FROM sessions s
      JOIN session_participants sp ON s.id = sp.session_id
      JOIN users u ON s.trainer_id = u.id
      WHERE sp.client_id = $1 AND s.start_time >= $2 AND s.start_time <= $3
    `;
    const params = [client_id, startDate, endDate];

    if (status) {
      query += ` AND sp.attendance_status = $4`;
      params.push(status);
    }

    query += ` ORDER BY s.start_time DESC`;

    const result = await db.query(query, params);

    res.json({
      sessions: result.rows,
      count: result.rows.length,
      period: { days: parseInt(days) },
    });
  } catch (error) {
    console.error('Error fetching session stats:', error);
    res.status(500).json({ error: 'Failed to fetch session statistics' });
  }
});

/**
 * GET /api/analytics/clients/:client_id/programs
 * Get program progress and enrollment data
 */
router.get('/clients/:client_id/programs', async (req, res) => {
  try {
    const { client_id } = req.params;

    if (req.user.id !== client_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const result = await db.query(
      `SELECT 
        p.id, p.name, p.description, p.difficulty_level,
        pe.status, pe.start_date, pe.end_date,
        COUNT(e.id) as total_exercises,
        COALESCE(pp.completion_percentage, 0) as completion_percentage,
        COALESCE(pp.week_number, 0) as current_week
      FROM program_enrollment pe
      JOIN programs p ON pe.program_id = p.id
      LEFT JOIN exercises e ON p.id = e.program_id
      LEFT JOIN program_progression pp ON pe.client_id = pp.client_id AND pe.program_id = pp.program_id
      WHERE pe.client_id = $1
      GROUP BY p.id, pe.id, pp.completion_percentage, pp.week_number
      ORDER BY pe.status = 'completed' ASC, pe.start_date DESC`,
      [client_id]
    );

    res.json({
      programs: result.rows,
      count: result.rows.length,
    });
  } catch (error) {
    console.error('Error fetching program data:', error);
    res.status(500).json({ error: 'Failed to fetch program analytics' });
  }
});

/**
 * GET /api/analytics/clients/:client_id/achievements
 * Get achievement and badge data
 */
router.get('/clients/:client_id/achievements', async (req, res) => {
  try {
    const { client_id } = req.params;

    if (req.user.id !== client_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const result = await db.query(
      `SELECT 
        id, badge_name, description, earned_at, points_awarded
      FROM achievements
      WHERE client_id = $1
      ORDER BY earned_at DESC`,
      [client_id]
    );

    res.json({
      achievements: result.rows,
      count: result.rows.length,
      totalPoints: result.rows.reduce((sum, a) => sum + (a.points_awarded || 0), 0),
    });
  } catch (error) {
    console.error('Error fetching achievements:', error);
    res.status(500).json({ error: 'Failed to fetch achievements' });
  }
});

/**
 * GET /api/analytics/clients/:client_id/engagement
 * Get engagement metrics and score
 */
router.get('/clients/:client_id/engagement', async (req, res) => {
  try {
    const { client_id } = req.params;

    if (req.user.id !== client_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const engagementScore = await analyticsService.getClientEngagementScore(client_id);
    const metrics = await analyticsService.getClientProgressMetrics(client_id);

    res.json({
      engagementScore,
      metrics: {
        sessionsCompleted: metrics.sessions.completed,
        programsEnrolled: metrics.programs.enrolled,
        achievementsEarned: metrics.achievements.earned,
        habitsActive: metrics.habits.active,
        milestonesCompleted: metrics.milestones.completed,
      },
    });
  } catch (error) {
    console.error('Error fetching engagement data:', error);
    res.status(500).json({ error: 'Failed to fetch engagement metrics' });
  }
});

/**
 * Trainer Analytics Endpoints
 */

/**
 * GET /api/analytics/trainers/:trainer_id/revenue
 * Get revenue metrics for a trainer
 */
router.get('/trainers/:trainer_id/revenue', async (req, res) => {
  try {
    const { trainer_id } = req.params;
    const { days = 90 } = req.query;

    // Only allow trainers to view their own data or admins
    if (req.user.id !== trainer_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const endDate = new Date();
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const metrics = await analyticsService.getTrainerRevenue(trainer_id, startDate, endDate);
    const monthlyTrend = await analyticsService.getRevenueByMonth(trainer_id, Math.ceil(days / 30));

    res.json({
      metrics,
      monthlyTrend,
      period: { days: parseInt(days) },
    });
  } catch (error) {
    console.error('Error fetching trainer revenue:', error);
    res.status(500).json({ error: 'Failed to fetch revenue metrics' });
  }
});

/**
 * GET /api/analytics/trainers/:trainer_id/clients
 * Get client list with performance metrics
 */
router.get('/trainers/:trainer_id/clients', async (req, res) => {
  try {
    const { trainer_id } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    if (req.user.id !== trainer_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const result = await db.query(
      `SELECT DISTINCT
        u.id, u.first_name, u.last_name, u.email,
        COUNT(DISTINCT s.id) as sessions_attended,
        COUNT(DISTINCT pe.id) as programs_enrolled,
        COUNT(DISTINCT a.id) as achievements_earned,
        ps.start_date as subscription_start,
        ps.status as subscription_status
      FROM users u
      JOIN package_subscriptions ps ON u.id = ps.client_id
      LEFT JOIN session_participants sp ON u.id = sp.client_id
      LEFT JOIN sessions s ON sp.session_id = s.id AND s.trainer_id = $1 AND sp.attendance_status = 'attended'
      LEFT JOIN program_enrollment pe ON u.id = pe.client_id
      LEFT JOIN achievements a ON u.id = a.client_id
      WHERE ps.trainer_id = $1
      GROUP BY u.id, ps.start_date, ps.status
      ORDER BY sessions_attended DESC
      LIMIT $2 OFFSET $3`,
      [trainer_id, parseInt(limit), parseInt(offset)]
    );

    res.json({
      clients: result.rows,
      count: result.rows.length,
    });
  } catch (error) {
    console.error('Error fetching trainer clients:', error);
    res.status(500).json({ error: 'Failed to fetch client list' });
  }
});

/**
 * GET /api/analytics/trainers/:trainer_id/programs
 * Get program performance metrics
 */
router.get('/trainers/:trainer_id/programs', async (req, res) => {
  try {
    const { trainer_id } = req.params;

    if (req.user.id !== trainer_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const result = await db.query(
      `SELECT 
        p.id, p.name, p.program_type, p.difficulty_level,
        COUNT(pe.id) as total_enrollments,
        COUNT(CASE WHEN pe.status = 'completed' THEN 1 END) as completed_enrollments,
        AVG(CASE WHEN pp.completion_percentage IS NOT NULL THEN pp.completion_percentage ELSE 0 END) as avg_completion
      FROM programs p
      LEFT JOIN program_enrollment pe ON p.id = pe.program_id
      LEFT JOIN program_progression pp ON pe.client_id = pp.client_id AND p.id = pp.program_id
      WHERE p.trainer_id = $1
      GROUP BY p.id
      ORDER BY total_enrollments DESC`,
      [trainer_id]
    );

    res.json({
      programs: result.rows.map(p => ({
        ...p,
        completionRate: p.total_enrollments > 0
          ? Math.round((p.completed_enrollments / p.total_enrollments) * 100)
          : 0,
      })),
      count: result.rows.length,
    });
  } catch (error) {
    console.error('Error fetching program analytics:', error);
    res.status(500).json({ error: 'Failed to fetch program analytics' });
  }
});

/**
 * GET /api/analytics/trainers/:trainer_id/gamification
 * Get gamification analytics
 */
router.get('/trainers/:trainer_id/gamification', async (req, res) => {
  try {
    const { trainer_id } = req.params;

    if (req.user.id !== trainer_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const metrics = await analyticsService.getGamificationAnalytics(trainer_id);

    res.json(metrics);
  } catch (error) {
    console.error('Error fetching gamification analytics:', error);
    res.status(500).json({ error: 'Failed to fetch gamification metrics' });
  }
});

/**
 * Program Analytics Endpoints
 */

/**
 * GET /api/analytics/programs/:program_id/effectiveness
 * Get program effectiveness metrics
 */
router.get('/programs/:program_id/effectiveness', async (req, res) => {
  try {
    const { program_id } = req.params;

    // Verify user has access to this program
    const program = await db.query('SELECT trainer_id FROM programs WHERE id = $1', [program_id]);
    if (!program.rows.length) {
      return res.status(404).json({ error: 'Program not found' });
    }

    if (req.user.id !== program.rows[0].trainer_id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const metrics = await analyticsService.getProgramEffectiveness(program_id);

    res.json(metrics);
  } catch (error) {
    console.error('Error fetching program effectiveness:', error);
    res.status(500).json({ error: 'Failed to fetch program effectiveness metrics' });
  }
});

/**
 * Report Generation Endpoints
 */

/**
 * GET /api/analytics/reports
 * List available reports
 */
router.get('/reports', async (req, res) => {
  try {
    const { limit = 20, offset = 0 } = req.query;

    const result = await db.query(
      `SELECT id, report_type, status, file_format, created_at, generated_at
      FROM reports
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3`,
      [req.user.id, parseInt(limit), parseInt(offset)]
    );

    res.json({
      reports: result.rows,
      count: result.rows.length,
    });
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

/**
 * POST /api/analytics/reports/generate
 * Generate a new report
 */
router.post('/reports/generate', async (req, res) => {
  try {
    const { reportType, period = '30days', format = 'pdf' } = req.body;

    // Validate input
    if (!reportType || !['client_progress', 'trainer_revenue', 'program_effectiveness'].includes(reportType)) {
      return res.status(400).json({ error: 'Invalid report type' });
    }

    if (!['pdf', 'csv', 'xlsx'].includes(format)) {
      return res.status(400).json({ error: 'Invalid format' });
    }

    // Calculate date range based on period
    let startDate, endDate = new Date();
    const daysMap = { '7days': 7, '30days': 30, '90days': 90, '1year': 365 };
    const days = daysMap[period] || 30;
    startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Create report record with pending status
    const report = await db.query(
      `INSERT INTO reports (user_id, report_type, file_format, status, period_start, period_end)
      VALUES ($1, $2, $3, 'pending', $4, $5)
      RETURNING *`,
      [req.user.id, reportType, format, startDate, endDate]
    );

    // Queue report generation (in production, this would be async)
    // For now, return immediately with pending status
    res.status(202).json({
      reportId: report.rows[0].id,
      status: 'pending',
      message: 'Report generation queued. Check status later.',
    });

    // TODO: Trigger async report generation job
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

/**
 * GET /api/analytics/reports/:report_id
 * Get report details and data
 */
router.get('/reports/:report_id', async (req, res) => {
  try {
    const { report_id } = req.params;

    const result = await db.query(
      `SELECT * FROM reports WHERE id = $1 AND user_id = $2`,
      [report_id, req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Report not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
});

/**
 * GET /api/analytics/reports/:report_id/download
 * Download report file
 */
router.get('/reports/:report_id/download', async (req, res) => {
  try {
    const { report_id } = req.params;

    const result = await db.query(
      `SELECT * FROM reports WHERE id = $1 AND user_id = $2`,
      [report_id, req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const report = result.rows[0];

    if (report.status !== 'completed') {
      return res.status(400).json({ error: 'Report is not ready for download' });
    }

    // TODO: Implement file download logic
    res.json({
      message: 'Download functionality to be implemented',
      filePath: report.file_path,
      fileFormat: report.file_format,
    });
  } catch (error) {
    console.error('Error downloading report:', error);
    res.status(500).json({ error: 'Failed to download report' });
  }
});

/**
 * DELETE /api/analytics/reports/:report_id
 * Delete old report
 */
router.delete('/reports/:report_id', async (req, res) => {
  try {
    const { report_id } = req.params;

    const result = await db.query(
      `DELETE FROM reports WHERE id = $1 AND user_id = $2 RETURNING id`,
      [report_id, req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Report not found' });
    }

    res.json({ message: 'Report deleted successfully' });
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({ error: 'Failed to delete report' });
  }
});

/**
 * Report Template Endpoints
 */

/**
 * GET /api/analytics/report-templates
 * List available report templates
 */
router.get('/report-templates', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, name, description, template_type, is_active
      FROM report_templates
      WHERE is_active = true
      ORDER BY created_at DESC`
    );

    res.json({
      templates: result.rows,
      count: result.rows.length,
    });
  } catch (error) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ error: 'Failed to fetch report templates' });
  }
});

/**
 * POST /api/analytics/report-templates
 * Create custom report template (admin only)
 */
router.post('/report-templates', async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { name, description, templateType, fields } = req.body;

    if (!name || !templateType) {
      return res.status(400).json({ error: 'Name and templateType required' });
    }

    const result = await db.query(
      `INSERT INTO report_templates (name, description, template_type, fields, created_by)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [name, description, templateType, JSON.stringify(fields || []), req.user.id]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating template:', error);
    res.status(500).json({ error: 'Failed to create report template' });
  }
});

module.exports = router;
