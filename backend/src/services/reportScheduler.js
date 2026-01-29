// Report Scheduler Service
// Handles automated weekly/monthly report generation and distribution

const db = require('../db/db');
const reportGenerationService = require('./reportGenerationService');
const notificationService = require('./notificationService');

class ReportScheduler {
  constructor() {
    this.jobs = new Map();
    this.isRunning = false;
  }

  /**
   * Initialize the scheduler and start monitoring
   */
  async initialize() {
    try {
      console.log('Initializing Report Scheduler...');
      this.isRunning = true;
      
      // Load scheduled reports from database
      await this.loadScheduledReports();
      
      // Start scheduler loop (runs every minute)
      this.startSchedulerLoop();
      
      console.log('Report Scheduler initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Report Scheduler:', error);
      throw error;
    }
  }

  /**
   * Start the main scheduler loop
   * Checks every minute for reports that need generation
   */
  startSchedulerLoop() {
    setInterval(async () => {
      try {
        await this.checkAndGenerateScheduledReports();
      } catch (error) {
        console.error('Error in scheduler loop:', error);
      }
    }, 60000); // Check every minute
  }

  /**
   * Load all scheduled reports from database
   */
  async loadScheduledReports() {
    try {
      const result = await db.query(
        `SELECT id, user_id, report_type, frequency, last_generated, next_scheduled, is_active
         FROM scheduled_reports
         WHERE is_active = true
         ORDER BY next_scheduled ASC`
      );

      console.log(`Loaded ${result.rows.length} scheduled reports from database`);
      return result.rows;
    } catch (error) {
      console.error('Error loading scheduled reports:', error);
      throw error;
    }
  }

  /**
   * Check and generate reports that are due
   */
  async checkAndGenerateScheduledReports() {
    try {
      const now = new Date();
      
      const result = await db.query(
        `SELECT id, user_id, report_type, frequency, template_id, period_start, period_end
         FROM scheduled_reports
         WHERE is_active = true
         AND next_scheduled <= $1
         ORDER BY next_scheduled ASC`,
        [now]
      );

      if (result.rows.length === 0) {
        return; // No reports to generate
      }

      console.log(`Generating ${result.rows.length} scheduled reports...`);

      for (const report of result.rows) {
        try {
          await this.generateAndScheduleNextReport(report);
        } catch (error) {
          console.error(`Error generating report ${report.id}:`, error);
          // Continue with next report even if one fails
        }
      }
    } catch (error) {
      console.error('Error checking scheduled reports:', error);
    }
  }

  /**
   * Generate a scheduled report and schedule the next one
   */
  async generateAndScheduleNextReport(scheduledReport) {
    const { id, user_id, report_type, frequency, template_id } = scheduledReport;
    
    try {
      console.log(`Generating report: ${report_type} for user ${user_id}`);

      // Calculate period based on frequency
      const { startDate, endDate } = this.calculateReportPeriod(frequency);

      // Generate the report
      let reportData;
      
      if (report_type === 'client_progress') {
        reportData = await reportGenerationService.generateClientProgressReport(
          user_id,
          startDate,
          endDate,
          'csv'
        );
      } else if (report_type === 'trainer_revenue') {
        reportData = await reportGenerationService.generateTrainerRevenueReport(
          user_id,
          startDate,
          endDate,
          'csv'
        );
      } else if (report_type === 'program_effectiveness') {
        reportData = await reportGenerationService.generateProgramEffectivenessReport(
          user_id,
          startDate,
          endDate,
          'csv'
        );
      }

      // Save the generated report
      const savedReport = await reportGenerationService.saveReport(
        user_id,
        report_type,
        reportData,
        startDate,
        endDate,
        true // is_automated flag
      );

      // Send notification to user
      await this.notifyReportGenerated(user_id, report_type, savedReport.id);

      // Schedule next report
      const nextScheduled = this.calculateNextScheduleTime(frequency);
      
      await db.query(
        `UPDATE scheduled_reports
         SET last_generated = $1, next_scheduled = $2
         WHERE id = $3`,
        [new Date(), nextScheduled, id]
      );

      console.log(`Report ${id} generated and next scheduled for ${nextScheduled}`);
    } catch (error) {
      console.error(`Failed to generate scheduled report ${id}:`, error);
      
      // Log error in database
      await db.query(
        `UPDATE scheduled_reports
         SET last_error = $1, error_count = error_count + 1
         WHERE id = $2`,
        [error.message, id]
      );

      throw error;
    }
  }

