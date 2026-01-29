import React, { useState, useEffect } from 'react';
import axios from 'axios';

const MySubscriptions = () => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showDetails, setShowDetails] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    fetchSubscriptions();
  }, [statusFilter]);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      let url = '/api/packages/my-subscriptions';
      if (statusFilter !== 'all') {
        url += `?status=${statusFilter}`;
      }
      const res = await axios.get(url);
      setSubscriptions(res.data.subscriptions);
    } catch (err) {
      setError('Failed to fetch subscriptions');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscriptionDetails = async (subscriptionId) => {
    try {
      const res = await axios.get(`/api/packages/subscription/${subscriptionId}`);
      setSelectedSubscription(res.data);
      setShowDetails(subscriptionId);
    } catch (err) {
      setError('Failed to fetch subscription details');
    }
  };

  const checkExpiration = async (subscriptionId) => {
    try {
      setError('');
      const res = await axios.post(`/api/packages/subscription/${subscriptionId}/check-expiration`);
      setMessage(`Package expires in ${res.data.days_until_expiration} days`);
      
      // Refresh subscriptions
      setTimeout(() => {
        fetchSubscriptions();
      }, 2000);
    } catch (err) {
      setError('Failed to check expiration');
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      active: 'bg-green-100 text-green-800',
      expired: 'bg-red-100 text-red-800',
      completed: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };
    return statusMap[status] || 'bg-gray-100 text-gray-800';
  };

  const getDaysRemaining = (endDate) => {
    const end = new Date(endDate);
    const now = new Date();
    const days = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    return days;
  };

  const getProgressPercentage = (initial, remaining) => {
    if (initial === 0) return 0;
    return Math.round(((initial - remaining) / initial) * 100);
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-600">Loading subscriptions...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-4xl font-bold mb-2 text-gray-800">My Subscriptions</h1>
      <p className="text-gray-600 mb-8">Manage your active training packages</p>

      {message && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-800">
          {message}
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
          {error}
        </div>
      )}

      {/* Status Filter */}
      {subscriptions.length > 0 && (
        <div className="mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Filter by Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Subscriptions</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      )}

      {/* Subscriptions List */}
      {subscriptions.length > 0 ? (
        <div className="space-y-6">
          {subscriptions.map((sub) => {
            const daysRemaining = getDaysRemaining(sub.subscription_end);
            const progressPercent = getProgressPercentage(
              sub.initial_sessions,
              sub.remaining_sessions
            );
            const isExpired = daysRemaining < 0;

            return (
              <div
                key={sub.id}
                className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition"
              >
                <div className="p-6">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-800">
                        {sub.package_name}
                      </h2>
                      <p className="text-sm text-gray-600 mt-1">
                        Trainer: {sub.trainer_first_name} {sub.trainer_last_name}
                      </p>
                    </div>
                    <span className={`px-4 py-2 rounded-lg font-semibold text-sm ${getStatusBadge(sub.status)}`}>
                      {sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                    </span>
                  </div>

                  {/* Session Progress */}
                  <div className="mb-6 bg-gray-50 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                      <span className="font-medium text-gray-700">Sessions Used</span>
                      <span className="text-lg font-bold text-gray-800">
                        {sub.initial_sessions - sub.remaining_sessions} / {sub.initial_sessions}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-blue-600 h-full transition-all"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                      {sub.remaining_sessions} sessions remaining
                    </p>
                  </div>

                  {/* Expiration Info */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Start Date</p>
                      <p className="font-semibold text-gray-800">
                        {new Date(sub.subscription_start).toLocaleDateString()}
                      </p>
                    </div>
                    <div className={`p-4 rounded-lg ${isExpired ? 'bg-red-50' : 'bg-green-50'}`}>
                      <p className="text-xs text-gray-600 mb-1">
                        {isExpired ? 'Expired' : 'Expires'}
                      </p>
                      <p className={`font-semibold ${isExpired ? 'text-red-800' : 'text-gray-800'}`}>
                        {new Date(sub.subscription_end).toLocaleDateString()}
                      </p>
                      <p className={`text-xs mt-1 ${isExpired ? 'text-red-600' : 'text-green-600'}`}>
                        {isExpired ? 'Expired' : `${daysRemaining} days left`}
                      </p>
                    </div>
                  </div>

                  {/* Price and Auto-renew */}
                  <div className="mb-6 flex justify-between items-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div>
                      <p className="text-sm text-gray-600">Total Package Price</p>
                      <p className="text-2xl font-bold text-gray-800">£{sub.price.toFixed(2)}</p>
                      {sub.auto_renew && (
                        <p className="text-xs text-yellow-700 mt-1">✓ Auto-renew enabled</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Per Session</p>
                      <p className="text-xl font-bold text-gray-800">
                        £{(sub.price / sub.initial_sessions).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => fetchSubscriptionDetails(sub.id)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
                    >
                      View Sessions
                    </button>
                    <button
                      onClick={() => checkExpiration(sub.id)}
                      className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded-lg transition"
                    >
                      Check Status
                    </button>
                  </div>
                </div>

                {/* Sessions Details */}
                {showDetails === sub.id && selectedSubscription && (
                  <div className="border-t bg-gray-50 p-6">
                    <h3 className="font-semibold text-lg text-gray-800 mb-4">Sessions Used</h3>
                    {selectedSubscription.sessions && selectedSubscription.sessions.length > 0 ? (
                      <div className="space-y-3">
                        {selectedSubscription.sessions.map((session) => (
                          <div key={session.id} className="bg-white p-3 rounded border border-gray-200">
                            <p className="font-medium text-gray-800">
                              {session.first_name} {session.last_name}
                            </p>
                            <p className="text-sm text-gray-600">
                              {new Date(session.start_time).toLocaleDateString()} at{' '}
                              {new Date(session.start_time).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                            <p className="text-xs text-gray-600">
                              Location: {session.location}
                            </p>
                            <p className={`text-xs mt-1 font-medium ${
                              session.status === 'completed' ? 'text-green-600' : 'text-gray-600'
                            }`}>
                              {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-600 text-center py-4">No sessions used yet</p>
                    )}
                    <button
                      onClick={() => setShowDetails(null)}
                      className="mt-4 w-full bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold py-2 rounded-lg transition"
                    >
                      Close
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-600 text-lg mb-4">No subscriptions yet</p>
          <a
            href="/packages"
            className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition"
          >
            Browse Packages
          </a>
        </div>
      )}
    </div>
  );
};

export default MySubscriptions;
