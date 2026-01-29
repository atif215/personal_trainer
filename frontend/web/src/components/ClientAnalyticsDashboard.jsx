import React, { useEffect, useState } from 'react';
import analyticsApi from '../services/analyticsApi';

/**
 * ClientAnalyticsDashboard Component
 * Displays comprehensive analytics for a specific client
 */
const ClientAnalyticsDashboard = ({ clientId }) => {
  const [metrics, setMetrics] = useState(null);
  const [engagement, setEngagement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [days, setDays] = useState(30);

  useEffect(() => {
    fetchAnalytics();
  }, [clientId, days]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const [progressRes, engagementRes] = await Promise.all([
        analyticsApi.getClientProgress(clientId, days),
        analyticsApi.getClientEngagement(clientId),
      ]);

      setMetrics(progressRes.data.metrics);
      setEngagement(engagementRes.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch analytics');
      console.error('Error fetching client analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-4">Loading analytics...</div>;
  }

  if (error) {
    return <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded">{error}</div>;
  }

  if (!metrics) {
    return <div className="p-4">No data available</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Client Analytics Dashboard</h1>
        <select
          value={days}
          onChange={(e) => setDays(parseInt(e.target.value))}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last year</option>
        </select>
      </div>

      {/* Engagement Score Card */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Engagement Score</h2>
        <div className="flex items-center justify-center">
          <div className="text-6xl font-bold text-blue-600">
            {engagement?.engagementScore || 0}
          </div>
          <div className="ml-4 text-gray-600">
            <p className="text-lg">out of 100</p>
            <p className="text-sm">Overall engagement level</p>
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Sessions Metric */}
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-gray-600 text-sm font-medium">Sessions Completed</h3>
          <p className="text-3xl font-bold text-blue-600 mt-2">
            {metrics.sessions.completed}
          </p>
          <p className="text-gray-500 text-xs mt-1">
            {metrics.sessions.completionRate.toFixed(1)}% completion rate
          </p>
        </div>

        {/* Programs Metric */}
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-gray-600 text-sm font-medium">Programs</h3>
          <p className="text-3xl font-bold text-green-600 mt-2">
            {metrics.programs.completed}/{metrics.programs.total}
          </p>
          <p className="text-gray-500 text-xs mt-1">completed / enrolled</p>
        </div>

        {/* Achievements Metric */}
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-gray-600 text-sm font-medium">Achievements</h3>
          <p className="text-3xl font-bold text-purple-600 mt-2">
            {metrics.achievements.earned}
          </p>
          <p className="text-gray-500 text-xs mt-1">badges earned</p>
        </div>

        {/* Habits Metric */}
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-gray-600 text-sm font-medium">Habits</h3>
          <p className="text-3xl font-bold text-orange-600 mt-2">
            {metrics.habits.averageStreak}
          </p>
          <p className="text-gray-500 text-xs mt-1">day average streak</p>
        </div>
      </div>

      {/* Detailed Metrics Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sessions Detail */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Session Overview</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Attended:</span>
              <span className="font-semibold">{metrics.sessions.completed}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Booked:</span>
              <span className="font-semibold">{metrics.sessions.booked}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Missed:</span>
              <span className="font-semibold text-red-600">{metrics.sessions.missed}</span>
            </div>
            <div className="border-t pt-3 flex justify-between font-semibold">
              <span>Completion Rate:</span>
              <span className="text-blue-600">{metrics.sessions.completionRate.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        {/* Milestones Detail */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Milestones</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Completed:</span>
              <span className="font-semibold">{metrics.milestones.completed}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Total:</span>
              <span className="font-semibold">{metrics.milestones.total}</span>
            </div>
            {metrics.milestones.total > 0 && (
              <>
                <div className="border-t pt-3">
                  <div className="flex justify-between mb-2">
                    <span>Progress:</span>
                    <span className="text-sm">
                      {Math.round((metrics.milestones.completed / metrics.milestones.total) * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${(metrics.milestones.completed / metrics.milestones.total) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Habits Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Habit Tracking</h2>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-4xl font-bold text-orange-600">{metrics.habits.active}</p>
            <p className="text-sm text-gray-600 mt-1">Active Habits</p>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-blue-600">{metrics.habits.completions}</p>
            <p className="text-sm text-gray-600 mt-1">Completions</p>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-purple-600">{metrics.habits.averageStreak}</p>
            <p className="text-sm text-gray-600 mt-1">Day Streak Avg</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientAnalyticsDashboard;
