// Report Generation Service
// Generates reports in PDF, CSV, and Excel formats
// All currency values in GBP (British Pounds - £)

const db = require('../db/db');
const analyticsService = require('./analyticsService');
const fs = require('fs');
const path = require('path');

// CSV generation utility
const createCSVContent = (headers, rows) => {
  const headerRow = headers.join(',');
  const dataRows = rows.map(row => {
    return headers.map(header => {
      const value = row[header] || '';
      // Escape quotes and wrap in quotes if contains comma or quote
      if (value === null || value === undefined) return '';
      const stringValue = String(value);
      if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    }).join(',');
  });
  return [headerRow, ...dataRows].join('\n');
};

class ReportGenerationService {
  /**
   * Generate client progress report
   * @param {string} clientId - Client UUID
   * @param {Date} startDate - Period start
   * @param {Date} endDate - Period end
   * @param {string} format - Output format (pdf, csv, xlsx)
   * @returns {Promise<Object>} Report data
   */
  async generateClientProgressReport(clientId, startDate, endDate, format = 'pdf') {
    try {
      const metrics = await analyticsService.getClientProgressMetrics(clientId, startDate, endDate);
      
      // Get client details
      const clientResult = await db.query(
        'SELECT u.first_name, u.last_name, u.email FROM users u WHERE u.id = $1',
        [clientId]
      );

      if (!clientResult.rows.length) {
        throw new Error('Client not found');
      }

      const client = clientResult.rows[0];

      const reportData = {
        type: 'client_progress',
        title: `Progress Report: ${client.first_name} ${client.last_name}`,
        generatedDate: new Date(),
        period: { start: startDate, end: endDate },
        client: {
          id: clientId,
          name: `${client.first_name} ${client.last_name}`,
          email: client.email,
        },
        metrics,
        format,
      };

      switch (format) {
        case 'csv':
          return this.generateClientProgressCSV(reportData);
        case 'xlsx':
          return this.generateClientProgressExcel(reportData);
        case 'pdf':
          return this.generateClientProgressPDF(reportData);
        default:
          return reportData;
      }
    } catch (error) {
      console.error('Error generating client progress report:', error);
      throw error;
    }
  }

  /**
   * Generate trainer revenue report
   * @param {string} trainerId - Trainer UUID
   * @param {Date} startDate - Period start
   * @param {Date} endDate - Period end
   * @param {string} format - Output format
   * @returns {Promise<Object>} Report data
   */
  async generateTrainerRevenueReport(trainerId, startDate, endDate, format = 'pdf') {
    try {
      const metrics = await analyticsService.getTrainerRevenue(trainerId, startDate, endDate);
      const monthlyTrend = await analyticsService.getRevenueByMonth(trainerId, 12);

      // Get trainer details
      const trainerResult = await db.query(
        'SELECT u.first_name, u.last_name, u.email FROM users u WHERE u.id = $1',
        [trainerId]
      );

      if (!trainerResult.rows.length) {
        throw new Error('Trainer not found');
      }

      const trainer = trainerResult.rows[0];

      const reportData = {
        type: 'trainer_revenue',
        title: `Revenue Report: ${trainer.first_name} ${trainer.last_name}`,
        generatedDate: new Date(),
        period: { start: startDate, end: endDate },
        trainer: {
          id: trainerId,
          name: `${trainer.first_name} ${trainer.last_name}`,
          email: trainer.email,
        },
        metrics,
        monthlyTrend,
        format,
      };

      switch (format) {
        case 'csv':
          return this.generateTrainerRevenueCSV(reportData);
        case 'xlsx':
          return this.generateTrainerRevenueExcel(reportData);
        case 'pdf':
          return this.generateTrainerRevenuePDF(reportData);
        default:
          return reportData;
      }
    } catch (error) {
      console.error('Error generating trainer revenue report:', error);
      throw error;
    }
  }

