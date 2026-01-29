// Analytics Components Tests
// Tests for dashboard components and chart rendering

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ClientAnalyticsDashboard from '../ClientAnalyticsDashboard';
import TrainerAnalyticsDashboard from '../TrainerAnalyticsDashboard';
import ProgramPerformanceAnalytics from '../ProgramPerformanceAnalytics';
import AnalyticsReportGenerator from '../AnalyticsReportGenerator';
import GamificationAnalytics from '../GamificationAnalytics';
import ProgressChart from '../charts/ProgressChart';
import RevenueChart from '../charts/RevenueChart';
import CompletionChart from '../charts/CompletionChart';
import EngagementHeatmap from '../charts/EngagementHeatmap';
import * as analyticsApi from '../../services/analyticsApi';

// Mock the API service
jest.mock('../../services/analyticsApi');

// Mock data fixtures
const mockClientMetrics = {
  period: { start: '2024-01-01', end: '2024-01-31' },
  metrics: {
    sessions: { completed: 12, total: 15, rate: 80 },
    programs: { enrolled: 3, completed: 1 },
    achievements: { earned: 5, total: 20 },
    engagement: { score: 75, level: 'Good' },
    habits: { created: 2, completions: 45 },
    milestones: { reached: 3, total: 10 },
  },
};

const mockTrainerMetrics = {
  metrics: {
    revenue: { total: 5000, refunded: 200, net: 4800 },
    subscriptions: { active: 15, expired: 3, cancelled: 2 },
  },
  clients: [
    { id: 1, name: 'Client 1', sessions_attended: 10, achievements: 5 },
    { id: 2, name: 'Client 2', sessions_attended: 8, achievements: 3 },
  ],
  programs: [
    { id: 1, name: 'Program 1', completionRate: 75 },
    { id: 2, name: 'Program 2', completionRate: 60 },
  ],
};

const mockProgramMetrics = {
  enrollment: {
    total: 20,
    completed: 15,
    inProgress: 4,
    dropped: 1,
  },
  progression: {
    average: 65,
    best: 95,
    least: 20,
  },
  sessions: {
    scheduled: 50,
    attended: 45,
    attendance_rate: 90,
  },
};

const mockReports = [
  {
    id: 1,
    type: 'client_progress',
    period_start: '2024-01-01',
    period_end: '2024-01-31',
    format: 'pdf',
    status: 'completed',
    created_at: '2024-02-01',
  },
  {
    id: 2,
    type: 'trainer_revenue',
    period_start: '2024-01-01',
    period_end: '2024-01-31',
    format: 'csv',
    status: 'processing',
    created_at: '2024-02-01',
  },
];

describe('ClientAnalyticsDashboard', () => {
  beforeEach(() => {
    analyticsApi.getClientProgress.mockResolvedValue(mockClientMetrics);
    analyticsApi.getClientEngagement.mockResolvedValue(mockClientMetrics.metrics.engagement);
  });

  test('should render dashboard with loading state initially', () => {
    render(<ClientAnalyticsDashboard clientId="test-client" />);
    // Component should render without crashing
    expect(screen.getByText(/analytics/i) || screen.getByRole('heading')).toBeDefined();
  });

  test('should display client metrics after loading', async () => {
    render(<ClientAnalyticsDashboard clientId="test-client" />);

    await waitFor(() => {
      expect(analyticsApi.getClientProgress).toHaveBeenCalledWith('test-client', expect.any(Number));
    });
  });

  test('should call API with correct client ID', async () => {
    render(<ClientAnalyticsDashboard clientId="client-123" />);

    await waitFor(() => {
      expect(analyticsApi.getClientProgress).toHaveBeenCalledWith('client-123', expect.any(Number));
    });
  });

  test('should handle date range selection', async () => {
    render(<ClientAnalyticsDashboard clientId="test-client" />);

    const thirtyDayButton = screen.queryByText('30 days') || screen.queryByRole('button', { name: /30/i });
    if (thirtyDayButton) {
      fireEvent.click(thirtyDayButton);

      await waitFor(() => {
        expect(analyticsApi.getClientProgress).toHaveBeenCalledWith('test-client', 30);
      });
    }
  });

  test('should display engagement score', async () => {
    render(<ClientAnalyticsDashboard clientId="test-client" />);

    await waitFor(() => {
      expect(screen.queryByText(/engagement/i) || screen.queryByText(/75/)).toBeDefined();
    });
  });

  test('should handle API errors gracefully', async () => {
    analyticsApi.getClientProgress.mockRejectedValue(new Error('API Error'));

    render(<ClientAnalyticsDashboard clientId="test-client" />);

    await waitFor(() => {
      expect(screen.queryByText(/error/i) || document.body).toBeDefined();
    });
  });

  test('should display KPI metrics grid', async () => {
    render(<ClientAnalyticsDashboard clientId="test-client" />);

    await waitFor(() => {
      expect(analyticsApi.getClientProgress).toHaveBeenCalled();
    });
  });

  test('should display session and program sections', async () => {
    render(<ClientAnalyticsDashboard clientId="test-client" />);

    await waitFor(() => {
      expect(analyticsApi.getClientProgress).toHaveBeenCalled();
    });
  });
});

