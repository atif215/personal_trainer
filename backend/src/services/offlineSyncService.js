/**
 * Offline Sync Service
 * Manages offline-first data synchronization between client and server
 * Implements conflict resolution and background sync
 */

class OfflineSyncService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Add item to offline sync queue
   */
  async addToSyncQueue(userId, actionType, resourceType, resourceId, payload) {
    try {
      const result = await this.db.query(`
        INSERT INTO offline_sync_queue 
        (user_id, action_type, resource_type, resource_id, payload, sync_status)
        VALUES ($1, $2, $3, $4, $5, 'pending')
        RETURNING *
      `, [userId, actionType, resourceType, resourceId, JSON.stringify(payload)]);

      return result.rows[0];
    } catch (error) {
      console.error('Error adding to sync queue:', error);
      throw error;
    }
  }

  /**
   * Sync pending items for a user
   */
  async syncPendingItems(userId) {
    try {
      // Get all pending sync items
      const result = await this.db.query(`
        SELECT * FROM offline_sync_queue 
        WHERE user_id = $1 AND sync_status IN ('pending', 'failed')
        ORDER BY created_at ASC
        LIMIT 100
      `, [userId]);

      const items = result.rows;
      const syncResults = [];

      for (const item of items) {
        try {
          await this.processSyncItem(item);
          
          // Mark as synced
          await this.db.query(`
            UPDATE offline_sync_queue 
            SET sync_status = 'synced', synced_at = NOW()
            WHERE id = $1
          `, [item.id]);

          syncResults.push({
            id: item.id,
            status: 'synced',
            actionType: item.action_type
          });
        } catch (error) {
          // Increment retry count
          const retryCount = item.retry_count + 1;
          const shouldFail = retryCount > 5;

          await this.db.query(`
            UPDATE offline_sync_queue 
            SET sync_status = $1, 
                retry_count = $2,
                error_message = $3
            WHERE id = $4
          `, [
            shouldFail ? 'failed' : 'pending',
            retryCount,
            error.message,
            item.id
          ]);

          syncResults.push({
            id: item.id,
            status: shouldFail ? 'failed' : 'pending',
            actionType: item.action_type,
            error: error.message
          });
        }
      }

      return {
        success: true,
        itemsSynced: syncResults.length,
        results: syncResults
      };
    } catch (error) {
      console.error('Error syncing pending items:', error);
      throw error;
    }
  }

  /**
   * Process individual sync item
   */
  async processSyncItem(item) {
    const payload = typeof item.payload === 'string' ? JSON.parse(item.payload) : item.payload;

    switch (item.action_type) {
      case 'session_log':
        return await this.syncSessionLog(item.resource_id, payload);
      case 'workout_log':
        return await this.syncWorkoutLog(item.user_id, payload);
      case 'nutrition_log':
        return await this.syncNutritionLog(item.user_id, payload);
      case 'habit_complete':
        return await this.syncHabitCompletion(item.user_id, payload);
      case 'program_update':
        return await this.syncProgramUpdate(item.resource_id, payload);
      default:
        throw new Error(`Unknown action type: ${item.action_type}`);
    }
  }

  /**
   * Sync session log
   */
  async syncSessionLog(sessionId, logData) {
    await this.db.query(`
      INSERT INTO session_logs (session_id, notes, duration_minutes, intensity_level, exercises_completed)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (session_id) 
      DO UPDATE SET 
        notes = EXCLUDED.notes,
        duration_minutes = EXCLUDED.duration_minutes,
        intensity_level = EXCLUDED.intensity_level,
        exercises_completed = EXCLUDED.exercises_completed,
        updated_at = NOW()
    `, [
      sessionId,
      logData.notes,
      logData.duration_minutes,
      logData.intensity_level,
      JSON.stringify(logData.exercises_completed)
    ]);
  }

  /**
   * Sync workout log
   */
  async syncWorkoutLog(userId, workoutData) {
    await this.db.query(`
      INSERT INTO workout_logs (user_id, workout_type, duration_minutes, intensity, calories_burned, notes)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      userId,
      workoutData.workout_type,
      workoutData.duration_minutes,
      workoutData.intensity,
      workoutData.calories_burned,
      workoutData.notes
    ]);
  }

  /**
   * Sync nutrition log
   */
  async syncNutritionLog(userId, nutritionData) {
    await this.db.query(`
      INSERT INTO nutrition_logs (user_id, meal_type, meal_name, logged_at, calories, protein_g, carbs_g, fat_g)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      userId,
      nutritionData.meal_type,
      nutritionData.meal_name,
      nutritionData.logged_at,
      nutritionData.calories,
      nutritionData.protein_g,
      nutritionData.carbs_g,
      nutritionData.fat_g
    ]);
  }

  /**
   * Sync habit completion
   */
  async syncHabitCompletion(userId, habitData) {
    await this.db.query(`
      INSERT INTO habit_completions (habit_id, user_id, completed_date, notes)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (habit_id, user_id, completed_date)
      DO NOTHING
    `, [
      habitData.habit_id,
      userId,
      habitData.completed_date,
      habitData.notes
    ]);
  }

  /**
   * Sync program update
   */
  async syncProgramUpdate(programId, updateData) {
    await this.db.query(`
      UPDATE program_progression
      SET current_week = $1,
          progress_percentage = $2,
          updated_at = NOW()
      WHERE id = $3
    `, [
      updateData.current_week,
      updateData.progress_percentage,
      programId
    ]);
  }

  /**
   * Get sync status for user
   */
  async getSyncStatus(userId) {
    const result = await this.db.query(`
      SELECT 
        sync_status,
        COUNT(*) as count
      FROM offline_sync_queue
      WHERE user_id = $1
      GROUP BY sync_status
    `, [userId]);

    return {
      pending: result.rows.find(r => r.sync_status === 'pending')?.count || 0,
      synced: result.rows.find(r => r.sync_status === 'synced')?.count || 0,
      failed: result.rows.find(r => r.sync_status === 'failed')?.count || 0
    };
  }

  /**
   * Get failed sync items for retry
   */
  async getFailedItems(userId) {
    const result = await this.db.query(`
      SELECT * FROM offline_sync_queue
      WHERE user_id = $1 AND sync_status = 'failed'
      ORDER BY updated_at DESC
    `, [userId]);

    return result.rows;
  }

  /**
   * Retry failed sync item
   */
  async retryFailedItem(userId, itemId) {
    await this.db.query(`
      UPDATE offline_sync_queue
      SET sync_status = 'pending', retry_count = 0, error_message = NULL
      WHERE id = $1 AND user_id = $2
    `, [itemId, userId]);

    // Attempt to sync
    return await this.syncPendingItems(userId);
  }

  /**
   * Clear old synced items (keep last 30 days)
   */
  async clearOldSyncedItems() {
    await this.db.query(`
      DELETE FROM offline_sync_queue
      WHERE sync_status = 'synced' 
      AND synced_at < NOW() - INTERVAL '30 days'
    `);
  }
}

module.exports = OfflineSyncService;