  /**
   * Generate program effectiveness report
   * @param {string} programId - Program UUID
   * @param {string} format - Output format
   * @returns {Promise<Object>} Report data
   */
  async generateProgramEffectivenessReport(programId, format = 'pdf') {
    try {
      const metrics = await analyticsService.getProgramEffectiveness(programId);

      // Get program details
      const programResult = await db.query(
        'SELECT p.id, p.name, p.description, p.program_type, u.first_name, u.last_name FROM programs p JOIN users u ON p.trainer_id = u.id WHERE p.id = $1',
        [programId]
      );

      if (!programResult.rows.length) {
        throw new Error('Program not found');
      }

      const program = programResult.rows[0];

      const reportData = {
        type: 'program_effectiveness',
        title: `Program Analysis: ${program.name}`,
        generatedDate: new Date(),
        program: {
          id: program.id,
          name: program.name,
          description: program.description,
          type: program.program_type,
          trainer: `${program.first_name} ${program.last_name}`,
        },
        metrics,
        format,
      };

      switch (format) {
        case 'csv':
          return this.generateProgramEffectivenessCSV(reportData);
        case 'xlsx':
          return this.generateProgramEffectivenessExcel(reportData);
        case 'pdf':
          return this.generateProgramEffectivenessPDF(reportData);
        default:
          return reportData;
      }
    } catch (error) {
      console.error('Error generating program effectiveness report:', error);
      throw error;
    }
  }

  /**
   * Generate client progress CSV
   */
  async generateClientProgressCSV(reportData) {
    const { client, metrics, period } = reportData;

    const rows = [
      { field: 'Client Name', value: client.name },
      { field: 'Email', value: client.email },
      { field: 'Report Period', value: `${period.start.toISOString().split('T')[0]} to ${period.end.toISOString().split('T')[0]}` },
      { field: '', value: '' },
      { field: 'SESSIONS', value: '' },
      { field: 'Sessions Completed', value: metrics.sessions.completed },
      { field: 'Sessions Booked', value: metrics.sessions.booked },
      { field: 'Sessions Missed', value: metrics.sessions.missed },
      { field: 'Completion Rate (%)', value: metrics.sessions.completionRate },
      { field: '', value: '' },
      { field: 'PROGRAMS', value: '' },
      { field: 'Programs Active', value: metrics.programs.active },
      { field: 'Programs Completed', value: metrics.programs.completed },
      { field: 'Programs Total', value: metrics.programs.total },
      { field: '', value: '' },
      { field: 'ACHIEVEMENTS', value: '' },
      { field: 'Badges Earned', value: metrics.achievements.earned },
      { field: '', value: '' },
      { field: 'HABITS', value: '' },
      { field: 'Active Habits', value: metrics.habits.active },
      { field: 'Habit Completions', value: metrics.habits.completions },
      { field: 'Average Streak', value: metrics.habits.averageStreak },
      { field: '', value: '' },
      { field: 'ENGAGEMENT', value: '' },
      { field: 'Engagement Score (0-100)', value: metrics.engagement.score },
    ];

    return createCSVContent(['field', 'value'], rows);
  }

  /**
   * Generate trainer revenue CSV
   */
  async generateTrainerRevenueCSV(reportData) {
    const { trainer, metrics, monthlyTrend } = reportData;

    const rows = [
      { field: 'Trainer Name', value: trainer.name },
      { field: 'Email', value: trainer.email },
      { field: '', value: '' },
      { field: 'REVENUE SUMMARY', value: '' },
      { field: 'Total Revenue (GBP)', value: `£${metrics.revenue.total.toFixed(2)}` },
      { field: 'Total Refunded (GBP)', value: `£${metrics.revenue.refunded.toFixed(2)}` },
      { field: 'Net Revenue (GBP)', value: `£${metrics.revenue.net.toFixed(2)}` },
      { field: '', value: '' },
      { field: 'PAYMENTS', value: '' },
      { field: 'Completed Payments', value: metrics.payments.completed },
      { field: 'Refunds Issued', value: metrics.payments.refunded },
      { field: '', value: '' },
      { field: 'SUBSCRIPTIONS', value: '' },
      { field: 'Active Subscriptions', value: metrics.subscriptions.active },
      { field: 'Expired Subscriptions', value: metrics.subscriptions.expired },
      { field: 'Cancelled Subscriptions', value: metrics.subscriptions.cancelled },
      { field: '', value: '' },
      { field: 'MONTHLY TREND', value: '' },
    ];

    // Add monthly data
    monthlyTrend.forEach(month => {
      rows.push({
        field: new Date(month.month).toLocaleDateString(),
        value: `£${month.net.toFixed(2)}`,
      });
    });

    return createCSVContent(['field', 'value'], rows);
  }

