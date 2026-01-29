import React, { useState, useEffect } from 'react';
import API from '../services/api';

const TrainerDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [dashboardRes, clientsRes] = await Promise.all([
        API.get('/api/trainer/dashboard'),
        API.get('/api/trainer/clients'),
      ]);
      setDashboard(dashboardRes.data);
      setClients(clientsRes.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center p-8">Loading...</div>;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-4xl font-bold mb-8">Trainer Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Total Clients</h3>
          <p className="text-3xl font-bold text-blue-600">{dashboard?.clientCount || 0}</p>
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Upcoming Sessions</h3>
          <p className="text-3xl font-bold text-green-600">{dashboard?.upcomingSessions.length || 0}</p>
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Total Revenue</h3>
          <p className="text-3xl font-bold text-purple-600">${dashboard?.revenue || 0}</p>
        </div>
      </div>

      <h2 className="text-2xl font-bold mb-4">Upcoming Sessions</h2>
      <div className="space-y-4 mb-8">
        {dashboard?.upcomingSessions.length === 0 ? (
          <p className="text-gray-600">No upcoming sessions</p>
        ) : (
          dashboard?.upcomingSessions.map((session) => (
            <div key={session.id} className="card">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-lg">{session.session_type} Session</h3>
                  <p className="text-gray-600">
                    {new Date(session.start_time).toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-500">Participants: {session.participant_count}</p>
                </div>
                <span className="px-4 py-2 rounded bg-blue-100 text-blue-700 font-semibold">
                  {session.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <h2 className="text-2xl font-bold mb-4">Your Clients</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {clients.map((client) => (
          <div key={client.id} className="card">
            <h3 className="font-semibold text-lg">{client.first_name} {client.last_name}</h3>
            <p className="text-gray-600">{client.email}</p>
            <p className="text-sm text-gray-500">{client.phone}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrainerDashboard;
