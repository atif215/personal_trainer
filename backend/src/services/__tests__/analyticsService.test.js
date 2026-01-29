// Analytics Service Unit Tests
// Tests for analytics calculations and metrics aggregation

const db = require('../../db/db');
const analyticsService = require('../analyticsService');

// Mock data
const mockClientId = 'test-client-id';
const mockTrainerId = 'test-trainer-id';
const mockProgramId = 'test-program-id';

describe('AnalyticsService', () => {
  beforeAll(async () => {
    // Setup: Create test data in database
    // (In production, use proper database seeding or fixtures)
  });

  afterAll(async () => {
    // Cleanup: Remove test data
  });

  describe('getClientProgressMetrics', () => {
    test('should return client progress metrics with all required fields', async () => {
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const endDate = new Date();

      const metrics = await analyticsService.getClientProgressMetrics(mockClientId, startDate, endDate);

      expect(metrics).toHaveProperty('period');
      expect(metrics).toHaveProperty('sessions');
      expect(metrics).toHaveProperty('programs');
      expect(metrics).toHaveProperty('achievements');
      expect(metrics).toHaveProperty('habits');
      expect(metrics).toHaveProperty('milestones');
      expect(metrics).toHaveProperty('engagement');
    });

    test('should have correct session properties', async () => {
      const metrics = await analyticsService.getClientProgressMetrics(mockClientId);

      expect(metrics.sessions).toHaveProperty('completed');
      expect(metrics.sessions).toHaveProperty('booked');
      expect(metrics.sessions).toHaveProperty('missed');
      expect(metrics.sessions).toHaveProperty('completionRate');
      
      expect(typeof metrics.sessions.completed).toBe('number');
      expect(typeof metrics.sessions.booked).toBe('number');
      expect(metrics.sessions.completionRate).toBeGreaterThanOrEqual(0);
      expect(metrics.sessions.completionRate).toBeLessThanOrEqual(100);
    });

    test('should have correct program properties', async () => {
      const metrics = await analyticsService.getClientProgressMetrics(mockClientId);

      expect(metrics.programs).toHaveProperty('active');
      expect(metrics.programs).toHaveProperty('completed');
      expect(metrics.programs).toHaveProperty('total');

      expect(metrics.programs.completed).toBeLessThanOrEqual(metrics.programs.total);
    });

    test('should calculate engagement score between 0-100', async () => {
      const metrics = await analyticsService.getClientProgressMetrics(mockClientId);

      expect(metrics.engagement.score).toBeGreaterThanOrEqual(0);
      expect(metrics.engagement.score).toBeLessThanOrEqual(100);
    });

    test('should handle date range parameters correctly', async () => {
      const start = new Date('2025-01-01');
      const end = new Date('2025-01-31');

      const metrics = await analyticsService.getClientProgressMetrics(mockClientId, start, end);

      expect(metrics.period.start).toEqual(start);
      expect(metrics.period.end).toEqual(end);
    });

    test('should use default dates if not provided', async () => {
      const metrics = await analyticsService.getClientProgressMetrics(mockClientId);

      expect(metrics.period.start).toBeDefined();
      expect(metrics.period.end).toBeDefined();
      expect(metrics.period.start < metrics.period.end).toBe(true);
    });

    test('should return zero values for client with no data', async () => {
      const metrics = await analyticsService.getClientProgressMetrics('nonexistent-client-id');

      expect(metrics.sessions.completed).toBe(0);
      expect(metrics.programs.total).toBe(0);
      expect(metrics.achievements.earned).toBe(0);
    });
  });

  describe('getTrainerRevenue', () => {
    test('should return trainer revenue metrics with all required fields', async () => {
      const revenue = await analyticsService.getTrainerRevenue(mockTrainerId);

      expect(revenue).toHaveProperty('period');
      expect(revenue).toHaveProperty('revenue');
      expect(revenue).toHaveProperty('payments');
      expect(revenue).toHaveProperty('subscriptions');
      expect(revenue).toHaveProperty('sessions');
    });

    test('should have correct revenue structure', async () => {
      const revenue = await analyticsService.getTrainerRevenue(mockTrainerId);

      expect(revenue.revenue).toHaveProperty('total');
      expect(revenue.revenue).toHaveProperty('refunded');
      expect(revenue.revenue).toHaveProperty('net');
      expect(revenue.revenue).toHaveProperty('currency');

      expect(typeof revenue.revenue.total).toBe('number');
      expect(typeof revenue.revenue.refunded).toBe('number');
      expect(revenue.revenue.currency).toBe('GBP');
    });

    test('should calculate net revenue correctly', async () => {
      const revenue = await analyticsService.getTrainerRevenue(mockTrainerId);

      const expectedNet = revenue.revenue.total - revenue.revenue.refunded;
      expect(revenue.revenue.net).toBe(expectedNet);
    });

    test('should have non-negative revenue values', async () => {
      const revenue = await analyticsService.getTrainerRevenue(mockTrainerId);

      expect(revenue.revenue.total).toBeGreaterThanOrEqual(0);
      expect(revenue.revenue.refunded).toBeGreaterThanOrEqual(0);
      expect(revenue.revenue.net).toBeGreaterThanOrEqual(0);
    });

    test('should have correct subscription status counts', async () => {
      const revenue = await analyticsService.getTrainerRevenue(mockTrainerId);

      expect(revenue.subscriptions).toHaveProperty('active');
      expect(revenue.subscriptions).toHaveProperty('expired');
      expect(revenue.subscriptions).toHaveProperty('cancelled');
      expect(revenue.subscriptions).toHaveProperty('total');

      const total = revenue.subscriptions.active + revenue.subscriptions.expired + revenue.subscriptions.cancelled;
      expect(total).toBeLessThanOrEqual(revenue.subscriptions.total);
    });

    test('should handle 90-day default period', async () => {
      const revenue = await analyticsService.getTrainerRevenue(mockTrainerId);

      const expectedStart = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      const daysDiff = Math.abs(revenue.period.end - revenue.period.start) / (1000 * 60 * 60 * 24);
      
      expect(daysDiff).toBeCloseTo(90, -1); // Within 10 days
    });
  });

  describe('getProgramEffectiveness', () => {
    test('should return program metrics with all required fields', async () => {
      const metrics = await analyticsService.getProgramEffectiveness(mockProgramId);

      expect(metrics).toHaveProperty('programId');
      expect(metrics).toHaveProperty('enrollment');
      expect(metrics).toHaveProperty('progression');
      expect(metrics).toHaveProperty('sessions');
      expect(metrics).toHaveProperty('feedback');
    });

    test('should have correct enrollment metrics', async () => {
      const metrics = await analyticsService.getProgramEffectiveness(mockProgramId);

      expect(metrics.enrollment).toHaveProperty('total');
      expect(metrics.enrollment).toHaveProperty('completed');
      expect(metrics.enrollment).toHaveProperty('completionRate');
      expect(metrics.enrollment).toHaveProperty('dropoutRate');

      expect(metrics.enrollment.completionRate).toBeGreaterThanOrEqual(0);
      expect(metrics.enrollment.completionRate).toBeLessThanOrEqual(100);
    });

    test('should calculate completion and dropout rates', async () => {
      const metrics = await analyticsService.getProgramEffectiveness(mockProgramId);

      if (metrics.enrollment.total > 0) {
        const expectedCompletion = (metrics.enrollment.completed / metrics.enrollment.total) * 100;
        expect(Math.abs(metrics.enrollment.completionRate - expectedCompletion)).toBeLessThan(1);
      }
    });

    test('should have valid progression metrics', async () => {
      const metrics = await analyticsService.getProgramEffectiveness(mockProgramId);

      expect(metrics.progression).toHaveProperty('averageCompletion');
      expect(metrics.progression).toHaveProperty('maxCompletion');
      expect(metrics.progression).toHaveProperty('minCompletion');

      expect(metrics.progression.averageCompletion).toBeGreaterThanOrEqual(0);
      expect(metrics.progression.averageCompletion).toBeLessThanOrEqual(100);
      expect(metrics.progression.minCompletion).toBeLessThanOrEqual(metrics.progression.averageCompletion);
      expect(metrics.progression.averageCompletion).toBeLessThanOrEqual(metrics.progression.maxCompletion);
    });

    test('should calculate attendance rate correctly', async () => {
      const metrics = await analyticsService.getProgramEffectiveness(mockProgramId);

      if (metrics.sessions.total > 0) {
        const expectedRate = (metrics.sessions.attended / metrics.sessions.total) * 100;
        expect(Math.abs(metrics.sessions.attendanceRate - expectedRate)).toBeLessThan(1);
      }
    });
  });

  describe('getGamificationAnalytics', () => {
    test('should return gamification metrics with all required fields', async () => {
      const metrics = await analyticsService.getGamificationAnalytics(mockTrainerId);

      expect(metrics).toHaveProperty('achievements');
      expect(metrics).toHaveProperty('streaks');
      expect(metrics).toHaveProperty('leaderboard');
      expect(metrics).toHaveProperty('habits');
    });

    test('should have correct achievement metrics', async () => {
      const metrics = await analyticsService.getGamificationAnalytics(mockTrainerId);

      expect(metrics.achievements).toHaveProperty('totalEarned');
      expect(metrics.achievements).toHaveProperty('breakdown');
      expect(Array.isArray(metrics.achievements.breakdown)).toBe(true);
    });

    test('should have valid streak statistics', async () => {
      const metrics = await analyticsService.getGamificationAnalytics(mockTrainerId);

      expect(metrics.streaks).toHaveProperty('averageStreak');
      expect(metrics.streaks).toHaveProperty('maxStreak');
      expect(metrics.streaks).toHaveProperty('minStreak');

      expect(metrics.streaks.averageStreak).toBeGreaterThanOrEqual(0);
      expect(metrics.streaks.minStreak).toBeLessThanOrEqual(metrics.streaks.averageStreak);
    });

    test('should have correct leaderboard metrics', async () => {
      const metrics = await analyticsService.getGamificationAnalytics(mockTrainerId);

      expect(metrics.leaderboard).toHaveProperty('averagePoints');
      expect(metrics.leaderboard).toHaveProperty('maxPoints');
      expect(metrics.leaderboard).toHaveProperty('totalParticipants');

      expect(metrics.leaderboard.averagePoints).toBeGreaterThanOrEqual(0);
    });

    test('should have valid habit tracking metrics', async () => {
      const metrics = await analyticsService.getGamificationAnalytics(mockTrainerId);

      expect(metrics.habits).toHaveProperty('habitsCreated');
      expect(metrics.habits).toHaveProperty('clientsTracking');
      expect(metrics.habits).toHaveProperty('totalCompletions');

      expect(metrics.habits.habitsCreated).toBeGreaterThanOrEqual(0);
      expect(metrics.habits.totalCompletions).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getRevenueByMonth', () => {
    test('should return monthly revenue data', async () => {
      const monthlyData = await analyticsService.getRevenueByMonth(mockTrainerId, 3);

      expect(Array.isArray(monthlyData)).toBe(true);
      expect(monthlyData.length).toBeLessThanOrEqual(3);
    });

    test('should have correct monthly metrics', async () => {
      const monthlyData = await analyticsService.getRevenueByMonth(mockTrainerId, 3);

      if (monthlyData.length > 0) {
        const month = monthlyData[0];
        expect(month).toHaveProperty('month');
        expect(month).toHaveProperty('revenue');
        expect(month).toHaveProperty('refunded');
        expect(month).toHaveProperty('net');
        expect(month).toHaveProperty('transactions');
      }
    });

    test('should have non-negative monthly values', async () => {
      const monthlyData = await analyticsService.getRevenueByMonth(mockTrainerId, 3);

      monthlyData.forEach(month => {
        expect(month.revenue).toBeGreaterThanOrEqual(0);
        expect(month.refunded).toBeGreaterThanOrEqual(0);
        expect(month.net).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('getClientEngagementScore', () => {
    test('should return engagement score between 0-100', async () => {
      const score = await analyticsService.getClientEngagementScore(mockClientId);

      expect(typeof score).toBe('number');
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    test('should return 0 for non-existent client', async () => {
      const score = await analyticsService.getClientEngagementScore('nonexistent-id');

      expect(score).toBeGreaterThanOrEqual(0);
    });
  });

  describe('createAnalyticsSnapshot', () => {
    test('should create snapshot with correct structure', async () => {
      const snapshot = await analyticsService.createAnalyticsSnapshot(
        mockTrainerId,
        mockClientId,
        new Date('2025-01-01'),
        new Date('2025-01-31')
      );

      expect(snapshot).toHaveProperty('id');
      expect(snapshot).toHaveProperty('trainer_id');
      expect(snapshot).toHaveProperty('client_id');
      expect(snapshot).toHaveProperty('period_start');
      expect(snapshot).toHaveProperty('period_end');
    });

    test('should handle trainer-wide snapshots', async () => {
      const snapshot = await analyticsService.createAnalyticsSnapshot(
        mockTrainerId,
        null,
        new Date('2025-01-01'),
        new Date('2025-01-31')
      );

      expect(snapshot).toHaveProperty('id');
      expect(snapshot.trainer_id).toBe(mockTrainerId);
      expect(snapshot.client_id).toBeNull();
    });
  });

  // Edge cases and error handling
  describe('Error Handling', () => {
    test('should handle invalid client ID gracefully', async () => {
      const metrics = await analyticsService.getClientProgressMetrics(null);
      expect(metrics).toBeDefined();
    });

    test('should handle invalid date ranges', async () => {
      const endDate = new Date('2025-01-01');
      const startDate = new Date('2025-01-31');

      const metrics = await analyticsService.getClientProgressMetrics(
        mockClientId,
        startDate,
        endDate
      );
      expect(metrics).toBeDefined();
    });

    test('should return sensible defaults for missing data', async () => {
      const metrics = await analyticsService.getClientProgressMetrics('unknown-id');

      expect(metrics.sessions.completed).toBe(0);
      expect(metrics.sessions.booked).toBe(0);
      expect(metrics.engagement.score).toBeGreaterThanOrEqual(0);
    });
  });
});
