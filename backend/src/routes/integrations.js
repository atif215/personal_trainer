const express = require('express');
const router = express.Router();
const TrackerIntegrationService = require('../services/trackerIntegrationService');
const NutritionIntegrationService = require('../services/nutritionIntegrationService');
const db = require('../db/db');

// Initialize services lazily
let trackerService;
let nutritionService;

function getServices() {
  if (!trackerService) {
    trackerService = new TrackerIntegrationService(db);
  }
  if (!nutritionService) {
    nutritionService = new NutritionIntegrationService(db);
  }
  return { trackerService, nutritionService };
}

/**
 * TRACKER INTEGRATION ENDPOINTS
 */

/**
 * GET /api/integrations/trackers/auth-url/:platform
 * Get OAuth authorization URL for tracker platform
 */
router.get('/trackers/auth-url/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    const userId = req.user.id;
    const { trackerService } = getServices();
    
    const authUrl = trackerService.getAuthorizationUrl(platform, userId);
    
    res.json({
      success: true,
      authUrl: authUrl,
      platform: platform
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/integrations/trackers/callback/:platform
 * OAuth callback handler
 */
router.get('/trackers/callback/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    const { code, state, error } = req.query;
    const userId = req.user.id;
    const { trackerService } = getServices();

    if (error) {
      return res.status(400).json({
        success: false,
        error: error,
        error_description: req.query.error_description || 'OAuth authorization failed'
      });
    }

    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Missing authorization code'
      });
    }

    const result = await trackerService.exchangeCodeForToken(platform, code, userId, state);
    
    res.json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/integrations/trackers/sync/:trackerId
 * Manually sync tracker data
 */
router.post('/trackers/sync/:trackerId', async (req, res) => {
  try {
    const { trackerId } = req.params;
    const userId = req.user.id;
    const { trackerService } = getServices();

    const result = await trackerService.syncTrackerData(userId, trackerId);
    
    res.json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/integrations/trackers
 * Get user's tracker connections
 */
router.get('/trackers', async (req, res) => {
  try {
    const userId = req.user.id;
    const { trackerService } = getServices();
    
    const connections = await trackerService.getUserConnections(userId);
    
    res.json({
      success: true,
      connections: connections,
      count: connections.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/integrations/trackers/:trackerId
 * Disconnect tracker
 */
router.delete('/trackers/:trackerId', async (req, res) => {
  try {
    const { trackerId } = req.params;
    const userId = req.user.id;
    const { trackerService } = getServices();

    const result = await trackerService.disconnectTracker(userId, trackerId);
    
    res.json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/integrations/health-summary
 * Get aggregated health metrics summary
 */
router.get('/health-summary', async (req, res) => {
  try {
    const userId = req.user.id;
    const { days = 7 } = req.query;
    const { trackerService } = getServices();

    const summary = await trackerService.getHealthSummary(userId, parseInt(days));
    
    res.json({
      success: true,
      days: parseInt(days),
      summary: summary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * NUTRITION INTEGRATION ENDPOINTS
 */

/**
 * GET /api/integrations/nutrition/auth-url/:platform
 * Get OAuth authorization URL for nutrition platform
 */
router.get('/nutrition/auth-url/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    const userId = req.user.id;
    const { nutritionService } = getServices();
    
    const authUrl = nutritionService.getAuthorizationUrl(platform, userId);
    
    res.json({
      success: true,
      authUrl: authUrl,
      platform: platform
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/integrations/nutrition/callback/:platform
 * OAuth callback handler for nutrition apps
 */
router.get('/nutrition/callback/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    const { code, state, error } = req.query;
    const userId = req.user.id;
    const { nutritionService } = getServices();

    if (error) {
      return res.status(400).json({
        success: false,
        error: error
      });
    }

    const result = await nutritionService.exchangeCodeForToken(platform, code, userId, state);
    
    res.json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/integrations/nutrition/sync/:connectionId
 * Manually sync nutrition data
 */
router.post('/nutrition/sync/:connectionId', async (req, res) => {
  try {
    const { connectionId } = req.params;
    const userId = req.user.id;
    const { nutritionService } = getServices();

    const result = await nutritionService.syncNutritionData(userId, connectionId);
    
    res.json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/integrations/nutrition
 * Get user's nutrition app connections
 */
router.get('/nutrition', async (req, res) => {
  try {
    const userId = req.user.id;
    const { nutritionService } = getServices();
    
    const connections = await nutritionService.getUserConnections(userId);
    
    res.json({
      success: true,
      connections: connections,
      count: connections.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/integrations/nutrition/meals/:date
 * Get meals logged on a specific date
 */
router.get('/nutrition/meals/:date', async (req, res) => {
  try {
    const { date } = req.params;
    const userId = req.user.id;
    const { nutritionService } = getServices();

    const meals = await nutritionService.getMealsForDate(userId, date);
    
    res.json({
      success: true,
      date: date,
      meals: meals,
      totals: nutritionService.calculateDayTotals(meals)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/integrations/nutrition/summary
 * Get nutrition summary for date range
 */
router.get('/nutrition/summary', async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;
    const { nutritionService } = getServices();

    const summary = await nutritionService.getNutritionSummary(userId, startDate, endDate);
    
    res.json({
      success: true,
      startDate: startDate,
      endDate: endDate,
      summary: summary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/integrations/nutrition/:connectionId
 * Disconnect nutrition app
 */
router.delete('/nutrition/:connectionId', async (req, res) => {
  try {
    const { connectionId } = req.params;
    const userId = req.user.id;
    const { nutritionService } = getServices();

    const result = await nutritionService.disconnectNutritionApp(userId, connectionId);
    
    res.json(result);
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/integrations/nutrition/log-meal
 * Manually log a meal
 */
router.post('/nutrition/log-meal', async (req, res) => {
  try {
    const userId = req.user.id;
    const { meal_type, meal_name, calories, protein_g, carbs_g, fat_g, logged_at } = req.body;
    const { nutritionService } = getServices();

    const result = await nutritionService.logMeal(userId, {
      meal_type,
      meal_name,
      calories,
      protein_g,
      carbs_g,
      fat_g,
      logged_at: logged_at || new Date()
    });
    
    res.json({
      success: true,
      meal: result
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
