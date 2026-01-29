import React, { useState, useEffect } from 'react';
import axios from '../services/api';

const SessionBooking = () => {
  const [sessions, setSessions] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [sessionType, setSessionType] = useState('all');
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [filterStatus, setFilterStatus] = useState('scheduled');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);

  // Fetch sessions
  useEffect(() => {
    fetchSessions();
  }, [selectedDate, sessionType, filterStatus]);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      setError('');
      
      const params = {
        status: filterStatus,
      };
      
      if (sessionType !== 'all') {
        params.session_type = sessionType;
      }
      
      const startDate = new Date(selectedDate);
      startDate.setHours(0, 0, 0, 0);
      params.start_date = startDate.toISOString();
      
      const endDate = new Date(selectedDate);
      endDate.setHours(23, 59, 59, 999);
      params.end_date = endDate.toISOString();
      
      const response = await axios.get('/api/sessions', { params });
      setSessions(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleBookSession = async (sessionId) => {
    try {
      setError('');
      await axios.post(`/api/sessions/${sessionId}/book`, {});
      setSuccess('Successfully booked session');
      fetchSessions();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to book session');
    }
  };

  const handleCancelSession = async (sessionId) => {
    if (!window.confirm('Are you sure you want to cancel this session?')) return;
    
    try {
      setError('');
      const reason = prompt('Cancellation reason:');
      if (!reason) return;
      
      const response = await axios.post(`/api/sessions/${sessionId}/cancel`, {
        reason,
        client_id: sessionId
      });
      
      setSuccess(`Session cancelled. Refund: ${response.data.refundPercentage}%`);
      fetchSessions();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to cancel session');
    }
  };

  const handleRescheduleSession = async (session) => {
    try {
      setSelectedSession(session);
      const response = await axios.get(`/api/sessions/${session.id}/availability`, {
        params: { date: selectedDate }
      });
      setAvailableSlots(response.data);
      setShowRescheduleModal(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch available slots');
    }
  };

  const handleRescheduleConfirm = async (newStartTime) => {
    if (!selectedSession) return;
    
    try {
      setError('');
      const duration = (new Date(selectedSession.end_time) - new Date(selectedSession.start_time)) / (1000 * 60);
      const newEnd = new Date(newStartTime);
      newEnd.setMinutes(newEnd.getMinutes() + duration);
      
      await axios.post(`/api/sessions/${selectedSession.id}/reschedule`, {
        new_start_time: newStartTime,
        new_end_time: newEnd.toISOString(),
        reason: 'Client requested reschedule'
      });
      
      setSuccess('Session rescheduled successfully');
      setShowRescheduleModal(false);
      fetchSessions();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reschedule session');
    }
  };

  return (
    <div className="container mx-auto p-4">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Session Booking</h1>
        <p className="text-gray-600">Browse available sessions and manage your bookings</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
          <button onClick={() => setError('')} className="float-right text-red-700 font-bold">×</button>
        </div>
      )}
      
      {success && (
        <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
          {success}
          <button onClick={() => setSuccess('')} className="float-right text-green-700 font-bold">×</button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Session Type</label>
            <select
              value={sessionType}
              onChange={(e) => setSessionType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              <option value="1:1">1:1 Session</option>
              <option value="small_group">Small Group</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sessions List */}
      <div className="bg-white rounded-lg shadow">
        <h2 className="text-2xl font-bold p-6 border-b">Available Sessions</h2>
        
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading sessions...</div>
        ) : sessions.length === 0 ? (
          <div className="p-6 text-center text-gray-500">No sessions found for selected filters</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Time</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Type</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Location</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Trainer</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Participants</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sessions.map((session) => (
                  <tr key={session.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <div className="font-medium">{new Date(session.start_time).toLocaleTimeString()}</div>
                        <div className="text-gray-500">{new Date(session.start_time).toLocaleDateString()}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                        session.session_type === '1:1' ? 'bg-blue-100 text-blue-800' :
                        session.session_type === 'small_group' ? 'bg-green-100 text-green-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {session.session_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">{session.location}</td>
                    <td className="px-6 py-4 text-sm">
                      {session.trainer_first_name} {session.trainer_last_name}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={session.participant_count >= session.max_capacity ? 'text-red-600 font-semibold' : ''}>
                        {session.participant_count}{session.max_capacity ? `/${session.max_capacity}` : ''}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        {filterStatus === 'scheduled' && (
                          <>
                            <button
                              onClick={() => handleBookSession(session.id)}
                              disabled={session.participant_count >= session.max_capacity}
                              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                            >
                              Book
                            </button>
                            <button
                              onClick={() => handleRescheduleSession(session)}
                              className="px-3 py-1 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700"
                            >
                              Reschedule
                            </button>
                            <button
                              onClick={() => handleCancelSession(session.id)}
                              className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {filterStatus !== 'scheduled' && (
                          <span className="text-sm text-gray-500">{filterStatus}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      {showRescheduleModal && selectedSession && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-2xl font-bold mb-4">Reschedule Session</h3>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Current time:</p>
              <p className="font-semibold">{new Date(selectedSession.start_time).toLocaleString()}</p>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Time
              </label>
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    handleRescheduleConfirm(e.target.value);
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select a time slot...</option>
                {availableSlots.map((slot, idx) => (
                  <option key={idx} value={slot.start}>
                    {new Date(slot.start).toLocaleTimeString()}
                  </option>
                ))}
              </select>
            </div>
            
            <button
              onClick={() => setShowRescheduleModal(false)}
              className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionBooking;