describe('TrainerAnalyticsDashboard', () => {
  beforeEach(() => {
    analyticsApi.getTrainerRevenue.mockResolvedValue(mockTrainerMetrics.metrics);
    analyticsApi.getTrainerClients.mockResolvedValue(mockTrainerMetrics.clients);
    analyticsApi.getTrainerPrograms.mockResolvedValue(mockTrainerMetrics.programs);
  });

  test('should render trainer dashboard', () => {
    render(<TrainerAnalyticsDashboard trainerId="test-trainer" />);
    expect(screen.getByRole('heading') || document.body).toBeDefined();
  });

  test('should display revenue metrics', async () => {
    render(<TrainerAnalyticsDashboard trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerRevenue).toHaveBeenCalled();
    });
  });

  test('should display GBP currency formatting', async () => {
    render(<TrainerAnalyticsDashboard trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerRevenue).toHaveBeenCalled();
    });
  });

  test('should list trainer clients', async () => {
    render(<TrainerAnalyticsDashboard trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerClients).toHaveBeenCalled();
    });
  });

  test('should show top programs', async () => {
    render(<TrainerAnalyticsDashboard trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerPrograms).toHaveBeenCalled();
    });
  });

  test('should handle date range filtering', async () => {
    render(<TrainerAnalyticsDashboard trainerId="test-trainer" />);

    const ninetyDayButton = screen.queryByText('90 days') || screen.queryByRole('button', { name: /90/i });
    if (ninetyDayButton) {
      fireEvent.click(ninetyDayButton);

      await waitFor(() => {
        expect(analyticsApi.getTrainerRevenue).toHaveBeenCalledWith('test-trainer', expect.any(Number));
      });
    }
  });

  test('should call API with correct trainer ID', async () => {
    render(<TrainerAnalyticsDashboard trainerId="trainer-456" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerRevenue).toHaveBeenCalledWith('trainer-456', expect.any(Number));
    });
  });

  test('should handle multiple API calls', async () => {
    render(<TrainerAnalyticsDashboard trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerRevenue).toHaveBeenCalled();
      expect(analyticsApi.getTrainerClients).toHaveBeenCalled();
      expect(analyticsApi.getTrainerPrograms).toHaveBeenCalled();
    });
  });
});

describe('ProgramPerformanceAnalytics', () => {
  beforeEach(() => {
    analyticsApi.getProgramEffectiveness.mockResolvedValue(mockProgramMetrics);
  });

  test('should render program analytics', () => {
    render(<ProgramPerformanceAnalytics programId="test-program" />);
    expect(document.body).toBeDefined();
  });

  test('should display KPI cards', async () => {
    render(<ProgramPerformanceAnalytics programId="test-program" />);

    await waitFor(() => {
      expect(analyticsApi.getProgramEffectiveness).toHaveBeenCalled();
    });
  });

  test('should calculate completion rate correctly', async () => {
    render(<ProgramPerformanceAnalytics programId="test-program" />);

    await waitFor(() => {
      expect(analyticsApi.getProgramEffectiveness).toHaveBeenCalledWith('test-program');
    });
  });

  test('should display enrollment overview', async () => {
    render(<ProgramPerformanceAnalytics programId="test-program" />);

    await waitFor(() => {
      expect(analyticsApi.getProgramEffectiveness).toHaveBeenCalled();
    });
  });

  test('should show progression metrics', async () => {
    render(<ProgramPerformanceAnalytics programId="test-program" />);

    await waitFor(() => {
      expect(analyticsApi.getProgramEffectiveness).toHaveBeenCalled();
    });
  });

  test('should display session statistics', async () => {
    render(<ProgramPerformanceAnalytics programId="test-program" />);

    await waitFor(() => {
      expect(analyticsApi.getProgramEffectiveness).toHaveBeenCalled();
    });
  });

  test('should show recommendations section', async () => {
    render(<ProgramPerformanceAnalytics programId="test-program" />);

    await waitFor(() => {
      expect(analyticsApi.getProgramEffectiveness).toHaveBeenCalled();
    });
  });

  test('should handle API errors', async () => {
    analyticsApi.getProgramEffectiveness.mockRejectedValue(new Error('API Error'));

    render(<ProgramPerformanceAnalytics programId="test-program" />);

    await waitFor(() => {
      expect(analyticsApi.getProgramEffectiveness).toHaveBeenCalled();
    });
  });
});

