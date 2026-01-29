import React, { useState, useEffect } from 'react';
import axios from 'axios';

const PaymentConfirmation = () => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPendingSubscriptions();
    fetchPaymentHistory();
  }, []);

  const fetchPendingSubscriptions = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/packages/my-subscriptions?status=pending');
      setSubscriptions(res.data.subscriptions);
    } catch (err) {
      setError('Failed to fetch pending subscriptions');
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentHistory = async () => {
    try {
      const res = await axios.get('/api/payments');
      setPaymentHistory(res.data.payments);
    } catch (err) {
      console.error('Failed to fetch payment history:', err);
    }
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!selectedSubscription) {
      setError('Please select a subscription');
      return;
    }

    try {
      setConfirming(true);
      setError('');
      setMessage('');

      const res = await axios.post('/api/payments/confirm', {
        subscription_id: selectedSubscription.id,
        amount: selectedSubscription.price,
        payment_method: paymentMethod,
        notes: `Payment for ${selectedSubscription.package_name} package`,
      });

      setMessage(`✓ Payment confirmed! Confirmation code: ${res.data.payment.confirmation_code}`);
      setSelectedSubscription(null);
      
      // Refresh data
      setTimeout(() => {
        fetchPendingSubscriptions();
        fetchPaymentHistory();
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to confirm payment');
    } finally {
      setConfirming(false);
    }
  };

  const handleRequestRefund = async (paymentId) => {
    const reason = window.prompt('Please enter refund reason:');
    if (!reason) return;

    try {
      setError('');
      await axios.post(`/api/payments/${paymentId}/refund`, {
        reason,
      });

      setMessage('Refund requested successfully');
      fetchPaymentHistory();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to request refund');
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: 'bg-yellow-100 text-yellow-800',
      completed: 'bg-green-100 text-green-800',
      refunded: 'bg-blue-100 text-blue-800',
      failed: 'bg-red-100 text-red-800',
    };
    return statusMap[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold mb-8 text-gray-800">Payment Confirmation</h1>

      {message && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800">
          {message}
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
          {error}
        </div>
      )}

      {subscriptions.length > 0 ? (
        <div className="mb-8 bg-gray-50 p-6 rounded-lg">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Pending Payments</h2>
          <div className="grid gap-4">
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                className={`p-4 border rounded-lg cursor-pointer transition ${
                  selectedSubscription?.id === sub.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-blue-400'
                }`}
                onClick={() => setSelectedSubscription(sub)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-lg text-gray-800">
                      {sub.package_name}
                    </h3>
                    <p className="text-gray-600 text-sm mt-1">
                      Trainer: {sub.trainer_first_name} {sub.trainer_last_name}
                    </p>
                    <p className="text-gray-600 text-sm">
                      Sessions: {sub.remaining_sessions} sessions
                    </p>
                    <p className="text-gray-600 text-sm">
                      Valid: {new Date(sub.subscription_start).toLocaleDateString()} -{' '}
                      {new Date(sub.subscription_end).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-blue-600">£{sub.price.toFixed(2)}</p>
                    <span className="inline-block mt-2 px-3 py-1 bg-yellow-100 text-yellow-800 rounded text-sm font-medium">
                      Pending
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {selectedSubscription && (
            <form onSubmit={handleConfirmPayment} className="mt-8 bg-white p-6 rounded-lg border border-gray-200">
              <h3 className="text-lg font-semibold mb-4 text-gray-800">Confirm Payment</h3>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="card">Credit/Debit Card</option>
                  <option value="cash">Cash</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-gray-700">
                  <strong>Package:</strong> {selectedSubscription.package_name}
                </p>
                <p className="text-sm text-gray-700 mt-1">
                  <strong>Amount:</strong> £{selectedSubscription.price.toFixed(2)}
                </p>
                <p className="text-sm text-gray-700 mt-1">
                  <strong>Payment Method:</strong> {paymentMethod}
                </p>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={confirming}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg disabled:opacity-50"
                >
                  {confirming ? 'Confirming...' : 'Confirm Payment'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSubscription(null)}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold py-2 px-4 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="mb-8 p-6 bg-gray-50 rounded-lg text-center text-gray-600">
          <p>No pending payments. All set!</p>
        </div>
      )}

      {/* Payment History */}
      <div className="border-t pt-8">
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2"
        >
          Payment History {showHistory ? '▼' : '▶'}
        </button>

        {showHistory && (
          <div className="grid gap-4">
            {paymentHistory.length > 0 ? (
              paymentHistory.map((payment) => (
                <div key={payment.id} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-semibold text-gray-800">
                        {payment.package_name}
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {new Date(payment.created_at).toLocaleDateString()}
                      </p>
                      {payment.confirmation_code && (
                        <p className="text-sm text-gray-600">
                          Confirmation: <span className="font-mono">{payment.confirmation_code}</span>
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-800">
                        £{payment.amount.toFixed(2)}
                      </p>
                      <span className={`inline-block mt-2 px-3 py-1 rounded text-sm font-medium ${getStatusBadge(payment.status)}`}>
                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  {payment.status === 'completed' && (
                    <button
                      onClick={() => handleRequestRefund(payment.id)}
                      className="text-sm text-red-600 hover:text-red-800 font-medium"
                    >
                      Request Refund
                    </button>
                  )}
                </div>
              ))
            ) : (
              <p className="text-gray-600 text-center py-4">No payment history</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentConfirmation;
