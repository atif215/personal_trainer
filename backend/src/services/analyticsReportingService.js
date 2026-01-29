const PDFDocument = require('pdfkit');
const { createWriteStream } = require('fs');
const path = require('path');
const os = require('os');

/**
 * Analytics & Reporting Service
 * Generates comprehensive analytics, dashboards, and report exports
 */

class AnalyticsReportingService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Get client engagement metrics
   */
  async getClientEngagement(userId, startDate, endDate) {
    const result = await this.db.query(`
      SELECT 
        sp.client_id,
        u.first_name,
        u.email,
        COUNT(DISTINCT sp.session_id) as sessions_attended,
        COUNT(DISTINCT CASE WHEN sp.attendance_status = 'attended' THEN sp.session_id END) as sessions_completed,
        COUNT(DISTINCT hc.id) as habits_logged,
        COUNT(DISTINCT m.id) as milestones_reached,
        MAX(sp.updated_at) as last_activity
      FROM session_participants sp
      JOIN users u ON sp.client_id = u.id
      LEFT JOIN habit_completions hc ON hc.user_id = u.id AND hc.completed_at BETWEEN $3 AND $4
      LEFT JOIN milestones m ON m.user_id = u.id AND m.achieved_at BETWEEN $3 AND $4
      WHERE sp.session_id IN (
        SELECT id FROM sessions WHERE trainer_id = $1
      )
      AND sp.updated_at BETWEEN $3 AND $4
      GROUP BY sp.client_id, u.first_name, u.email
      ORDER BY sessions_completed DESC
    `, [userId, userId, startDate, endDate]);

    return result.rows;
  }

  /**
   * Get revenue metrics
   */
  async getRevenueMetrics(userId, startDate, endDate) {
    const result = await this.db.query(`
      SELECT 
        DATE(p.created_at) as payment_date,
        COUNT(p.id) as transaction_count,
        SUM(p.amount) as daily_revenue,
        SUM(CASE WHEN p.payment_status = 'completed' THEN p.amount ELSE 0 END) as completed_revenue,
        SUM(CASE WHEN p.payment_status = 'pending' THEN p.amount ELSE 0 END) as pending_revenue
      FROM payments p
      WHERE p.trainer_id = $1
      AND p.created_at BETWEEN $2 AND $3
      GROUP BY DATE(p.created_at)
      ORDER BY payment_date DESC
    `, [userId, startDate, endDate]);

    return result.rows;
  }

  /**
   * Get program completion metrics
   */
  async getProgramCompletion(userId, startDate, endDate) {
    const result = await this.db.query(`
      SELECT 
        p.id,
        p.name,
        COUNT(DISTINCT pp.client_id) as enrollments,
        COUNT(DISTINCT CASE WHEN pp.completion_status = 'completed' THEN pp.client_id END) as completions,
        ROUND(100.0 * COUNT(DISTINCT CASE WHEN pp.completion_status = 'completed' THEN pp.client_id END) 
              / NULLIF(COUNT(DISTINCT pp.client_id), 0), 2) as completion_rate,
        AVG(EXTRACT(EPOCH FROM (pp.completed_at - pp.started_at)) / 86400)::INTEGER as avg_duration_days,
        MAX(pp.updated_at) as last_update
      FROM programs p
      LEFT JOIN program_progression pp ON p.id = pp.program_id
      WHERE p.trainer_id = $1
      AND p.created_at BETWEEN $2 AND $3
      GROUP BY p.id, p.name
      ORDER BY enrollments DESC
    `, [userId, startDate, endDate]);

    return result.rows;
  }

  /**
   * Get session statistics
   */
  async getSessionStats(userId, startDate, endDate) {
    const result = await this.db.query(`
      SELECT 
        s.session_type,
        COUNT(s.id) as total_sessions,
        COUNT(CASE WHEN s.status = 'completed' THEN s.id END) as completed_sessions,
        COUNT(CASE WHEN s.status = 'cancelled' THEN s.id END) as cancelled_sessions,
        COUNT(CASE WHEN s.status = 'no_show' THEN s.id END) as no_show_sessions,
        AVG(EXTRACT(EPOCH FROM (s.end_time - s.start_time)) / 3600)::DECIMAL(5,2) as avg_duration_hours,
        COUNT(DISTINCT sp.client_id) as unique_clients
      FROM sessions s
      LEFT JOIN session_participants sp ON s.id = sp.session_id AND sp.attendance_status = 'attended'
      WHERE s.trainer_id = $1
      AND s.start_time BETWEEN $2 AND $3
      GROUP BY s.session_type
    `, [userId, startDate, endDate]);

    return result.rows;
  }

  /**
   * Get trainer performance summary
   */
  async getTrainerPerformance(userId, startDate, endDate) {
    const result = await this.db.query(`
      SELECT 
        COUNT(DISTINCT CASE WHEN s.status = 'completed' THEN s.id END) as sessions_completed,
        COUNT(DISTINCT sp.client_id) as active_clients,
        SUM(CASE WHEN p.payment_status = 'completed' THEN p.amount ELSE 0 END) as total_revenue,
        AVG(r.rating) as avg_rating,
        COUNT(a.id) as achievements_awarded
      FROM users u
      LEFT JOIN sessions s ON s.trainer_id = u.id AND s.start_time BETWEEN $2 AND $3
      LEFT JOIN session_participants sp ON s.id = sp.session_id
      LEFT JOIN payments p ON p.trainer_id = u.id AND p.created_at BETWEEN $2 AND $3
      LEFT JOIN reviews r ON r.trainer_id = u.id AND r.created_at BETWEEN $2 AND $3
      LEFT JOIN achievements a ON a.user_id IN (
        SELECT DISTINCT sp.client_id FROM session_participants sp
        JOIN sessions s ON s.id = sp.session_id WHERE s.trainer_id = u.id
      ) AND a.created_at BETWEEN $2 AND $3
      WHERE u.id = $1
    `, [userId, startDate, endDate]);

    return result.rows[0] || {};
  }

  /**
   * Generate CSV export
   */
  async generateCSVExport(userId, reportType, startDate, endDate) {
    let data = [];
    let headers = [];

    try {
      switch (reportType) {
        case 'client_engagement':
          data = await this.getClientEngagement(userId, startDate, endDate);
          headers = ['Client ID', 'First Name', 'Email', 'Sessions Attended', 'Sessions Completed', 'Habits Logged', 'Milestones Reached', 'Last Activity'];
          break;
        case 'revenue':
          data = await this.getRevenueMetrics(userId, startDate, endDate);
          headers = ['Payment Date', 'Transaction Count', 'Daily Revenue', 'Completed Revenue', 'Pending Revenue'];
          break;
        case 'program_completion':
          data = await this.getProgramCompletion(userId, startDate, endDate);
          headers = ['Program ID', 'Program Name', 'Enrollments', 'Completions', 'Completion Rate %', 'Avg Duration Days', 'Last Update'];
          break;
        case 'session_stats':
          data = await this.getSessionStats(userId, startDate, endDate);
          headers = ['Session Type', 'Total Sessions', 'Completed', 'Cancelled', 'No Show', 'Avg Duration Hours', 'Unique Clients'];
          break;
        default:
          throw new Error('Invalid report type');
      }

      // Convert to CSV format
      const csv = this.convertToCSV(data, headers);

      // Save to file
      const fileName = `report_${reportType}_${Date.now()}.csv`;
      const filePath = path.join(os.tmpdir(), fileName);
      
      await new Promise((resolve, reject) => {
        createWriteStream(filePath).write(csv, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      // Store export info in database
      const exportResult = await this.db.query(`
        INSERT INTO analytics_exports 
        (user_id, export_type, report_type, start_date, end_date, file_path, file_size_bytes, generation_status, completed_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'completed', NOW())
        RETURNING *
      `, [userId, 'csv', reportType, startDate, endDate, filePath, csv.length]);

      return {
        success: true,
        export: exportResult.rows[0],
        filePath: filePath,
        fileName: fileName
      };
    } catch (error) {
      console.error('Error generating CSV export:', error);
      throw error;
    }
  }

  /**
   * Generate PDF export
   */
  async generatePDFExport(userId, reportType, startDate, endDate) {
    try {
      const doc = new PDFDocument();
      const fileName = `report_${reportType}_${Date.now()}.pdf`;
      const filePath = path.join(os.tmpdir(), fileName);
      const stream = createWriteStream(filePath);

      doc.pipe(stream);

      // Title
      doc.fontSize(24).text(`${reportType.replace(/_/g, ' ').toUpperCase()} Report`, { align: 'center' });
      doc.fontSize(12).text(`Period: ${startDate} to ${endDate}`, { align: 'center' });
      doc.moveDown();

      // Get data based on report type
      let data = [];
      switch (reportType) {
        case 'client_engagement':
          data = await this.getClientEngagement(userId, startDate, endDate);
          this.addClientEngagementTable(doc, data);
          break;
        case 'revenue':
          data = await this.getRevenueMetrics(userId, startDate, endDate);
          this.addRevenueTable(doc, data);
          break;
        case 'program_completion':
          data = await this.getProgramCompletion(userId, startDate, endDate);
          this.addProgramCompletionTable(doc, data);
          break;
        case 'session_stats':
          data = await this.getSessionStats(userId, startDate, endDate);
          this.addSessionStatsTable(doc, data);
          break;
      }

      // Summary
      doc.moveDown();
      doc.fontSize(12).text(`Generated on ${new Date().toLocaleString()}`, { align: 'right' });

      doc.end();

      // Wait for stream to finish
      await new Promise((resolve, reject) => {
        stream.on('finish', resolve);
        stream.on('error', reject);
      });

      // Store export info in database
      const exportResult = await this.db.query(`
        INSERT INTO analytics_exports 
        (user_id, export_type, report_type, start_date, end_date, file_path, file_size_bytes, generation_status, completed_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'completed', NOW())
        RETURNING *
      `, [userId, 'pdf', reportType, startDate, endDate, filePath, 0]); // File size would need to be determined

      return {
        success: true,
        export: exportResult.rows[0],
        filePath: filePath,
        fileName: fileName
      };
    } catch (error) {
      console.error('Error generating PDF export:', error);
      throw error;
    }
  }

  /**
   * Convert data to CSV format
   */
  convertToCSV(data, headers) {
    let csv = headers.join(',') + '\n';

    for (const row of data) {
      const values = headers.map(header => {
        const key = header.toLowerCase().replace(/ /g, '_');
        const value = row[key];
        return value !== null && value !== undefined ? `"${value}"` : '';
      });
      csv += values.join(',') + '\n';
    }

    return csv;
  }

  /**
   * Add client engagement table to PDF
   */
  addClientEngagementTable(doc, data) {
    doc.fontSize(14).text('Client Engagement', { underline: true });
    doc.moveDown();

    const tableTop = doc.y;
    const col1X = 50;
    const col2X = 150;
    const col3X = 250;
    const col4X = 350;

    // Headers
    doc.fontSize(10).text('Client Name', col1X, tableTop);
    doc.text('Sessions', col2X, tableTop);
    doc.text('Habits Logged', col3X, tableTop);
    doc.text('Milestones', col4X, tableTop);

    doc.moveTo(col1X, tableTop + 20).lineTo(500, tableTop + 20).stroke();

    let y = tableTop + 25;
    for (const row of data.slice(0, 10)) {
      doc.fontSize(9).text(row.first_name || 'N/A', col1X, y);
      doc.text(row.sessions_completed || 0, col2X, y);
      doc.text(row.habits_logged || 0, col3X, y);
      doc.text(row.milestones_reached || 0, col4X, y);
      y += 20;
    }
  }

  /**
   * Add revenue table to PDF
   */
  addRevenueTable(doc, data) {
    doc.fontSize(14).text('Revenue Report', { underline: true });
    doc.moveDown();

    let total = 0;
    for (const row of data) {
      total += row.daily_revenue || 0;
      doc.fontSize(10).text(`${row.payment_date}: £${(row.daily_revenue || 0).toFixed(2)}`);
    }

    doc.moveDown();
    doc.fontSize(12).text(`Total Revenue: £${total.toFixed(2)}`, { bold: true });
  }

  /**
   * Add program completion table to PDF
   */
  addProgramCompletionTable(doc, data) {
    doc.fontSize(14).text('Program Completion', { underline: true });
    doc.moveDown();

    for (const row of data) {
      doc.fontSize(10).text(`${row.name}: ${row.completion_rate || 0}% completion (${row.completions}/${row.enrollments})`);
    }
  }

  /**
   * Add session stats table to PDF
   */
  addSessionStatsTable(doc, data) {
    doc.fontSize(14).text('Session Statistics', { underline: true });
    doc.moveDown();

    for (const row of data) {
      doc.fontSize(10).text(`${row.session_type}: ${row.total_sessions} sessions (${row.completed_sessions} completed)`);
    }
  }

  /**
   * Generate weekly report
   */
  async generateWeeklyReport(userId) {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);

    const performance = await this.getTrainerPerformance(userId, startDate, endDate);
    const engagement = await this.getClientEngagement(userId, startDate, endDate);
    const revenue = await this.getRevenueMetrics(userId, startDate, endDate);

    return {
      period: `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`,
      summary: {
        sessionsCompleted: performance.sessions_completed || 0,
        activeClients: performance.active_clients || 0,
        totalRevenue: performance.total_revenue || 0,
        topClients: engagement.slice(0, 5)
      },
      metrics: performance
    };
  }

  /**
   * Generate monthly report
   */
  async generateMonthlyReport(userId) {
    const endDate = new Date();
    const startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1);

    const performance = await this.getTrainerPerformance(userId, startDate, endDate);
    const engagement = await this.getClientEngagement(userId, startDate, endDate);
    const revenue = await this.getRevenueMetrics(userId, startDate, endDate);
    const programs = await this.getProgramCompletion(userId, startDate, endDate);

    return {
      period: `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`,
      summary: {
        sessionsCompleted: performance.sessions_completed || 0,
        activeClients: performance.active_clients || 0,
        totalRevenue: performance.total_revenue || 0,
        topPrograms: programs.slice(0, 3)
      },
      metrics: performance,
      engagementMetrics: {
        totalClients: engagement.length,
        avgSessionsPerClient: engagement.length > 0 
          ? Math.round(engagement.reduce((sum, c) => sum + c.sessions_completed, 0) / engagement.length) 
          : 0
      }
    };
  }

  /**
   * Schedule automated report
   */
  async scheduleReport(userId, reportType, frequency, email) {
    const nextGenerationAt = this.calculateNextGenerationTime(frequency);

    const result = await this.db.query(`
      INSERT INTO report_schedules 
      (user_id, report_type, frequency, email_recipients, next_generation_at, is_active)
      VALUES ($1, $2, $3, $4, $5, true)
      RETURNING *
    `, [userId, reportType, frequency, `{${email}}`, nextGenerationAt]);

    return result.rows[0];
  }

  /**
   * Calculate next generation time based on frequency
   */
  calculateNextGenerationTime(frequency) {
    const now = new Date();
    const nextTime = new Date(now);
    nextTime.setHours(6, 0, 0, 0); // 6 AM UTC

    if (frequency === 'daily') {
      if (nextTime <= now) nextTime.setDate(nextTime.getDate() + 1);
    } else if (frequency === 'weekly') {
      // Next Monday
      const dayOfWeek = nextTime.getDay();
      const diff = (1 - dayOfWeek + 7) % 7;
      if (diff === 0 && nextTime <= now) nextTime.setDate(nextTime.getDate() + 7);
      else nextTime.setDate(nextTime.getDate() + diff);
    } else if (frequency === 'monthly') {
      // First of next month
      nextTime.setMonth(nextTime.getMonth() + 1);
      nextTime.setDate(1);
    }

    return nextTime;
  }
}

module.exports = AnalyticsReportingService;
