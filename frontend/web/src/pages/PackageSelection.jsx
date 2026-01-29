import React, { useState, useEffect } from 'react';
import axios from 'axios';

const PackageSelection = () => {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [autoRenew, setAutoRenew] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [filterTrainer, setFilterTrainer] = useState('');
  const [trainers, setTrainers] = useState([]);

  useEffect(() => {
    fetchPackages();
  }, [filterTrainer]);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      let url = '/api/packages';
      if (filterTrainer) {
        url += `?trainer_id=${filterTrainer}`;
      }
      const res = await axios.get(url);
      setPackages(res.data.packages);
      
      // Extract unique trainers for filter
      const uniqueTrainers = [...new Set(res.data.packages.map(p => JSON.stringify({
        id: p.trainer_id,
        name: `${p.first_name} ${p.last_name}`
      })))].map(t => JSON.parse(t));
      setTrainers(uniqueTrainers);
    } catch (err) {
      setError('Failed to fetch packages');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (e) => {
    e.preventDefault();
    if (!selectedPackage) return;

    try {
      setPurchasing(true);
      setError('');
      setMessage('');

      const res = await axios.post(`/api/packages/${selectedPackage.id}/purchase`, {
        auto_renew: autoRenew,
      });

      setMessage(`✓ Subscription created! Next step: Confirm payment with code ${res.data.subscription.id}`);
      setShowModal(false);
      setSelectedPackage(null);
      
      setTimeout(() => {
        window.location.href = '/payment-confirmation';
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to purchase package');
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-600">Loading packages...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-4xl font-bold mb-2 text-gray-800">Training Packages</h1>
      <p className="text-gray-600 mb-8">Choose a package that fits your fitness goals</p>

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

      {/* Filter by Trainer */}
      {trainers.length > 0 && (
        <div className="mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Filter by Trainer
          </label>
          <select
            value={filterTrainer}
            onChange={(e) => setFilterTrainer(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Trainers</option>
            {trainers.map((trainer) => (
              <option key={trainer.id} value={trainer.id}>
                {trainer.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Packages Grid */}
      {packages.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition"
            >
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-2">{pkg.name}</h3>
                <p className="text-sm text-gray-600 mb-4">
                  by {pkg.first_name} {pkg.last_name}
                </p>

                {pkg.description && (
                  <p className="text-gray-600 text-sm mb-4">{pkg.description}</p>
                )}

                <div className="space-y-2 mb-6 bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between">
                    <span className="text-gray-700 font-medium">Sessions:</span>
                    <span className="text-gray-900 font-semibold">{pkg.session_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700 font-medium">Duration:</span>
                    <span className="text-gray-900 font-semibold">{pkg.duration_days} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700 font-medium">Per Session:</span>
                    <span className="text-gray-900 font-semibold">
                      £{(pkg.price / pkg.session_count).toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="mb-6">
                  <div className="text-4xl font-bold text-blue-600">
                    £{pkg.price.toFixed(2)}
                  </div>
                  {pkg.is_recurring && (
                    <p className="text-xs text-gray-600 mt-1">Auto-renews after expiry</p>
                  )}
                </div>

                <button
                  onClick={() => {
                    setSelectedPackage(pkg);
                    setShowModal(true);
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition"
                >
                  Enroll Now
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-600">No packages available</p>
        </div>
      )}

      {/* Purchase Modal */}
      {showModal && selectedPackage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-8">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">Confirm Enrollment</h2>

            <div className="bg-gray-50 p-4 rounded-lg mb-6">
              <p className="text-sm text-gray-600 mb-2">
                <strong>Package:</strong> {selectedPackage.name}
              </p>
              <p className="text-sm text-gray-600 mb-2">
                <strong>Trainer:</strong> {selectedPackage.first_name} {selectedPackage.last_name}
              </p>
              <p className="text-sm text-gray-600 mb-2">
                <strong>Sessions:</strong> {selectedPackage.session_count} sessions
              </p>
              <p className="text-sm text-gray-600 mb-2">
                <strong>Duration:</strong> {selectedPackage.duration_days} days
              </p>
              <p className="text-2xl font-bold text-blue-600 mt-4">
                £{selectedPackage.price.toFixed(2)}
              </p>
            </div>

            <div className="mb-6">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRenew}
                  onChange={(e) => setAutoRenew(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-sm text-gray-700">
                  Auto-renew this package when it expires
                </span>
              </label>
            </div>

            <p className="text-xs text-gray-600 mb-6">
              After enrollment, you'll need to confirm payment before sessions become available.
            </p>

            <div className="flex gap-4">
              <button
                onClick={handlePurchase}
                disabled={purchasing}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg disabled:opacity-50 transition"
              >
                {purchasing ? 'Enrolling...' : 'Enroll'}
              </button>
              <button
                onClick={() => {
                  setShowModal(false);
                  setSelectedPackage(null);
                  setAutoRenew(false);
                }}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold py-2 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PackageSelection;