  /**
   * Calculate the period for the report (start and end dates)
   */
  calculateReportPeriod(frequency) {
    const endDate = new Date();
    let startDate = new Date();

    if (frequency === 'weekly') {
      startDate.setDate(endDate.getDate() - 7);
    } else if (frequency === 'monthly') {
      startDate.setMonth(endDate.getMonth() - 1);
    } else if (frequency === 'daily') {
      startDate.setDate(endDate.getDate() - 1);
    } else if (frequency === 'quarterly') {
      startDate.setMonth(endDate.getMonth() - 3);
    }

    return { startDate, endDate };
  }

  /**
   * Calculate the next scheduled time based on frequency
   */
  calculateNextScheduleTime(frequency) {
    const now = new Date();
    let nextTime = new Date(now);

    if (frequency === 'daily') {
      nextTime.setDate(nextTime.getDate() + 1);
      nextTime.setHours(9, 0, 0, 0); // 9am
    } else if (frequency === 'weekly') {
      // Next Monday at 9am
      const daysUntilMonday = (1 - now.getDay() + 7) % 7 || 7;
      nextTime.setDate(nextTime.getDate() + daysUntilMonday);
      nextTime.setHours(9, 0, 0, 0);
    } else if (frequency === 'monthly') {
      // 1st of next month at 9am
      nextTime.setMonth(nextTime.getMonth() + 1);
      nextTime.setDate(1);
      nextTime.setHours(9, 0, 0, 0);
    } else if (frequency === 'quarterly') {
      // 1st of next quarter at 9am
      const currentMonth = nextTime.getMonth();
      const nextQuarterMonth = Math.floor((currentMonth + 3) / 3) * 3;
      nextTime.setMonth(nextQuarterMonth);
      nextTime.setDate(1);
      nextTime.setHours(9, 0, 0, 0);
    }

    return nextTime;
  }

  /**
   * Schedule a new recurring report
   */
  async scheduleReport(userId, reportType, frequency, templateId = null) {
    try {
      // Validate inputs
      if (!['daily', 'weekly', 'monthly', 'quarterly'].includes(frequency)) {
        throw new Error(`Invalid frequency: ${frequency}`);
      }

      if (!['client_progress', 'trainer_revenue', 'program_effectiveness'].includes(reportType)) {
        throw new Error(`Invalid report type: ${reportType}`);
      }

      // Check if report is already scheduled
      const existing = await db.query(
        `SELECT id FROM scheduled_reports
         WHERE user_id = $1 AND report_type = $2 AND frequency = $3 AND is_active = true`,
        [userId, reportType, frequency]
      );

      if (existing.rows.length > 0) {
        throw new Error('Report with this configuration already scheduled');
      }

      // Calculate first schedule time (time should be set to 9am today if before 9am, next day otherwise)
      const now = new Date();
      const firstSchedule = new Date(now);
      
      if (now.getHours() >= 9) {
        firstSchedule.setDate(firstSchedule.getDate() + 1);
      }
      firstSchedule.setHours(9, 0, 0, 0);

      // Create scheduled report
      const result = await db.query(
        `INSERT INTO scheduled_reports
         (user_id, report_type, frequency, template_id, next_scheduled, is_active, created_at)
         VALUES ($1, $2, $3, $4, $5, true, NOW())
         RETURNING id, user_id, report_type, frequency, next_scheduled`,
        [userId, reportType, frequency, templateId]
      );

      const scheduled = result.rows[0];
      console.log(`Report scheduled for user ${userId}: ${reportType} (${frequency})`);

      return {
        success: true,
        scheduledReportId: scheduled.id,
        nextScheduled: scheduled.next_scheduled,
        message: `${reportType} report scheduled for ${frequency} delivery`,
      };
    } catch (error) {
      console.error('Error scheduling report:', error);
      throw error;
    }
  }

