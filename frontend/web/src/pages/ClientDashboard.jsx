import React, { useState, useEffect } from 'react';
import API from '../services/api';

const ClientDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [profileRes, sessionsRes] = await Promise.all([
        API.get('/api/client/profile'),
        API.get('/api/client/sessions'),
      ]);
      setProfile(profileRes.data);
      setSessions(sessionsRes.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center p-8">Loading...</div>;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-4xl font-bold mb-8">Welcome, {profile?.first_name}! 💪</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Upcoming Sessions</h3>
          <p className="text-3xl font-bold text-blue-600">{sessions.length}</p>
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Your Experience</h3>
          <p className="text-3xl font-bold text-green-600">{profile?.experience_level || 'N/A'}</p>
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Current Goals</h3>
          <p className="text-lg text-gray-700">{profile?.fitness_goals?.substring(0, 50) || 'No goals set'}...</p>
        </div>
      </div>

      <h2 className="text-2xl font-bold mb-4">Upcoming Sessions</h2>
      <div className="space-y-4">
        {sessions.length === 0 ? (
          <p className="text-gray-600">No upcoming sessions. Book one now!</p>
        ) : (
          sessions.map((session) => (
            <div key={session.id} className="card">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-lg">{session.session_type} Session</h3>
                  <p className="text-gray-600">
                    {new Date(session.start_time).toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">{session.location}</p>
                </div>
                <span
                  className={`px-4 py-2 rounded font-semibold ${
                    session.attendance_status === 'attended'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {session.attendance_status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ClientDashboard;
