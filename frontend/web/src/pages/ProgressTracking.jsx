import React, { useState, useEffect } from 'react';
import API from '../services/api';

const ProgressTracking = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logType, setLogType] = useState('body_metric');
  const [data, setData] = useState('');

  useEffect(() => {
    fetchProgressLogs();
  }, []);

  const fetchProgressLogs = async () => {
    try {
      const { data } = await API.get('/api/client/progress');
      setLogs(data);
    } catch (error) {
      console.error('Failed to fetch progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const addLog = async (e) => {
    e.preventDefault();
    try {
      await API.post('/api/client/progress', {
        log_type: logType,
        data: { value: data },
      });
      setData('');
      alert('Progress log added!');
      fetchProgressLogs();
    } catch (error) {
      alert('Failed to add progress log');
    }
  };

  if (loading) return <div className="text-center p-8">Loading...</div>;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-4xl font-bold mb-8">Track Your Progress</h1>

      <div className="card mb-8 max-w-md">
        <h2 className="text-2xl font-bold mb-4">Add New Log</h2>
        <form onSubmit={addLog}>
          <div className="mb-4">
            <label className="block text-gray-700 mb-2">Log Type</label>
            <select
              value={logType}
              onChange={(e) => setLogType(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
            >
              <option value="body_metric">Body Metric</option>
              <option value="performance">Performance</option>
              <option value="photo">Photo</option>
              <option value="habit">Habit</option>
            </select>
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 mb-2">Value</label>
            <input
              type="text"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
              placeholder="Enter your progress value"
              required
            />
          </div>
          <button type="submit" className="btn-primary w-full">
            Add Log
          </button>
        </form>
      </div>

      <h2 className="text-2xl font-bold mb-4">Recent Progress</h2>
      <div className="space-y-4">
        {logs.length === 0 ? (
          <p className="text-gray-600">No progress logs yet</p>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-lg capitalize">{log.log_type}</h3>
                  <p className="text-gray-600">{JSON.stringify(log.data)}</p>
                </div>
                <span className="text-sm text-gray-500">
                  {new Date(log.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ProgressTracking;