  /**
   * Cancel a scheduled report
   */
  async cancelScheduledReport(scheduledReportId) {
    try {
      const result = await db.query(
        `UPDATE scheduled_reports
         SET is_active = false, cancelled_at = NOW()
         WHERE id = $1
         RETURNING id, report_type, user_id`,
        [scheduledReportId]
      );

      if (result.rows.length === 0) {
        throw new Error('Scheduled report not found');
      }

      const cancelled = result.rows[0];
      console.log(`Scheduled report ${scheduledReportId} cancelled`);

      return {
        success: true,
        message: `${cancelled.report_type} report schedule cancelled`,
      };
    } catch (error) {
      console.error('Error cancelling scheduled report:', error);
      throw error;
    }
  }

  /**
   * Get all scheduled reports for a user
   */
  async getUserScheduledReports(userId) {
    try {
      const result = await db.query(
        `SELECT id, user_id, report_type, frequency, template_id, last_generated, next_scheduled,
                error_count, is_active, created_at, cancelled_at
         FROM scheduled_reports
         WHERE user_id = $1
         ORDER BY is_active DESC, next_scheduled ASC`,
        [userId]
      );

      return {
        total: result.rows.length,
        reports: result.rows.map(row => ({
          id: row.id,
          reportType: row.report_type,
          frequency: row.frequency,
          nextScheduled: row.next_scheduled,
          lastGenerated: row.last_generated,
          isActive: row.is_active,
          status: row.error_count > 0 ? 'error' : 'active',
          errorCount: row.error_count,
        })),
      };
    } catch (error) {
      console.error('Error retrieving scheduled reports:', error);
      throw error;
    }
  }

  /**
   * Notify user that their report was generated
   */
  async notifyReportGenerated(userId, reportType, reportId) {
    try {
      const user = await db.query(
        `SELECT email, first_name FROM users WHERE id = $1`,
        [userId]
      );

      if (user.rows.length === 0) {
        return;
      }

      const userEmail = user.rows[0].email;
      const userName = user.rows[0].first_name;
      const reportLabel = this.getReportLabel(reportType);

      // Send email notification via notificationService
      await notificationService.sendEmail({
        to: userEmail,
        subject: `Your ${reportLabel} Report is Ready`,
        template: 'report_generated',
        data: {
          name: userName,
          reportType: reportLabel,
          reportId: reportId,
          downloadUrl: `${process.env.APP_URL || 'https://localhost:3000'}/analytics/reports/${reportId}/download`,
        },
      });

      console.log(`Notification sent to ${userEmail} for report ${reportId}`);
    } catch (error) {
      console.error('Error sending report notification:', error);
      // Don't throw - notifications are not critical
    }
  }

  /**
   * Get human-readable report label
   */
  getReportLabel(reportType) {
    const labels = {
      client_progress: 'Client Progress',
      trainer_revenue: 'Trainer Revenue',
      program_effectiveness: 'Program Effectiveness',
    };
    return labels[reportType] || reportType;
  }

  /**
   * Get scheduler status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      jobsScheduled: this.jobs.size,
      status: this.isRunning ? 'active' : 'inactive',
    };
  }

  /**
   * Shutdown the scheduler gracefully
   */
  shutdown() {
    console.log('Shutting down Report Scheduler...');
    this.isRunning = false;
    // Clear all jobs
    this.jobs.clear();
    console.log('Report Scheduler shut down');
  }
}

// Create singleton instance
const reportScheduler = new ReportScheduler();

module.exports = reportScheduler;
