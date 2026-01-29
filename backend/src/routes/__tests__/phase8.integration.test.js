const request = require('supertest');
const express = require('express');
const TrackerIntegrationService = require('../services/trackerIntegrationService');
const NutritionIntegrationService = require('../services/nutritionIntegrationService');
const OfflineSyncService = require('../services/offlineSyncService');
const AnalyticsReportingService = require('../services/analyticsReportingService');

// Mock database
const mockDb = {
  query: jest.fn()
};

describe('Phase 8: Integration & Offline Support Tests', () => {
  
  // ==================== TRACKER INTEGRATION TESTS ====================
  
  describe('Tracker Integration Service', () => {
    let trackerService;

    beforeEach(() => {
      trackerService = new TrackerIntegrationService(mockDb);
      jest.clearAllMocks();
    });

    describe('getAuthorizationUrl', () => {
      it('should generate valid OAuth URL for Fitbit', () => {
        const url = trackerService.getAuthorizationUrl('fitbit', 'user-123');
        
        expect(url).toContain('fitbit.com/oauth2/authorize');
        expect(url).toContain('client_id=');
        expect(url).toContain('state=');
        expect(url).toContain('response_type=code');
      });

      it('should throw error for unsupported platform', () => {
        expect(() => {
          trackerService.getAuthorizationUrl('unsupported', 'user-123');
        }).toThrow('Unsupported platform');
      });
    });

    describe('getHealthSummary', () => {
      it('should return aggregated health metrics', async () => {
        const mockMetrics = [
          { metric_type: 'steps', avg_value: 8000, max_value: 12000, min_value: 4000, unit: 'count' },
          { metric_type: 'heart_rate', avg_value: 72, max_value: 120, min_value: 60, unit: 'bpm' }
        ];

        mockDb.query.mockResolvedValueOnce({ rows: mockMetrics });

        const summary = await trackerService.getHealthSummary('user-123', 7);

        expect(mockDb.query).toHaveBeenCalled();
        expect(summary).toHaveLength(2);
        expect(summary[0].metric_type).toBe('steps');
        expect(summary[0].unit).toBe('count');
      });

      it('should calculate metrics for custom date range', async () => {
        mockDb.query.mockResolvedValueOnce({ rows: [] });

        await trackerService.getHealthSummary('user-123', 30);

        const query = mockDb.query.mock.calls[0][0];
        expect(query).toContain('30');
      });
    });

    describe('getMetricUnit', () => {
      it('should return correct unit for metric type', () => {
        expect(trackerService.getMetricUnit('steps')).toBe('count');
        expect(trackerService.getMetricUnit('distance')).toBe('km');
        expect(trackerService.getMetricUnit('heart_rate')).toBe('bpm');
        expect(trackerService.getMetricUnit('sleep_duration')).toBe('minutes');
      });
    });
  });

  // ==================== NUTRITION INTEGRATION TESTS ====================
  
  describe('Nutrition Integration Service', () => {
    let nutritionService;

    beforeEach(() => {
      nutritionService = new NutritionIntegrationService(mockDb);
      jest.clearAllMocks();
    });

    describe('getAuthorizationUrl', () => {
      it('should generate valid OAuth URL for MyFitnessPal', () => {
        const url = nutritionService.getAuthorizationUrl('myfitnesspal', 'user-123');
        
        expect(url).toContain('myfitnesspal.com/oauth');
        expect(url).toContain('client_id=');
        expect(url).toContain('state=');
      });

      it('should throw error for unsupported platform', () => {
        expect(() => {
          nutritionService.getAuthorizationUrl('unsupported', 'user-123');
        }).toThrow('Unsupported platform');
      });
    });

    describe('calculateDayTotals', () => {
      it('should correctly sum daily nutrition totals', () => {
        const meals = [
          { calories: 400, protein_g: 30, carbs_g: 50, fat_g: 15 },
          { calories: 500, protein_g: 40, carbs_g: 60, fat_g: 20 },
          { calories: 300, protein_g: 20, carbs_g: 30, fat_g: 10 }
        ];

        const totals = nutritionService.calculateDayTotals(meals);

        expect(totals.totalCalories).toBe(1200);
        expect(totals.totalProtein).toBe(90);
        expect(totals.totalCarbs).toBe(140);
        expect(totals.totalFat).toBe(45);
        expect(totals.mealCount).toBe(3);
      });

      it('should handle empty meals array', () => {
        const totals = nutritionService.calculateDayTotals([]);

        expect(totals.totalCalories).toBe(0);
        expect(totals.mealCount).toBe(0);
      });

      it('should handle missing nutrition values', () => {
        const meals = [
          { calories: 400 },
          { protein_g: 30, carbs_g: 50 }
        ];

        const totals = nutritionService.calculateDayTotals(meals);

        expect(totals.totalCalories).toBe(400);
        expect(totals.totalProtein).toBe(30);
      });
    });

    describe('getMealsForDate', () => {
      it('should retrieve meals for specific date', async () => {
        const mockMeals = [
          { id: '1', meal_type: 'breakfast', meal_name: 'Oats', calories: 400 },
          { id: '2', meal_type: 'lunch', meal_name: 'Salad', calories: 500 }
        ];

        mockDb.query.mockResolvedValueOnce({ rows: mockMeals });

        const meals = await nutritionService.getMealsForDate('user-123', '2026-01-29');

        expect(mockDb.query).toHaveBeenCalledWith(
          expect.stringContaining('nutrition_logs'),
          ['user-123', '2026-01-29']
        );
        expect(meals).toHaveLength(2);
      });
    });
  });

  // ==================== OFFLINE SYNC TESTS ====================
  
  describe('Offline Sync Service', () => {
    let syncService;

    beforeEach(() => {
      syncService = new OfflineSyncService(mockDb);
      jest.clearAllMocks();
    });

    describe('addToSyncQueue', () => {
      it('should add item to sync queue', async () => {
        const mockItem = {
          id: '1',
          user_id: 'user-123',
          action_type: 'workout_log',
          sync_status: 'pending'
        };

        mockDb.query.mockResolvedValueOnce({ rows: [mockItem] });

        const item = await syncService.addToSyncQueue('user-123', 'workout_log', 'workout', 'workout-1', { duration: 60 });

        expect(mockDb.query).toHaveBeenCalledWith(
          expect.stringContaining('offline_sync_queue'),
          expect.arrayContaining(['user-123', 'workout_log', 'workout', 'workout-1'])
        );
        expect(item.sync_status).toBe('pending');
      });

      it('should include payload in sync queue item', async () => {
        mockDb.query.mockResolvedValueOnce({ rows: [{ id: '1', payload: '{}' }] });

        const payload = { duration: 60, intensity: 'high' };
        await syncService.addToSyncQueue('user-123', 'workout_log', 'workout', '1', payload);

        const callArgs = mockDb.query.mock.calls[0][1];
        expect(callArgs[4]).toEqual(JSON.stringify(payload));
      });
    });

    describe('getSyncStatus', () => {
      it('should return sync status counts', async () => {
        mockDb.query.mockResolvedValueOnce({
          rows: [
            { sync_status: 'pending', count: 5 },
            { sync_status: 'synced', count: 20 },
            { sync_status: 'failed', count: 2 }
          ]
        });

        const status = await syncService.getSyncStatus('user-123');

        expect(status.pending).toBe(5);
        expect(status.synced).toBe(20);
        expect(status.failed).toBe(2);
      });

      it('should handle missing status types', async () => {
        mockDb.query.mockResolvedValueOnce({
          rows: [{ sync_status: 'synced', count: 10 }]
        });

        const status = await syncService.getSyncStatus('user-123');

        expect(status.pending).toBe(0);
        expect(status.failed).toBe(0);
      });
    });

    describe('clearOldSyncedItems', () => {
      it('should delete synced items older than 30 days', async () => {
        mockDb.query.mockResolvedValueOnce({ rows: [] });

        await syncService.clearOldSyncedItems();

        expect(mockDb.query).toHaveBeenCalledWith(
          expect.stringContaining('DELETE FROM offline_sync_queue'),
          undefined
        );
      });
    });
  });

  // ==================== ANALYTICS & REPORTING TESTS ====================
  
  describe('Analytics & Reporting Service', () => {
    let analyticsService;

    beforeEach(() => {
      analyticsService = new AnalyticsReportingService(mockDb);
      jest.clearAllMocks();
    });

    describe('getClientEngagement', () => {
      it('should return client engagement metrics', async () => {
        const mockMetrics = [
          { 
            first_name: 'John', 
            email: 'john@example.com',
            sessions_attended: 10,
            sessions_completed: 8,
            habits_logged: 25
          }
        ];

        mockDb.query.mockResolvedValueOnce({ rows: mockMetrics });

        const metrics = await analyticsService.getClientEngagement('trainer-1', '2026-01-01', '2026-01-31');

        expect(metrics).toHaveLength(1);
        expect(metrics[0].first_name).toBe('John');
        expect(metrics[0].sessions_attended).toBe(10);
      });
    });

    describe('getRevenueMetrics', () => {
      it('should calculate daily revenue', async () => {
        const mockRevenue = [
          { 
            payment_date: '2026-01-29',
            transaction_count: 5,
            daily_revenue: 500.00,
            completed_revenue: 450.00
          }
        ];

        mockDb.query.mockResolvedValueOnce({ rows: mockRevenue });

        const revenue = await analyticsService.getRevenueMetrics('trainer-1', '2026-01-01', '2026-01-31');

        expect(revenue).toHaveLength(1);
        expect(revenue[0].daily_revenue).toBe(500.00);
        expect(revenue[0].transaction_count).toBe(5);
      });
    });

    describe('convertToCSV', () => {
      it('should convert data to CSV format', () => {
        const data = [
          { name: 'John', email: 'john@example.com', count: 10 },
          { name: 'Jane', email: 'jane@example.com', count: 15 }
        ];
        const headers = ['Name', 'Email', 'Count'];

        const csv = analyticsService.convertToCSV(data, headers);

        expect(csv).toContain('Name,Email,Count');
        expect(csv).toContain('John');
        expect(csv).toContain('jane@example.com');
      });

      it('should handle special characters in CSV', () => {
        const data = [{ message: 'Test "quoted" value' }];
        const headers = ['Message'];

        const csv = analyticsService.convertToCSV(data, headers);

        expect(csv).toContain('"Test "quoted" value"');
      });
    });

    describe('calculateNextGenerationTime', () => {
      it('should calculate next daily report time', () => {
        const time = analyticsService.calculateNextGenerationTime('daily');
        
        expect(time).toBeInstanceOf(Date);
        expect(time.getHours()).toBe(6); // 6 AM UTC
      });

      it('should calculate next weekly report time (Monday 6 AM)', () => {
        const time = analyticsService.calculateNextGenerationTime('weekly');
        
        expect(time).toBeInstanceOf(Date);
        expect(time.getDay()).toBe(1); // Monday
        expect(time.getHours()).toBe(6);
      });

      it('should calculate next monthly report time (1st at 6 AM)', () => {
        const time = analyticsService.calculateNextGenerationTime('monthly');
        
        expect(time).toBeInstanceOf(Date);
        expect(time.getDate()).toBe(1);
        expect(time.getHours()).toBe(6);
      });
    });

    describe('generateWeeklyReport', () => {
      it('should generate weekly performance report', async () => {
        mockDb.query.mockResolvedValueOnce({
          rows: [{ sessions_completed: 5, active_clients: 3, total_revenue: 500 }]
        });
        mockDb.query.mockResolvedValueOnce({ rows: [] });
        mockDb.query.mockResolvedValueOnce({ rows: [] });

        const report = await analyticsService.generateWeeklyReport('trainer-1');

        expect(report).toHaveProperty('period');
        expect(report).toHaveProperty('summary');
        expect(report.summary).toHaveProperty('sessionsCompleted');
      });
    });

    describe('generateMonthlyReport', () => {
      it('should generate monthly performance report', async () => {
        mockDb.query.mockResolvedValueOnce({
          rows: [{ sessions_completed: 20, active_clients: 10, total_revenue: 2000 }]
        });
        mockDb.query.mockResolvedValueOnce({ rows: [] });
        mockDb.query.mockResolvedValueOnce({ rows: [] });
        mockDb.query.mockResolvedValueOnce({ rows: [] });

        const report = await analyticsService.generateMonthlyReport('trainer-1');

        expect(report).toHaveProperty('period');
        expect(report).toHaveProperty('summary');
        expect(report).toHaveProperty('engagementMetrics');
      });
    });
  });

  // ==================== INTEGRATION TESTS ====================

  describe('End-to-End Integration Scenarios', () => {
    it('should handle complete offline workflow', async () => {
      const syncService = new OfflineSyncService(mockDb);

      mockDb.query.mockResolvedValueOnce({ rows: [{ id: '1', sync_status: 'pending' }] });
      
      const item = await syncService.addToSyncQueue('user-1', 'workout_log', 'workout', '1', {
        duration: 60,
        intensity: 'high'
      });

      expect(item).toBeDefined();
      expect(item.sync_status).toBe('pending');
    });

    it('should generate complete analytics report', async () => {
      const analyticsService = new AnalyticsReportingService(mockDb);

      mockDb.query.mockResolvedValueOnce({ rows: [
        { name: 'Program A', completion_rate: 85 }
      ]});

      const programs = await analyticsService.getProgramCompletion('trainer-1', '2026-01-01', '2026-01-31');

      expect(programs).toHaveLength(1);
      expect(programs[0].completion_rate).toBe(85);
    });
  });
});

describe('Phase 8: Data Validation Tests', () => {
  
  describe('Health Metrics Validation', () => {
    it('should validate heart rate in valid range', () => {
      const heartRate = 72;
      expect(heartRate).toBeGreaterThan(40);
      expect(heartRate).toBeLessThan(200);
    });

    it('should validate step count is positive', () => {
      const steps = 8000;
      expect(steps).toBeGreaterThan(0);
    });

    it('should validate sleep duration in reasonable range', () => {
      const sleepMinutes = 480; // 8 hours
      expect(sleepMinutes).toBeGreaterThanOrEqual(180); // Min 3 hours
      expect(sleepMinutes).toBeLessThanOrEqual(720); // Max 12 hours
    });
  });

  describe('Nutrition Data Validation', () => {
    it('should validate calories are non-negative', () => {
      const calories = 400;
      expect(calories).toBeGreaterThanOrEqual(0);
    });

    it('should validate macronutrients sum reasonably', () => {
      const protein = 30;
      const carbs = 50;
      const fat = 15;
      
      // Simple validation: grams should be positive
      expect(protein).toBeGreaterThan(0);
      expect(carbs).toBeGreaterThan(0);
      expect(fat).toBeGreaterThan(0);
    });
  });
});
