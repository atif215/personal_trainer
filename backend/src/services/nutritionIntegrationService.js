const axios = require('axios');
const crypto = require('crypto');

/**
 * Nutrition Integration Service
 * Manages OAuth connections with nutrition tracking apps (MyFitnessPal, Cronometer)
 */

class NutritionIntegrationService {
  constructor(db) {
    this.db = db;
    
    // Platform configurations
    this.platforms = {
      myfitnesspal: {
        authUrl: 'https://api.myfitnesspal.com/oauth/authorize',
        tokenUrl: 'https://api.myfitnesspal.com/oauth/token',
        apiBase: 'https://api.myfitnesspal.com/v3.2',
        clientId: process.env.MFP_CLIENT_ID,
        clientSecret: process.env.MFP_CLIENT_SECRET,
        redirectUri: process.env.MFP_REDIRECT_URI || 'http://localhost:5000/api/integrations/nutrition/callback/myfitnesspal'
      },
      cronometer: {
        authUrl: 'https://cronometer.com/oauth/authorize',
        tokenUrl: 'https://cronometer.com/oauth/token',
        apiBase: 'https://api.cronometer.com/v1',
        clientId: process.env.CRONOMETER_CLIENT_ID,
        clientSecret: process.env.CRONOMETER_CLIENT_SECRET,
        redirectUri: process.env.CRONOMETER_REDIRECT_URI || 'http://localhost:5000/api/integrations/nutrition/callback/cronometer'
      }
    };
  }