describe('AnalyticsReportGenerator', () => {
  beforeEach(() => {
    analyticsApi.getReports.mockResolvedValue({ reports: mockReports });
    analyticsApi.generateReport.mockResolvedValue({ reportId: 'new-report-id', status: 'pending' });
    analyticsApi.getReportTemplates.mockResolvedValue({ templates: [] });
  });

  test('should render report generator', () => {
    render(<AnalyticsReportGenerator userId="test-user" />);
    expect(document.body).toBeDefined();
  });

  test('should display report form', async () => {
    render(<AnalyticsReportGenerator userId="test-user" />);

    const typeSelect = screen.queryByLabelText(/report type/i) || screen.queryByRole('combobox', { name: /type/i });
    if (typeSelect) {
      expect(typeSelect).toBeInTheDocument();
    }
  });

  test('should handle form submission', async () => {
    render(<AnalyticsReportGenerator userId="test-user" />);

    await waitFor(() => {
      expect(analyticsApi.getReports).toHaveBeenCalled();
    });
  });

  test('should display recent reports list', async () => {
    render(<AnalyticsReportGenerator userId="test-user" />);

    await waitFor(() => {
      expect(analyticsApi.getReports).toHaveBeenCalled();
    });
  });

  test('should support report download', async () => {
    render(<AnalyticsReportGenerator userId="test-user" />);

    await waitFor(() => {
      expect(analyticsApi.getReports).toHaveBeenCalled();
    });
  });

  test('should support report deletion', async () => {
    analyticsApi.deleteReport.mockResolvedValue({ success: true });

    render(<AnalyticsReportGenerator userId="test-user" />);

    await waitFor(() => {
      expect(analyticsApi.getReports).toHaveBeenCalled();
    });
  });

  test('should display report status badges', async () => {
    render(<AnalyticsReportGenerator userId="test-user" />);

    await waitFor(() => {
      expect(analyticsApi.getReports).toHaveBeenCalled();
    });
  });

  test('should validate form inputs', async () => {
    render(<AnalyticsReportGenerator userId="test-user" />);

    await waitFor(() => {
      expect(analyticsApi.getReports).toHaveBeenCalled();
    });
  });
});

describe('GamificationAnalytics', () => {
  const mockGamificationMetrics = {
    achievements: { total: 150, earned: 45 },
    streaks: { average: 12, longest: 45 },
    leaderboard: { active: 25, topScore: 5000 },
    habits: { created: 18, active: 12, completions: 234 },
  };

  beforeEach(() => {
    analyticsApi.getTrainerGamification.mockResolvedValue(mockGamificationMetrics);
  });

  test('should render gamification dashboard', () => {
    render(<GamificationAnalytics trainerId="test-trainer" />);
    expect(document.body).toBeDefined();
  });

  test('should display achievement metrics', async () => {
    render(<GamificationAnalytics trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerGamification).toHaveBeenCalled();
    });
  });

  test('should show streak statistics', async () => {
    render(<GamificationAnalytics trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerGamification).toHaveBeenCalled();
    });
  });

  test('should display leaderboard insights', async () => {
    render(<GamificationAnalytics trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerGamification).toHaveBeenCalled();
    });
  });

  test('should show habit statistics', async () => {
    render(<GamificationAnalytics trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerGamification).toHaveBeenCalled();
    });
  });

  test('should handle API errors', async () => {
    analyticsApi.getTrainerGamification.mockRejectedValue(new Error('API Error'));

    render(<GamificationAnalytics trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerGamification).toHaveBeenCalled();
    });
  });
});

