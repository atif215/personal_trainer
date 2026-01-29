import React, { useEffect, useState } from 'react';
import analyticsApi from '../services/analyticsApi';

/**
 * ProgramPerformanceAnalytics Component
 * Displays detailed performance metrics for a specific program
 */
const ProgramPerformanceAnalytics = ({ programId }) => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProgramMetrics();
  }, [programId]);

  const fetchProgramMetrics = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await analyticsApi.getProgramEffectiveness(programId);
      setMetrics(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch program metrics');
      console.error('Error fetching program metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-4">Loading program metrics...</div>;
  }

  if (error) {
    return <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded">{error}</div>;
  }

  if (!metrics) {
    return <div className="p-4">No data available</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold">Program Performance Analysis</h1>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Completion Rate */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Completion Rate</h3>
          <p className="text-3xl font-bold text-green-600 mt-2">
            {metrics.enrollment.completionRate.toFixed(1)}%
          </p>
          <p className="text-gray-500 text-xs mt-1">
            {metrics.enrollment.completed} of {metrics.enrollment.total}
          </p>
        </div>

        {/* Dropout Rate */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Dropout Rate</h3>
          <p className="text-3xl font-bold text-red-600 mt-2">
            {metrics.enrollment.dropoutRate.toFixed(1)}%
          </p>
          <p className="text-gray-500 text-xs mt-1">
            {metrics.enrollment.dropped} clients
          </p>
        </div>

        {/* Avg Progression */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Avg Completion</h3>
          <p className="text-3xl font-bold text-blue-600 mt-2">
            {metrics.progression.averageCompletion}%
          </p>
          <p className="text-gray-500 text-xs mt-1">Average progress</p>
        </div>

        {/* Attendance Rate */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Attendance Rate</h3>
          <p className="text-3xl font-bold text-purple-600 mt-2">
            {metrics.sessions.attendanceRate.toFixed(1)}%
          </p>
          <p className="text-gray-500 text-xs mt-1">
            {metrics.sessions.attended} of {metrics.sessions.total}
          </p>
        </div>
      </div>

      {/* Enrollment Overview */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Enrollment Overview</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-4xl font-bold text-blue-600">{metrics.enrollment.total}</p>
            <p className="text-gray-600 text-sm mt-1">Total Enrollments</p>
          </div>
          <div>
            <p className="text-4xl font-bold text-green-600">{metrics.enrollment.completed}</p>
            <p className="text-gray-600 text-sm mt-1">Completed</p>
          </div>
          <div>
            <p className="text-4xl font-bold text-yellow-600">{metrics.enrollment.active}</p>
            <p className="text-gray-600 text-sm mt-1">In Progress</p>
          </div>
          <div>
            <p className="text-4xl font-bold text-red-600">{metrics.enrollment.dropped}</p>
            <p className="text-gray-600 text-sm mt-1">Dropped</p>
          </div>
        </div>

        {/* Enrollment Chart Equivalent */}
        <div className="mt-6">
          <p className="text-sm font-medium text-gray-700 mb-2">Distribution</p>
          <div className="flex h-8 rounded-full overflow-hidden bg-gray-200">
            <div
              className="bg-green-600"
              style={{
                width: `${metrics.enrollment.total > 0 ? (metrics.enrollment.completed / metrics.enrollment.total) * 100 : 0}%`,
              }}
              title={`Completed: ${metrics.enrollment.completionRate.toFixed(1)}%`}
            />
            <div
              className="bg-yellow-600"
              style={{
                width: `${metrics.enrollment.total > 0 ? (metrics.enrollment.active / metrics.enrollment.total) * 100 : 0}%`,
              }}
              title={`Active: ${((metrics.enrollment.active / metrics.enrollment.total) * 100).toFixed(1)}%`}
            />
            <div
              className="bg-red-600"
              style={{
                width: `${metrics.enrollment.total > 0 ? (metrics.enrollment.dropped / metrics.enrollment.total) * 100 : 0}%`,
              }}
              title={`Dropped: ${metrics.enrollment.dropoutRate.toFixed(1)}%`}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-600 mt-2">
            <span>Completed</span>
            <span>In Progress</span>
            <span>Dropped</span>
          </div>
        </div>
      </div>

      {/* Progression Metrics */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Client Progression</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-gray-600 text-sm mb-2">Average Completion</p>
            <div className="flex items-center">
              <div className="flex-1">
                <div className="flex justify-between mb-1">
                  <span className="text-2xl font-bold">{metrics.progression.averageCompletion}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-blue-600 h-3 rounded-full"
                    style={{ width: `${metrics.progression.averageCompletion}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div>
            <p className="text-gray-600 text-sm mb-2">Best Performer</p>
            <div className="flex items-center">
              <div className="flex-1">
                <div className="flex justify-between mb-1">
                  <span className="text-2xl font-bold">{metrics.progression.maxCompletion}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-green-600 h-3 rounded-full"
                    style={{ width: `${metrics.progression.maxCompletion}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div>
            <p className="text-gray-600 text-sm mb-2">Least Progress</p>
            <div className="flex items-center">
              <div className="flex-1">
                <div className="flex justify-between mb-1">
                  <span className="text-2xl font-bold">{metrics.progression.minCompletion}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-orange-600 h-3 rounded-full"
                    style={{ width: `${metrics.progression.minCompletion}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="text-xs text-gray-600 mt-4">
          {metrics.progression.clientsTracked} clients being tracked
        </p>
      </div>

      {/* Session Metrics */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Session Statistics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-gray-600 text-sm mb-2">Attendance Overview</p>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span>Total Sessions:</span>
                <span className="font-semibold">{metrics.sessions.total}</span>
              </div>
              <div className="flex justify-between">
                <span>Attended:</span>
                <span className="font-semibold text-green-600">{metrics.sessions.attended}</span>
              </div>
              <div className="flex justify-between">
                <span>No-Shows:</span>
                <span className="font-semibold text-red-600">{metrics.sessions.noShows}</span>
              </div>
              <div className="border-t pt-3 flex justify-between font-semibold">
                <span>Attendance Rate:</span>
                <span className="text-blue-600">{metrics.sessions.attendanceRate.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          <div>
            <p className="text-gray-600 text-sm mb-2">Attendance Breakdown</p>
            <div className="flex items-center justify-center">
              <div className="relative w-32 h-32">
                {/* Simple pie chart representation */}
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="60"
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth="12"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="60"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="12"
                    strokeDasharray={`${(metrics.sessions.attendanceRate / 100) * 377} 377`}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl font-bold">
                    {metrics.sessions.attendanceRate.toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-blue-900 mb-4">Recommendations</h2>
        <ul className="space-y-2 text-blue-800">
          {metrics.enrollment.dropoutRate > 30 && (
            <li>
              ⚠️ High dropout rate ({metrics.enrollment.dropoutRate.toFixed(1)}%). Consider
              reviewing program difficulty or adding more support.
            </li>
          )}
          {metrics.sessions.attendanceRate < 70 && (
            <li>
              ⚠️ Attendance rate is below 70%. Implement reminder notifications to improve
              session attendance.
            </li>
          )}
          {metrics.progression.averageCompletion < 50 && (
            <li>
              ⚠️ Average completion is low. Consider breaking the program into smaller
              milestones or adjusting pace.
            </li>
          )}
          {metrics.enrollment.dropoutRate <= 30 && metrics.sessions.attendanceRate >= 70 && (
            <li>✅ Program is performing well! Continue current approach.</li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default ProgramPerformanceAnalytics;