  /**
   * Generate OAuth authorization URL
   */
  getAuthorizationUrl(platform, userId) {
    const config = this.platforms[platform];
    if (!config) throw new Error(`Unsupported platform: ${platform}`);

    const state = crypto.randomBytes(32).toString('hex');
    
    // Store state for verification
    this.db.query(
      'INSERT INTO oauth_states (user_id, platform, state, expires_at) VALUES ($1, $2, $3, NOW() + INTERVAL \'10 minutes\')',
      [userId, platform, state]
    ).catch(err => console.error('Error storing OAuth state:', err));

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      scope: this.getScope(platform),
      state: state
    });

    return `${config.authUrl}?${params.toString()}`;
  }

  /**
   * Get required scopes for each platform
   */
  getScope(platform) {
    const scopes = {
      myfitnesspal: 'nutrition,profile,goals',
      cronometer: 'nutrition.read,user.read'
    };
    return scopes[platform];
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(platform, code, userId, state) {
    const config = this.platforms[platform];
    if (!config) throw new Error(`Unsupported platform: ${platform}`);

    try {
      // Verify state
      const stateResult = await this.db.query(
        'SELECT id FROM oauth_states WHERE user_id = $1 AND platform = $2 AND state = $3 AND expires_at > NOW()',
        [userId, platform, state]
      );
      
      if (stateResult.rows.length === 0) {
        throw new Error('Invalid or expired state parameter');
      }

      // Exchange code for token
      const response = await axios.post(config.tokenUrl, {
        grant_type: 'authorization_code',
        code: code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri
      });

      const tokenData = response.data;

      // Store connection in database
      const connectionQuery = `
        INSERT INTO nutrition_connections 
        (user_id, platform, access_token, refresh_token, token_expires_at, connection_metadata)
        VALUES ($1, $2, $3, $4, NOW() + INTERVAL '1 hour' * $5, $6)
        ON CONFLICT (user_id, platform) 
        DO UPDATE SET 
          access_token = EXCLUDED.access_token,
          refresh_token = EXCLUDED.refresh_token,
          token_expires_at = EXCLUDED.token_expires_at,
          updated_at = NOW()
        RETURNING *
      `;

      const result = await this.db.query(connectionQuery, [
        userId,
        platform,
        tokenData.access_token,
        tokenData.refresh_token || null,
        tokenData.expires_in || 3600,
        JSON.stringify({
          token_type: tokenData.token_type,
          scope: tokenData.scope
        })
      ]);

      // Clean up state
      await this.db.query('DELETE FROM oauth_states WHERE state = $1', [state]);

      return {
        success: true,
        connection: result.rows[0],
        message: `Successfully connected ${platform}`
      };
    } catch (error) {
      console.error(`Error exchanging code for ${platform}:`, error);
      throw error;
    }
  }

  /**
   * Sync nutrition data from app
   */
  async syncNutritionData(userId, connectionId) {
    try {
      // Get connection
      const connResult = await this.db.query(
        'SELECT * FROM nutrition_connections WHERE id = $1 AND user_id = $2',
        [connectionId, userId]
      );

      if (connResult.rows.length === 0) {
        throw new Error('Nutrition connection not found');
      }

      const connection = connResult.rows[0];

      // Refresh token if expired
      if (connection.token_expires_at < new Date()) {
        await this.refreshAccessToken(userId, connection.platform, connection.refresh_token);
      }

      // Fetch meals for today
      const today = new Date().toISOString().split('T')[0];
      let meals = [];
      
      switch (connection.platform) {
        case 'myfitnesspal':
          meals = await this.fetchMyFitnessPalMeals(connection.access_token, today);
          break;
        case 'cronometer':
          meals = await this.fetchCronometerMeals(connection.access_token, today);
          break;
      }

      // Store meals in database
      const storedMeals = await this.storeMeals(userId, connectionId, connection.platform, meals);

      // Update last sync time
      await this.db.query(
        'UPDATE nutrition_connections SET last_sync_at = NOW() WHERE id = $1',
        [connectionId]
      );

      return {
        success: true,
        platform: connection.platform,
        mealsSynced: storedMeals.length,
        meals: storedMeals
      };
    } catch (error) {
      console.error(`Error syncing nutrition data:`, error);
      throw error;
    }
  }

  /**
   * Fetch meals from MyFitnessPal API
   */
  async fetchMyFitnessPalMeals(accessToken, date) {
    try {
      const headers = {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      };

      const response = await axios.get(
        `${this.platforms.myfitnesspal.apiBase}/nutrition_entries?date=${date}`,
        { headers }
      ).catch(err => ({
        data: { nutrition_entries: [] }
      }));

      const entries = response.data.nutrition_entries || [];

      return entries.map(entry => ({
        meal_type: entry.meal_type?.toLowerCase() || 'snack',
        meal_name: entry.food_entry?.name || 'Unknown meal',
        logged_at: entry.date_consumed || new Date(),
        calories: entry.food_entry?.calories || 0,
        protein_g: entry.food_entry?.protein || 0,
        carbs_g: entry.food_entry?.carbohydrates || 0,
        fat_g: entry.food_entry?.fat || 0,
        fiber_g: entry.food_entry?.fiber || 0,
        sugar_g: entry.food_entry?.sugar || 0,
        source_platform: 'myfitnesspal'
      }));
    } catch (error) {
      console.error('Error fetching MyFitnessPal meals:', error);
      return [];
    }
  }

  /**
   * Fetch meals from Cronometer API
   */
  async fetchCronometerMeals(accessToken, date) {
    try {
      const headers = {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      };

      const response = await axios.get(
        `${this.platforms.cronometer.apiBase}/nutrition/diary?date=${date}`,
        { headers }
      ).catch(err => ({
        data: { entries: [] }
      }));

      const entries = response.data.entries || [];

      return entries.map(entry => ({
        meal_type: entry.meal_type?.toLowerCase() || 'snack',
        meal_name: entry.food_name || 'Unknown meal',
        logged_at: entry.date || new Date(),
        calories: entry.energy_kcal || 0,
        protein_g: entry.protein_g || 0,
        carbs_g: entry.carbohydrate_g || 0,
        fat_g: entry.fat_total_g || 0,
        fiber_g: entry.fiber_g || 0,
        sugar_g: entry.sugars_g || 0,
        hydration_ml: entry.water_ml || 0,
        source_platform: 'cronometer'
      }));
    } catch (error) {
      console.error('Error fetching Cronometer meals:', error);
      return [];
    }
  }

  /**
   * Store meals in database
   */
  async storeMeals(userId, connectionId, platform, meals) {
    const storedMeals = [];

    for (const meal of meals) {
      const result = await this.db.query(
        `INSERT INTO nutrition_logs 
        (user_id, nutrition_connection_id, meal_type, meal_name, logged_at, 
         calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, source_platform, is_synced)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, true)
        ON CONFLICT (user_id, nutrition_connection_id, meal_name, logged_at)
        DO NOTHING
        RETURNING *`,
        [
          userId,
          connectionId,
          meal.meal_type,
          meal.meal_name,
          meal.logged_at,
          meal.calories,
          meal.protein_g,
          meal.carbs_g,
          meal.fat_g,
          meal.fiber_g,
          meal.sugar_g,
          platform
        ]
      );

      if (result.rows.length > 0) {
        storedMeals.push(result.rows[0]);
      }
    }

    return storedMeals;
  }

  /**
   * Get meals for a specific date
   */
  async getMealsForDate(userId, date) {
    const result = await this.db.query(
      `SELECT * FROM nutrition_logs
      WHERE user_id = $1 
      AND DATE(logged_at) = $2
      ORDER BY logged_at DESC`,
      [userId, date]
    );

    return result.rows;
  }

  /**
   * Get nutrition summary for date range
   */
  async getNutritionSummary(userId, startDate, endDate) {
    const result = await this.db.query(
      `SELECT 
        DATE(logged_at) as date,
        COUNT(*) as meal_count,
        SUM(calories) as total_calories,
        SUM(protein_g) as total_protein,
        SUM(carbs_g) as total_carbs,
        SUM(fat_g) as total_fat,
        SUM(fiber_g) as total_fiber,
        SUM(sugar_g) as total_sugar,
        SUM(hydration_ml) as total_hydration
      FROM nutrition_logs
      WHERE user_id = $1 
      AND logged_at >= $2 
      AND logged_at < $3
      GROUP BY DATE(logged_at)
      ORDER BY date DESC`,
      [userId, startDate, endDate]
    );

    return result.rows;
  }

  /**
   * Calculate daily totals from meals
   */
  calculateDayTotals(meals) {
    return meals.reduce((totals, meal) => ({
      totalCalories: totals.totalCalories + (meal.calories || 0),
      totalProtein: totals.totalProtein + (meal.protein_g || 0),
      totalCarbs: totals.totalCarbs + (meal.carbs_g || 0),
      totalFat: totals.totalFat + (meal.fat_g || 0),
      totalFiber: totals.totalFiber + (meal.fiber_g || 0),
      totalSugar: totals.totalSugar + (meal.sugar_g || 0),
      totalHydration: totals.totalHydration + (meal.hydration_ml || 0),
      mealCount: totals.mealCount + 1
    }), {
      totalCalories: 0,
      totalProtein: 0,
      totalCarbs: 0,
      totalFat: 0,
      totalFiber: 0,
      totalSugar: 0,
      totalHydration: 0,
      mealCount: 0
    });
  }

  /**
   * Log meal manually
   */
  async logMeal(userId, mealData) {
    const result = await this.db.query(
      `INSERT INTO nutrition_logs 
      (user_id, meal_type, meal_name, logged_at, calories, protein_g, carbs_g, fat_g)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        userId,
        mealData.meal_type || 'snack',
        mealData.meal_name,
        mealData.logged_at,
        mealData.calories || 0,
        mealData.protein_g || 0,
        mealData.carbs_g || 0,
        mealData.fat_g || 0
      ]
    );

    return result.rows[0];
  }

  /**
   * Get user's nutrition connections
   */
  async getUserConnections(userId) {
    const result = await this.db.query(
      `SELECT id, platform, is_active, last_sync_at, created_at 
      FROM nutrition_connections 
      WHERE user_id = $1 
      ORDER BY created_at DESC`,
      [userId]
    );

    return result.rows;
  }

  /**
   * Disconnect nutrition app
   */
  async disconnectNutritionApp(userId, connectionId) {
    const result = await this.db.query(
      `DELETE FROM nutrition_connections 
      WHERE id = $1 AND user_id = $2 
      RETURNING platform`,
      [connectionId, userId]
    );

    if (result.rows.length === 0) {
      throw new Error('Nutrition connection not found');
    }

    return {
      success: true,
      platform: result.rows[0].platform,
      message: `Successfully disconnected ${result.rows[0].platform}`
    };
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(userId, platform, refreshToken) {
    try {
      const config = this.platforms[platform];
      if (!refreshToken) throw new Error('No refresh token available');

      const response = await axios.post(config.tokenUrl, {
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: config.clientId,
        client_secret: config.clientSecret
      });

      const tokenData = response.data;

      // Update token in database
      await this.db.query(
        `UPDATE nutrition_connections 
        SET access_token = $1, 
            token_expires_at = NOW() + INTERVAL '1 hour' * $2,
            updated_at = NOW()
        WHERE user_id = $3 AND platform = $4`,
        [
          tokenData.access_token,
          tokenData.expires_in || 3600,
          userId,
          platform
        ]
      );

      return true;
    } catch (error) {
      console.error(`Error refreshing token for ${platform}:`, error);
      throw error;
    }
  }
}

module.exports = NutritionIntegrationService;