  /**
   * Generate program effectiveness CSV
   */
  async generateProgramEffectivenessCSV(reportData) {
    const { program, metrics } = reportData;

    const rows = [
      { field: 'Program Name', value: program.name },
      { field: 'Program Type', value: program.type },
      { field: 'Trainer', value: program.trainer },
      { field: '', value: '' },
      { field: 'ENROLLMENT', value: '' },
      { field: 'Total Enrollments', value: metrics.enrollment.total },
      { field: 'Completed', value: metrics.enrollment.completed },
      { field: 'Completion Rate (%)', value: metrics.enrollment.completionRate },
      { field: 'Dropout Rate (%)', value: metrics.enrollment.dropoutRate },
      { field: '', value: '' },
      { field: 'PROGRESSION', value: '' },
      { field: 'Average Completion (%)', value: metrics.progression.averageCompletion },
      { field: 'Max Completion (%)', value: metrics.progression.maxCompletion },
      { field: 'Min Completion (%)', value: metrics.progression.minCompletion },
      { field: '', value: '' },
      { field: 'SESSIONS', value: '' },
      { field: 'Total Sessions', value: metrics.sessions.total },
      { field: 'Attended', value: metrics.sessions.attended },
      { field: 'No-shows', value: metrics.sessions.noShows },
      { field: 'Attendance Rate (%)', value: metrics.sessions.attendanceRate },
    ];

    return createCSVContent(['field', 'value'], rows);
  }

  /**
   * PDF generation stubs - full implementation would use a PDF library
   */
  generateClientProgressPDF(reportData) {
    // TODO: Implement with pdfkit or similar
    return {
      content: this.generateClientProgressCSV(reportData),
      format: 'csv',
      message: 'PDF generation to be implemented with pdfkit',
    };
  }

  generateTrainerRevenuePDF(reportData) {
    return {
      content: this.generateTrainerRevenueCSV(reportData),
      format: 'csv',
      message: 'PDF generation to be implemented with pdfkit',
    };
  }

  generateProgramEffectivenessPDF(reportData) {
    return {
      content: this.generateProgramEffectivenessCSV(reportData),
      format: 'csv',
      message: 'PDF generation to be implemented with pdfkit',
    };
  }

  /**
   * Excel generation stubs - full implementation would use exceljs
   */
  generateClientProgressExcel(reportData) {
    return {
      content: this.generateClientProgressCSV(reportData),
      format: 'csv',
      message: 'Excel generation to be implemented with exceljs',
    };
  }

  generateTrainerRevenueExcel(reportData) {
    return {
      content: this.generateTrainerRevenueCSV(reportData),
      format: 'csv',
      message: 'Excel generation to be implemented with exceljs',
    };
  }

  generateProgramEffectivenessExcel(reportData) {
    return {
      content: this.generateProgramEffectivenessCSV(reportData),
      format: 'csv',
      message: 'Excel generation to be implemented with exceljs',
    };
  }

  /**
   * Save report to database
   * @param {string} userId - User UUID
   * @param {string} reportType - Type of report
   * @param {Object} reportData - Report data
   * @param {Date} startDate - Period start
   * @param {Date} endDate - Period end
   * @returns {Promise<Object>} Saved report record
   */
  async saveReport(userId, reportType, reportData, startDate, endDate) {
    try {
      const result = await db.query(
        `INSERT INTO reports (
          user_id, report_type, file_format, status, period_start, period_end, data
        ) VALUES ($1, $2, $3, 'completed', $4, $5, $6)
        RETURNING *`,
        [
          userId,
          reportType,
          reportData.format || 'json',
          startDate,
          endDate,
          JSON.stringify(reportData),
        ]
      );

      return result.rows[0];
    } catch (error) {
      console.error('Error saving report:', error);
      throw error;
    }
  }

  /**
   * Schedule automated report generation
   * @param {string} trainerId - Trainer UUID
   * @param {string} reportType - Type of report
   * @param {string} frequency - 'weekly' or 'monthly'
   * @returns {Promise<Object>} Scheduled report
   */
  async scheduleAutomatedReport(trainerId, reportType, frequency = 'weekly') {
    try {
      let scheduledFor;
      if (frequency === 'weekly') {
        // Schedule for every Monday
        const today = new Date();
        const daysUntilMonday = (1 - today.getDay() + 7) % 7 || 7;
        scheduledFor = new Date(today.setDate(today.getDate() + daysUntilMonday));
      } else if (frequency === 'monthly') {
        // Schedule for first day of next month
        const today = new Date();
        scheduledFor = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      }

      const result = await db.query(
        `INSERT INTO reports (
          user_id, report_type, status, is_automated, scheduled_for
        ) VALUES ($1, $2, 'pending', true, $3)
        RETURNING *`,
        [trainerId, reportType, scheduledFor]
      );

      return result.rows[0];
    } catch (error) {
      console.error('Error scheduling automated report:', error);
      throw error;
    }
  }
}

module.exports = new ReportGenerationService();
