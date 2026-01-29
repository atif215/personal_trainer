import React, { useEffect, useState } from 'react';
import analyticsApi from '../services/analyticsApi';

/**
 * GamificationAnalytics Component
 * Displays gamification metrics for trainer's clients
 */
const GamificationAnalytics = ({ trainerId }) => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchGamificationMetrics();
  }, [trainerId]);

  const fetchGamificationMetrics = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await analyticsApi.getTrainerGamification(trainerId);
      setMetrics(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch gamification metrics');
      console.error('Error fetching gamification metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-4">Loading gamification metrics...</div>;
  }

  if (error) {
    return <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded">{error}</div>;
  }

  if (!metrics) {
    return <div className="p-4">No data available</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold">Gamification Analytics</h1>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Achievements */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Total Achievements</h3>
          <p className="text-3xl font-bold text-purple-600 mt-2">
            {metrics.achievements.totalEarned}
          </p>
          <p className="text-gray-500 text-xs mt-1">badges earned by clients</p>
        </div>

        {/* Average Streak */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Average Streak</h3>
          <p className="text-3xl font-bold text-orange-600 mt-2">
            {metrics.streaks.averageStreak}
          </p>
          <p className="text-gray-500 text-xs mt-1">days</p>
        </div>

        {/* Leaderboard Participation */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Leaderboard Active</h3>
          <p className="text-3xl font-bold text-blue-600 mt-2">
            {metrics.leaderboard.activeThisMonth}
          </p>
          <p className="text-gray-500 text-xs mt-1">clients this month</p>
        </div>

        {/* Habits Tracking */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Habit Completions</h3>
          <p className="text-3xl font-bold text-green-600 mt-2">
            {metrics.habits.totalCompletions}
          </p>
          <p className="text-gray-500 text-xs mt-1">total completions</p>
        </div>
      </div>

      {/* Achievements Breakdown */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Achievement Breakdown</h2>
        {metrics.achievements.breakdown && metrics.achievements.breakdown.length > 0 ? (
          <div className="space-y-4">
            {metrics.achievements.breakdown.map((achievement, idx) => (
              <div key={idx} className="flex items-center justify-between pb-4 border-b last:border-b-0">
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mr-4">
                    <span className="text-xl">🏆</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{achievement.badge}</p>
                    <p className="text-sm text-gray-600">Achievement Badge</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-purple-600">{achievement.timesEarned}</p>
                  <p className="text-xs text-gray-600">earned</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600">No achievements earned yet.</p>
        )}
      </div>

      {/* Streak Statistics */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Streak Statistics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Average Streak */}
          <div className="text-center">
            <p className="text-gray-600 text-sm mb-2">Average Streak</p>
            <div className="flex items-center justify-center">
              <div className="text-4xl font-bold text-orange-600">
                {metrics.streaks.averageStreak}
              </div>
              <div className="ml-3 text-sm">
                <p className="text-gray-600">days</p>
                <p className="text-xs text-gray-500">average</p>
              </div>
            </div>
          </div>

          {/* Max Streak */}
          <div className="text-center">
            <p className="text-gray-600 text-sm mb-2">Longest Streak</p>
            <div className="flex items-center justify-center">
              <div className="text-4xl font-bold text-green-600">
                {metrics.streaks.maxStreak}
              </div>
              <div className="ml-3 text-sm">
                <p className="text-gray-600">days</p>
                <p className="text-xs text-gray-500">record</p>
              </div>
            </div>
          </div>

          {/* Clients with Streaks */}
          <div className="text-center">
            <p className="text-gray-600 text-sm mb-2">Engaged Clients</p>
            <div className="flex items-center justify-center">
              <div className="text-4xl font-bold text-blue-600">
                {metrics.streaks.clientsWithStreaks}
              </div>
              <div className="ml-3 text-sm">
                <p className="text-gray-600">clients</p>
                <p className="text-xs text-gray-500">with streaks</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Leaderboard Insights */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Leaderboard Insights</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Points Overview */}
          <div>
            <h3 className="font-medium text-gray-900 mb-4">Points Overview</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Average Points</span>
                  <span className="font-semibold text-gray-900">
                    {Math.round(metrics.leaderboard.averagePoints)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{
                      width: `${Math.min(100, (metrics.leaderboard.averagePoints / metrics.leaderboard.maxPoints) * 100) || 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Max Points</span>
                  <span className="font-semibold text-gray-900">
                    {Math.round(metrics.leaderboard.maxPoints)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-green-600 h-2 rounded-full" style={{ width: '100%' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Participation Overview */}
          <div>
            <h3 className="font-medium text-gray-900 mb-4">Participation</h3>
            <div className="space-y-4">
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Participants</p>
                    <p className="text-3xl font-bold text-blue-600 mt-1">
                      {metrics.leaderboard.totalParticipants}
                    </p>
                  </div>
                  <div className="text-4xl">📊</div>
                </div>
              </div>

              <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Active This Month</p>
                    <p className="text-3xl font-bold text-green-600 mt-1">
                      {metrics.leaderboard.activeThisMonth}
                    </p>
                  </div>
                  <div className="text-4xl">🔥</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Habit Tracking Insights */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Habit Tracking Insights</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-gradient-to-b from-green-50 to-green-100 rounded-lg">
            <p className="text-5xl font-bold text-green-600 mb-2">
              {metrics.habits.habitsCreated}
            </p>
            <p className="text-gray-700 font-medium">Habits Created</p>
            <p className="text-xs text-gray-600 mt-1">Total habits assigned to clients</p>
          </div>

          <div className="text-center p-4 bg-gradient-to-b from-blue-50 to-blue-100 rounded-lg">
            <p className="text-5xl font-bold text-blue-600 mb-2">
              {metrics.habits.clientsTracking}
            </p>
            <p className="text-gray-700 font-medium">Clients Tracking</p>
            <p className="text-xs text-gray-600 mt-1">Clients with active habits</p>
          </div>

          <div className="text-center p-4 bg-gradient-to-b from-orange-50 to-orange-100 rounded-lg">
            <p className="text-5xl font-bold text-orange-600 mb-2">
              {metrics.habits.totalCompletions}
            </p>
            <p className="text-gray-700 font-medium">Total Completions</p>
            <p className="text-xs text-gray-600 mt-1">Habit completions logged</p>
          </div>
        </div>

        {/* Habit Completion Rate */}
        {metrics.habits.clientsTracking > 0 && (
          <div className="mt-6 pt-6 border-t">
            <p className="font-medium text-gray-900 mb-3">Completion Rate</p>
            <div className="flex items-center">
              <div className="flex-1">
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-gradient-to-r from-green-500 to-green-600 h-4 rounded-full"
                    style={{
                      width: `${metrics.habits.clientsTracking > 0 ? (metrics.habits.totalCompletions / (metrics.habits.clientsTracking * 30) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
              <span className="ml-4 font-semibold text-gray-900">
                {Math.round((metrics.habits.totalCompletions / (metrics.habits.clientsTracking * 30)) * 100) || 0}%
              </span>
            </div>
            <p className="text-xs text-gray-600 mt-2">Based on 30-day period estimate</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default GamificationAnalytics;
