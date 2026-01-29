// Frontend Analytics API Service
// Communicates with backend analytics endpoints
// All currency values in GBP (British Pounds - £)

import api from './api';

export const analyticsApi = {
  /**
   * Client Analytics
   */

  // Get comprehensive client progress metrics
  getClientProgress: (clientId, days = 30) =>
    api.get(`/analytics/clients/${clientId}/progress`, { params: { days } }),

  // Get client session statistics
  getClientSessions: (clientId, days = 30, status = null) =>
    api.get(`/analytics/clients/${clientId}/sessions`, { params: { days, status } }),

  // Get client program progress
  getClientPrograms: (clientId) =>
    api.get(`/analytics/clients/${clientId}/programs`),

  // Get client achievements and badges
  getClientAchievements: (clientId) =>
    api.get(`/analytics/clients/${clientId}/achievements`),

  // Get client engagement metrics
  getClientEngagement: (clientId) =>
    api.get(`/analytics/clients/${clientId}/engagement`),

  /**
   * Trainer Analytics
   */

  // Get trainer revenue metrics
  getTrainerRevenue: (trainerId, days = 90) =>
    api.get(`/analytics/trainers/${trainerId}/revenue`, { params: { days } }),

  // Get trainer's client list with metrics
  getTrainerClients: (trainerId, limit = 50, offset = 0) =>
    api.get(`/analytics/trainers/${trainerId}/clients`, { params: { limit, offset } }),

  // Get trainer's program performance metrics
  getTrainerPrograms: (trainerId) =>
    api.get(`/analytics/trainers/${trainerId}/programs`),

  // Get trainer's gamification analytics
  getTrainerGamification: (trainerId) =>
    api.get(`/analytics/trainers/${trainerId}/gamification`),

  /**
   * Program Analytics
   */

  // Get program effectiveness metrics
  getProgramEffectiveness: (programId) =>
    api.get(`/analytics/programs/${programId}/effectiveness`),

  /**
   * Reports
   */

  // Get list of user's reports
  getReports: (limit = 20, offset = 0) =>
    api.get('/analytics/reports', { params: { limit, offset } }),

  // Generate a new report
  generateReport: (reportType, period = '30days', format = 'pdf') =>
    api.post('/analytics/reports/generate', { reportType, period, format }),

  // Get specific report details
  getReport: (reportId) =>
    api.get(`/analytics/reports/${reportId}`),

  // Download report file
  downloadReport: (reportId) =>
    api.get(`/analytics/reports/${reportId}/download`),

  // Delete report
  deleteReport: (reportId) =>
    api.delete(`/analytics/reports/${reportId}`),

  /**
   * Report Templates
   */

  // Get available report templates
  getReportTemplates: () =>
    api.get('/analytics/report-templates'),

  // Create custom report template (admin only)
  createReportTemplate: (name, description, templateType, fields) =>
    api.post('/analytics/report-templates', {
      name,
      description,
      templateType,
      fields,
    }),
};

/**
 * Helper functions for data formatting and processing
 */

export const analyticsHelpers = {
  /**
   * Format currency values for display
   */
  formatCurrency: (amount, currency = 'GBP') => {
    if (amount === null || amount === undefined) return '£0.00';
    const formatter = new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency,
    });
    return formatter.format(amount);
  },

  /**
   * Format percentage values
   */
  formatPercentage: (value, decimals = 1) => {
    if (value === null || value === undefined) return '0%';
    return `${parseFloat(value).toFixed(decimals)}%`;
  },

  /**
   * Format date range for display
   */
  formatDateRange: (startDate, endDate) => {
    const start = new Date(startDate).toLocaleDateString('en-GB');
    const end = new Date(endDate).toLocaleDateString('en-GB');
    return `${start} - ${end}`;
  },

  /**
   * Get engagement level label from score
   */
  getEngagementLevel: (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Moderate';
    if (score >= 20) return 'Low';
    return 'Very Low';
  },

  /**
   * Get engagement color for visual display
   */
  getEngagementColor: (score) => {
    if (score >= 80) return '#10b981'; // Green
    if (score >= 60) return '#3b82f6'; // Blue
    if (score >= 40) return '#f59e0b'; // Amber
    if (score >= 20) return '#ef4444'; // Red
    return '#6b7280'; // Gray
  },

  /**
   * Calculate trend direction and percentage
   */
  calculateTrend: (currentValue, previousValue) => {
    if (previousValue === 0 || previousValue === null) {
      return { direction: 'neutral', percentage: 0 };
    }
    const change = ((currentValue - previousValue) / previousValue) * 100;
    return {
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'neutral',
      percentage: Math.abs(change).toFixed(1),
    };
  },

  /**
   * Group data by time period
   */
  groupByPeriod: (data, dateField, period = 'month') => {
    const grouped = {};
    
    data.forEach(item => {
      const date = new Date(item[dateField]);
      let key;

      if (period === 'month') {
        key = date.toLocaleDateString('en-GB', { year: 'numeric', month: 'long' });
      } else if (period === 'week') {
        const weekNumber = Math.ceil(date.getDate() / 7);
        key = `Week ${weekNumber}`;
      } else if (period === 'day') {
        key = date.toLocaleDateString('en-GB');
      }

      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(item);
    });

    return grouped;
  },

  /**
   * Calculate average of numeric field
   */
  calculateAverage: (data, field) => {
    if (!data || data.length === 0) return 0;
    const sum = data.reduce((acc, item) => acc + (parseFloat(item[field]) || 0), 0);
    return (sum / data.length).toFixed(2);
  },

  /**
   * Calculate sum of numeric field
   */
  calculateSum: (data, field) => {
    if (!data || data.length === 0) return 0;
    return data.reduce((acc, item) => acc + (parseFloat(item[field]) || 0), 0);
  },

  /**
   * Get max value from data
   */
  getMax: (data, field) => {
    if (!data || data.length === 0) return 0;
    return Math.max(...data.map(item => parseFloat(item[field]) || 0));
  },

  /**
   * Get min value from data
   */
  getMin: (data, field) => {
    if (!data || data.length === 0) return 0;
    return Math.min(...data.map(item => parseFloat(item[field]) || 0));
  },

  /**
   * Transform monthly revenue data for charting
   */
  transformMonthlyRevenueForChart: (monthlyData) => {
    return monthlyData.map(item => ({
      month: new Date(item.month).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
      revenue: parseFloat(item.revenue || 0),
      refunded: parseFloat(item.refunded || 0),
      net: parseFloat(item.net || 0),
    }));
  },

  /**
   * Transform sessions data for charting
   */
  transformSessionsForChart: (sessions) => {
    const grouped = this.groupByPeriod(sessions, 'start_time', 'week');
    return Object.entries(grouped).map(([period, items]) => ({
      period,
      attended: items.filter(s => s.attendance_status === 'attended').length,
      missed: items.filter(s => s.attendance_status === 'no_show').length,
      total: items.length,
    }));
  },

  /**
   * Transform program data for charting
   */
  transformProgramsForChart: (programs) => {
    return programs.map(p => ({
      name: p.name,
      completion: parseFloat(p.completion_percentage || 0),
      enrolled: parseInt(p.total_exercises || 0),
    }));
  },

  /**
   * Generate summary statistics
   */
  generateSummary: (metrics) => {
    return {
      totalSessions: metrics.sessions?.booked || 0,
      completionRate: metrics.sessions?.completionRate || 0,
      activePrograms: metrics.programs?.active || 0,
      achievementsEarned: metrics.achievements?.earned || 0,
      engagementScore: metrics.engagement?.score || 0,
    };
  },
};

export default analyticsApi;
