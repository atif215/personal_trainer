const axios = require('axios');
const crypto = require('crypto');

/**
 * Tracker Integration Service
 * Manages OAuth connections with fitness trackers (Fitbit, Garmin, Apple HealthKit)
 */

class TrackerIntegrationService {
  constructor(db) {
    this.db = db;
    
    // Platform configurations
    this.platforms = {
      fitbit: {
        authUrl: 'https://www.fitbit.com/oauth2/authorize',
        tokenUrl: 'https://api.fitbit.com/oauth2/token',
        apiBase: 'https://api.fitbit.com/1',
        clientId: process.env.FITBIT_CLIENT_ID,
        clientSecret: process.env.FITBIT_CLIENT_SECRET,
        redirectUri: process.env.FITBIT_REDIRECT_URI || 'http://localhost:5000/api/trackers/callback/fitbit'
      },
      garmin: {
        authUrl: 'https://connect.garmin.com/oauth-service/oauth/authorize',
        tokenUrl: 'https://connect.garmin.com/oauth-service/oauth/token',
        apiBase: 'https://apis.garmin.com/wellness-api/rest',
        clientId: process.env.GARMIN_CLIENT_ID,
        clientSecret: process.env.GARMIN_CLIENT_SECRET,
        redirectUri: process.env.GARMIN_REDIRECT_URI || 'http://localhost:5000/api/trackers/callback/garmin'
      },
      apple_healthkit: {
        // HealthKit is iOS only, no OAuth token needed
        // Data passed directly from mobile app
        apiBase: 'https://api.healthkit.apple.com', // Proxy endpoint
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
      fitbit: [
        'activity',
        'heartrate',
        'location',
        'nutrition',
        'profile',
        'settings',
        'sleep',
        'social',
        'weight'
      ].join(' '),
      garmin: 'WELLNESS,ACTIVITY,SLEEP',
      apple_healthkit: 'HKCategoryTypeIdentifierSleepAnalysis,HKQuantityTypeIdentifierStepCount,HKQuantityTypeIdentifierDistanceWalkingRunning,HKQuantityTypeIdentifierActiveEnergyBurned,HKQuantityTypeIdentifierHeartRate'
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
        INSERT INTO tracker_connections 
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
          scope: tokenData.scope,
          user_id_from_platform: tokenData.user_id || tokenData.mfp_user_id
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
   * Sync health data from tracker
   */
  async syncTrackerData(userId, trackerId) {
    try {
      // Get connection
      const connResult = await this.db.query(
        'SELECT * FROM tracker_connections WHERE id = $1 AND user_id = $2',
        [trackerId, userId]
      );

      if (connResult.rows.length === 0) {
        throw new Error('Tracker connection not found');
      }

      const connection = connResult.rows[0];

      // Refresh token if expired
      if (connection.token_expires_at < new Date()) {
        await this.refreshAccessToken(userId, connection.platform, connection.refresh_token);
      }

      // Fetch data based on platform
      let healthData = {};
      switch (connection.platform) {
        case 'fitbit':
          healthData = await this.fetchFitbitData(connection.access_token);
          break;
        case 'garmin':
          healthData = await this.fetchGarminData(connection.access_token);
          break;
        case 'apple_healthkit':
          // HealthKit data comes from mobile app
          healthData = {}; // Handled separately
          break;
      }

      // Store metrics in database
      await this.storeHealthMetrics(userId, trackerId, connection.platform, healthData);

      // Update last sync time
      await this.db.query(
        'UPDATE tracker_connections SET last_sync_at = NOW() WHERE id = $1',
        [trackerId]
      );

      return {
        success: true,
        platform: connection.platform,
        metricsStored: Object.keys(healthData).length,
        data: healthData
      };
    } catch (error) {
      console.error(`Error syncing tracker data:`, error);
      throw error;
    }
  }

  /**
   * Fetch data from Fitbit API
   */
  async fetchFitbitData(accessToken) {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const headers = {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      };

      // Fetch today's stats
      const [stepsRes, heartRateRes, sleepRes, caloriesRes] = await Promise.all([
        axios.get(`${this.platforms.fitbit.apiBase}/user/-/activities/date/${today}.json`, { headers }),
        axios.get(`${this.platforms.fitbit.apiBase}/user/-/activities/heart/date/${today}/1d.json`, { headers }),
        axios.get(`${this.platforms.fitbit.apiBase}/user/-/sleep/date/${today}.json`, { headers }),
        axios.get(`${this.platforms.fitbit.apiBase}/user/-/activities/date/${today}.json`, { headers })
      ]).catch(err => {
        console.error('Fitbit API error:', err.response?.data || err.message);
        return [{}, {}, {}, {}];
      });

      return {
        steps: stepsRes.data?.summary?.steps || 0,
        distance: stepsRes.data?.summary?.distance || 0,
        calories_burned: caloriesRes.data?.summary?.caloriesBurned || 0,
        heart_rate: heartRateRes.data?.activities?.[0]?.value?.customHeartRateZones?.[0]?.max || 0,
        sleep_duration: sleepRes.data?.sleep?.[0]?.duration || 0,
        source_platform: 'fitbit',
        synced_at: new Date()
      };
    } catch (error) {
      console.error('Error fetching Fitbit data:', error);
      return {};
    }
  }

  /**
   * Fetch data from Garmin API
   */
  async fetchGarminData(accessToken) {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const headers = {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      };

      const response = await axios.get(
        `${this.platforms.garmin.apiBase}/wellness/dailySummary/${today}`,
        { headers }
      ).catch(err => ({
        data: {}
      }));

      const data = response.data;

      return {
        steps: data.dailyStepCount || 0,
        distance: data.totalDistance || 0,
        calories_burned: data.calorieBurnEstimate || 0,
        heart_rate: data.avgHeartRate || 0,
        sleep_duration: data.sleepDuration || 0,
        vo2_max: data.vo2Max || null,
        source_platform: 'garmin',
        synced_at: new Date()
      };
    } catch (error) {
      console.error('Error fetching Garmin data:', error);
      return {};
    }
  }

  /**
   * Store health metrics in database
   */
  async storeHealthMetrics(userId, trackerId, platform, healthData) {
    const metrics = [];

    // Map health data to metric records
    const metricMapping = {
      steps: 'steps',
      distance: 'distance',
      calories_burned: 'calories_burned',
      heart_rate: 'heart_rate',
      sleep_duration: 'sleep_duration',
      vo2_max: 'vo2_max'
    };

    const now = new Date();

    for (const [key, metricType] of Object.entries(metricMapping)) {
      if (healthData[key] !== null && healthData[key] !== undefined) {
        metrics.push({
          user_id: userId,
          tracker_id: trackerId,
          metric_type: metricType,
          metric_value: healthData[key],
          unit: this.getMetricUnit(metricType),
          recorded_at: now,
          source_platform: platform
        });
      }
    }

    // Batch insert metrics
    for (const metric of metrics) {
      await this.db.query(
        `INSERT INTO health_metrics 
        (user_id, tracker_id, metric_type, metric_value, unit, recorded_at, source_platform)
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          metric.user_id,
          metric.tracker_id,
          metric.metric_type,
          metric.metric_value,
          metric.unit,
          metric.recorded_at,
          metric.source_platform
        ]
      );
    }

    return metrics;
  }

  /**
   * Get unit for metric type
   */
  getMetricUnit(metricType) {
    const units = {
      steps: 'count',
      distance: 'km',
      calories_burned: 'kcal',
      heart_rate: 'bpm',
      sleep_duration: 'minutes',
      vo2_max: 'ml/kg/min',
      weight: 'kg'
    };
    return units[metricType] || 'unit';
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
        `UPDATE tracker_connections 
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

  /**
   * Get user's tracker connections
   */
  async getUserConnections(userId) {
    const result = await this.db.query(
      `SELECT id, platform, is_active, last_sync_at, created_at 
      FROM tracker_connections 
      WHERE user_id = $1 
      ORDER BY created_at DESC`,
      [userId]
    );

    return result.rows;
  }

  /**
   * Disconnect tracker
   */
  async disconnectTracker(userId, trackerId) {
    const result = await this.db.query(
      `DELETE FROM tracker_connections 
      WHERE id = $1 AND user_id = $2 
      RETURNING platform`,
      [trackerId, userId]
    );

    if (result.rows.length === 0) {
      throw new Error('Tracker connection not found');
    }

    // Also delete associated health metrics
    await this.db.query(
      'DELETE FROM health_metrics WHERE tracker_id = $1',
      [trackerId]
    );

    return {
      success: true,
      platform: result.rows[0].platform,
      message: `Successfully disconnected ${result.rows[0].platform}`
    };
  }

  /**
   * Get aggregated health summary
   */
  async getHealthSummary(userId, days = 7) {
    const result = await this.db.query(
      `SELECT 
        metric_type,
        AVG(CAST(metric_value AS DECIMAL)) as avg_value,
        MAX(CAST(metric_value AS DECIMAL)) as max_value,
        MIN(CAST(metric_value AS DECIMAL)) as min_value,
        COUNT(*) as data_points,
        unit,
        MAX(recorded_at) as last_recorded
      FROM health_metrics
      WHERE user_id = $1 
      AND recorded_at > NOW() - INTERVAL '1 day' * $2
      GROUP BY metric_type, unit
      ORDER BY recorded_at DESC`,
      [userId, days]
    );

    return result.rows;
  }
}

module.exports = TrackerIntegrationService;