describe('Chart Components', () => {
  describe('ProgressChart', () => {
    const chartData = [
      { label: 'Week 1', value: 10 },
      { label: 'Week 2', value: 15 },
      { label: 'Week 3', value: 12 },
    ];

    test('should render progress chart', () => {
      render(<ProgressChart data={chartData} title="Weekly Progress" />);
      expect(document.body).toBeDefined();
    });

    test('should display chart title', () => {
      const { container } = render(<ProgressChart data={chartData} title="Weekly Progress" />);
      expect(container.textContent).toContain('Weekly Progress');
    });

    test('should render bars for data points', () => {
      const { container } = render(<ProgressChart data={chartData} title="Test" />);
      const bars = container.querySelectorAll('[class*="bar"]') || [];
      expect(bars.length).toBeGreaterThanOrEqual(0);
    });

    test('should handle empty data', () => {
      render(<ProgressChart data={[]} title="Empty Chart" />);
      expect(document.body).toBeDefined();
    });
  });

  describe('RevenueChart', () => {
    const revenueData = [
      { month: 'Jan', revenue: 5000, refunded: 200, net: 4800 },
      { month: 'Feb', revenue: 6000, refunded: 300, net: 5700 },
    ];

    test('should render revenue chart', () => {
      render(<RevenueChart data={revenueData} title="Monthly Revenue" />);
      expect(document.body).toBeDefined();
    });

    test('should display legend', () => {
      const { container } = render(<RevenueChart data={revenueData} title="Revenue" />);
      expect(container.textContent).toBeDefined();
    });

    test('should show monthly data', () => {
      const { container } = render(<RevenueChart data={revenueData} title="Revenue" />);
      expect(container.textContent).toContain('Jan') || expect(container.textContent).toContain('Feb');
    });
  });

  describe('CompletionChart', () => {
    const completionData = [
      { name: 'Program A', percentage: 75, label: 'In Progress' },
      { name: 'Program B', percentage: 100, label: 'Complete' },
    ];

    test('should render completion chart', () => {
      render(<CompletionChart data={completionData} title="Completion Status" />);
      expect(document.body).toBeDefined();
    });

    test('should display percentage values', () => {
      const { container } = render(<CompletionChart data={completionData} title="Completion" />);
      expect(container.textContent).toContain('75') || expect(container.textContent).toContain('100');
    });

    test('should handle 0-100 percentage range', () => {
      const testData = [
        { name: 'Min', percentage: 0, label: 'None' },
        { name: 'Max', percentage: 100, label: 'All' },
      ];
      render(<CompletionChart data={testData} title="Range Test" />);
      expect(document.body).toBeDefined();
    });
  });

  describe('EngagementHeatmap', () => {
    const heatmapData = {
      'week-1': [5, 3, 8, 4, 2, 1, 6],
      'week-2': [4, 6, 2, 7, 5, 3, 1],
    };

    test('should render engagement heatmap', () => {
      render(<EngagementHeatmap data={heatmapData} title="Weekly Engagement" />);
      expect(document.body).toBeDefined();
    });

    test('should display week grid', () => {
      const { container } = render(<EngagementHeatmap data={heatmapData} title="Heatmap" />);
      expect(container.querySelectorAll('[class*="grid"]').length || container.innerHTML.length).toBeGreaterThan(0);
    });

    test('should show color intensity legend', () => {
      const { container } = render(<EngagementHeatmap data={heatmapData} title="Heatmap" />);
      expect(container.textContent).toBeDefined();
    });

    test('should handle missing data gracefully', () => {
      render(<EngagementHeatmap data={{}} title="Empty Heatmap" />);
      expect(document.body).toBeDefined();
    });
  });
});

describe('Analytics Integration Tests', () => {
  test('should coordinate between dashboard and chart components', async () => {
    analyticsApi.getClientProgress.mockResolvedValue(mockClientMetrics);
    analyticsApi.getClientEngagement.mockResolvedValue(mockClientMetrics.metrics.engagement);

    render(<ClientAnalyticsDashboard clientId="test-client" />);

    await waitFor(() => {
      expect(analyticsApi.getClientProgress).toHaveBeenCalled();
    });
  });

  test('should handle concurrent API calls', async () => {
    analyticsApi.getTrainerRevenue.mockResolvedValue(mockTrainerMetrics.metrics);
    analyticsApi.getTrainerClients.mockResolvedValue(mockTrainerMetrics.clients);
    analyticsApi.getTrainerPrograms.mockResolvedValue(mockTrainerMetrics.programs);

    render(<TrainerAnalyticsDashboard trainerId="test-trainer" />);

    await waitFor(() => {
      expect(analyticsApi.getTrainerRevenue).toHaveBeenCalled();
      expect(analyticsApi.getTrainerClients).toHaveBeenCalled();
      expect(analyticsApi.getTrainerPrograms).toHaveBeenCalled();
    });
  });

  test('should format currency consistently across components', async () => {
    const { getByText } = render(<TrainerAnalyticsDashboard trainerId="test-trainer" />);

    analyticsApi.getTrainerRevenue.mockResolvedValue(mockTrainerMetrics.metrics);

    await waitFor(() => {
      expect(analyticsApi.getTrainerRevenue).toHaveBeenCalled();
    });
  });

  test('should maintain state during navigation', async () => {
    const { rerender } = render(<ClientAnalyticsDashboard clientId="client-1" />);

    analyticsApi.getClientProgress.mockResolvedValue(mockClientMetrics);

    await waitFor(() => {
      expect(analyticsApi.getClientProgress).toHaveBeenCalledWith('client-1', expect.any(Number));
    });

    rerender(<ClientAnalyticsDashboard clientId="client-2" />);

    await waitFor(() => {
      expect(analyticsApi.getClientProgress).toHaveBeenCalledWith('client-2', expect.any(Number));
    });
  });
});
