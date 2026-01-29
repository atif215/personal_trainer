import React, { useEffect, useState } from 'react';
import analyticsApi, { analyticsHelpers } from '../services/analyticsApi';

/**
 * TrainerAnalyticsDashboard Component
 * Displays revenue and client analytics for trainers
 */
const TrainerAnalyticsDashboard = ({ trainerId }) => {
  const [metrics, setMetrics] = useState(null);
  const [clients, setClients] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [days, setDays] = useState(90);

  useEffect(() => {
    fetchAnalytics();
  }, [trainerId, days]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const [revenueRes, clientsRes, programsRes] = await Promise.all([
        analyticsApi.getTrainerRevenue(trainerId, days),
        analyticsApi.getTrainerClients(trainerId),
        analyticsApi.getTrainerPrograms(trainerId),
      ]);

      setMetrics(revenueRes.data.metrics);
      setClients(clientsRes.data.clients);
      setPrograms(programsRes.data.programs);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch analytics');
      console.error('Error fetching trainer analytics:', err);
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
        <h1 className="text-3xl font-bold">Trainer Analytics Dashboard</h1>
        <select
          value={days}
          onChange={(e) => setDays(parseInt(e.target.value))}
          className="px-4 py-2 border border-gray-300 rounded-lg"
        >
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={180}>Last 6 months</option>
          <option value={365}>Last year</option>
        </select>
      </div>

      {/* Revenue Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Revenue */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Total Revenue</h3>
          <p className="text-3xl font-bold text-green-600 mt-2">
            £{metrics.revenue.total.toFixed(2)}
          </p>
          <p className="text-gray-500 text-xs mt-1">
            {metrics.payments.completed} transactions
          </p>
        </div>

        {/* Refunds */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Refunded</h3>
          <p className="text-3xl font-bold text-red-600 mt-2">
            £{metrics.revenue.refunded.toFixed(2)}
          </p>
          <p className="text-gray-500 text-xs mt-1">
            {metrics.payments.refunded} refunds
          </p>
        </div>

        {/* Net Revenue */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-gray-600 text-sm font-medium">Net Revenue</h3>
          <p className="text-3xl font-bold text-blue-600 mt-2">
            £{metrics.revenue.net.toFixed(2)}
          </p>
          <p className="text-gray-500 text-xs mt-1">After refunds</p>
        </div>
      </div>

      {/* Subscription Status */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Subscription Status</h2>
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-4xl font-bold text-green-600">{metrics.subscriptions.active}</p>
            <p className="text-sm text-gray-600 mt-1">Active</p>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-gray-600">{metrics.subscriptions.expired}</p>
            <p className="text-sm text-gray-600 mt-1">Expired</p>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-red-600">{metrics.subscriptions.cancelled}</p>
            <p className="text-sm text-gray-600 mt-1">Cancelled</p>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-blue-600">{metrics.subscriptions.total}</p>
            <p className="text-sm text-gray-600 mt-1">Total</p>
          </div>
        </div>
      </div>

      {/* Payment Methods */}
      {metrics.payments.paymentMethods && metrics.payments.paymentMethods.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Payment Methods</h2>
          <div className="space-y-3">
            {metrics.payments.paymentMethods.map((method, idx) => (
              <div key={idx} className="flex justify-between items-center pb-3 border-b last:border-b-0">
                <div>
                  <p className="font-medium capitalize">{method.method}</p>
                  <p className="text-sm text-gray-600">{method.count} transactions</p>
                </div>
                <p className="font-semibold">£{method.amount.toFixed(2)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Clients */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Top Clients</h2>
        <div className="space-y-4">
          {clients.slice(0, 10).map((client) => (
            <div key={client.id} className="flex justify-between items-center pb-4 border-b last:border-b-0">
              <div>
                <p className="font-medium">{client.first_name} {client.last_name}</p>
                <p className="text-sm text-gray-600">{client.subscription_status}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold">{client.sessions_attended} sessions</p>
                <p className="text-sm text-gray-600">{client.achievements_earned} achievements</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Program Performance */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Program Performance</h2>
        <div className="space-y-4">
          {programs.slice(0, 5).map((program) => (
            <div key={program.id} className="border-b last:border-b-0 pb-4">
              <div className="flex justify-between mb-2">
                <p className="font-medium">{program.name}</p>
                <p className="text-sm font-semibold text-blue-600">
                  {program.completionRate}% complete
                </p>
              </div>
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>{program.total_enrollments} enrollments</span>
                <span>{program.completed_enrollments} completed</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${program.completionRate}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TrainerAnalyticsDashboard;
