const express = require('express');
const router = express.Router();
const OfflineSyncService = require('../services/offlineSyncService');
const AnalyticsReportingService = require('../services/analyticsReportingService');
const db = require('../db/db');

// Lazy initialization of services
let offlineSyncService;
let analyticsService;

function getServices() {
  if (!offlineSyncService) {
    offlineSyncService = new OfflineSyncService(db);
  }
  if (!analyticsService) {
    analyticsService = new AnalyticsReportingService(db);
  }
  return { offlineSyncService, analyticsService };
}

/**
 * OFFLINE SYNC ENDPOINTS
 */

/**
 * POST /api/offline/sync-queue
 * Add item to offline sync queue
 */
router.post('/sync-queue', async (req, res) => {
  try {
    const userId = req.user.id;
    const { actionType, resourceType, resourceId, payload } = req.body;
    const { offlineSyncService } = getServices();

    if (!actionType || !resourceType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: actionType, resourceType'
      });
    }

    const item = await offlineSyncService.addToSyncQueue(
      userId,
      actionType,
      resourceType,
      resourceId,
      payload
    );

    res.json({
      success: true,
      item: item,
      message: 'Added to sync queue'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/offline/sync
 * Sync all pending items
 */
router.post('/sync', async (req, res) => {
  try {
    const userId = req.user.id;
    const { offlineSyncService } = getServices();

    const result = await offlineSyncService.syncPendingItems(userId);

    res.json({
      success: true,
      result: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/offline/sync-status
 * Get sync status
 */
router.get('/sync-status', async (req, res) => {
  try {
    const userId = req.user.id;
    const { offlineSyncService } = getServices();

    const status = await offlineSyncService.getSyncStatus(userId);

    res.json({
      success: true,
      status: status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/offline/failed-items
 * Get failed sync items
 */
router.get('/failed-items', async (req, res) => {
  try {
    const userId = req.user.id;
    const { offlineSyncService } = getServices();

    const items = await offlineSyncService.getFailedItems(userId);

    res.json({
      success: true,
      items: items,
      count: items.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/offline/retry/:itemId
 * Retry failed sync item
 */
router.post('/retry/:itemId', async (req, res) => {
  try {
    const userId = req.user.id;
    const { itemId } = req.params;
    const { offlineSyncService } = getServices();

    const result = await offlineSyncService.retryFailedItem(userId, itemId);

    res.json({
      success: true,
      result: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * ANALYTICS & REPORTING ENDPOINTS
 */

/**
 * GET /api/reporting/client-engagement
 * Get client engagement metrics
 */
router.get('/analytics/client-engagement', async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    const { analyticsService } = getServices();

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: startDate, endDate'
      });
    }

    const metrics = await analyticsService.getClientEngagement(userId, startDate, endDate);

    res.json({
      success: true,
      reportType: 'client_engagement',
      startDate,
      endDate,
      metrics: metrics,
      count: metrics.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/reporting/revenue
 * Get revenue metrics
 */
router.get('/analytics/revenue', async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    const { analyticsService } = getServices();

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: startDate, endDate'
      });
    }

    const metrics = await analyticsService.getRevenueMetrics(userId, startDate, endDate);

    const total = metrics.reduce((sum, m) => sum + (m.daily_revenue || 0), 0);

    res.json({
      success: true,
      reportType: 'revenue',
      startDate,
      endDate,
      metrics: metrics,
      totalRevenue: total,
      count: metrics.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/reporting/program-completion
 * Get program completion metrics
 */
router.get('/analytics/program-completion', async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    const { analyticsService } = getServices();

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: startDate, endDate'
      });
    }

    const metrics = await analyticsService.getProgramCompletion(userId, startDate, endDate);

    res.json({
      success: true,
      reportType: 'program_completion',
      startDate,
      endDate,
      metrics: metrics,
      count: metrics.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/reporting/session-stats
 * Get session statistics
 */
router.get('/analytics/session-stats', async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    const { analyticsService } = getServices();

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: startDate, endDate'
      });
    }

    const metrics = await analyticsService.getSessionStats(userId, startDate, endDate);

    res.json({
      success: true,
      reportType: 'session_stats',
      startDate,
      endDate,
      metrics: metrics,
      count: metrics.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/reporting/trainer-performance
 * Get trainer performance summary
 */
router.get('/analytics/trainer-performance', async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    const { analyticsService } = getServices();

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: startDate, endDate'
      });
    }

    const performance = await analyticsService.getTrainerPerformance(userId, startDate, endDate);

    res.json({
      success: true,
      reportType: 'trainer_performance',
      startDate,
      endDate,
      metrics: performance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/reporting/export/csv
 * Generate CSV export
 */
router.post('/analytics/export/csv', async (req, res) => {
  try {
    const userId = req.user.id;
    const { reportType, startDate, endDate } = req.body;
    const { analyticsService } = getServices();

    if (!reportType || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: reportType, startDate, endDate'
      });
    }

    const export_result = await analyticsService.generateCSVExport(userId, reportType, startDate, endDate);

    res.json({
      success: true,
      export: export_result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/reporting/export/pdf
 * Generate PDF export
 */
router.post('/analytics/export/pdf', async (req, res) => {
  try {
    const userId = req.user.id;
    const { reportType, startDate, endDate } = req.body;

    if (!reportType || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: reportType, startDate, endDate'
      });
    }

    const export_result = await analyticsService.generatePDFExport(userId, reportType, startDate, endDate);

    res.json({
      success: true,
      export: export_result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/reporting/weekly-report
 * Get weekly performance report
 */
router.get('/analytics/weekly-report', async (req, res) => {
  try {
    const userId = req.user.id;

    const report = await analyticsService.generateWeeklyReport(userId);

    res.json({
      success: true,
      reportType: 'weekly',
      report: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/reporting/monthly-report
 * Get monthly performance report
 */
router.get('/analytics/monthly-report', async (req, res) => {
  try {
    const userId = req.user.id;

    const report = await analyticsService.generateMonthlyReport(userId);

    res.json({
      success: true,
      reportType: 'monthly',
      report: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/reporting/schedule
 * Schedule automated report
 */
router.post('/analytics/schedule', async (req, res) => {
  try {
    const userId = req.user.id;
    const { reportType, frequency, email } = req.body;

    if (!reportType || !frequency || !email) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: reportType, frequency, email'
      });
    }

    const schedule = await analyticsService.scheduleReport(userId, reportType, frequency, email);

    res.json({
      success: true,
      schedule: schedule,
      message: `Scheduled ${reportType} report for ${frequency} delivery to ${email}`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
