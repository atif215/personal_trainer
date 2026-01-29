import React, { useState, useEffect } from 'react';
import axios from 'axios';

const HabitTracking = () => {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, active, inactive
  const [newHabit, setNewHabit] = useState({
    name: '',
    description: '',
    frequency: 'daily',
    target_days_per_week: 7,
  });
  const [showForm, setShowForm] = useState(false);
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [habitStats, setHabitStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    fetchHabits();
  }, [filter]);

  const fetchHabits = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const response = await axios.get(`${API_BASE_URL}/habits`, {
        params: {
          status: filter !== 'all' ? filter : undefined,
          limit: 50,
          offset: 0,
        },
        headers,
      });

      setHabits(response.data.habits || []);
    } catch (error) {
      console.error('Error fetching habits:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHabitStats = async (habitId) => {
    try {
      setStatsLoading(true);
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const response = await axios.get(`${API_BASE_URL}/habits/${habitId}/stats`, {
        headers,
      });

      setHabitStats(response.data);
    } catch (error) {
      console.error('Error fetching habit stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleCreateHabit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const response = await axios.post(`${API_BASE_URL}/habits`, newHabit, {
        headers,
      });

      setHabits([response.data.habit, ...habits]);
      setNewHabit({
        name: '',
        description: '',
        frequency: 'daily',
        target_days_per_week: 7,
      });
      setShowForm(false);
    } catch (error) {
      console.error('Error creating habit:', error);
      alert('Failed to create habit. ' + (error.response?.data?.message || ''));
    }
  };

  const handleLogCompletion = async (habitId) => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const response = await axios.post(
        `${API_BASE_URL}/habits/${habitId}/log`,
        { notes: '' },
        { headers }
      );

      // Update habits list
      setHabits(
        habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                last_completion: response.data.completion.completed_at,
                current_streak: response.data.streak?.current_count || 0,
                best_streak: response.data.streak?.best_count || 0,
              }
            : h
        )
      );

      // Update selected habit stats if viewing
      if (selectedHabit?.id === habitId) {
        fetchHabitStats(habitId);
      }
    } catch (error) {
      console.error('Error logging completion:', error);
      alert('Failed to log completion. ' + (error.response?.data?.message || ''));
    }
  };

  const handleToggleActive = async (habitId, currentStatus) => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      await axios.put(
        `${API_BASE_URL}/habits/${habitId}`,
        { is_active: !currentStatus },
        { headers }
      );

      setHabits(
        habits.map((h) =>
          h.id === habitId ? { ...h, is_active: !currentStatus } : h
        )
      );
    } catch (error) {
      console.error('Error updating habit:', error);
    }
  };

  const handleDeleteHabit = async (habitId) => {
    if (!window.confirm('Are you sure you want to delete this habit?')) return;

    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      await axios.delete(`${API_BASE_URL}/habits/${habitId}`, { headers });

      setHabits(habits.filter((h) => h.id !== habitId));
      setSelectedHabit(null);
    } catch (error) {
      console.error('Error deleting habit:', error);
    }
  };

  const getFrequencyBadge = (frequency) => {
    const badges = {
      daily: { icon: '📅', color: 'bg-blue-100 text-blue-800' },
      weekly: { icon: '📆', color: 'bg-green-100 text-green-800' },
      custom: { icon: '⚙️', color: 'bg-purple-100 text-purple-800' },
    };
    return badges[frequency] || badges.daily;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">My Habits</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
        >
          {showForm ? '✕ Close' : '+ New Habit'}
        </button>
      </div>

      {/* New Habit Form */}
      {showForm && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-bold mb-4">Create New Habit</h3>
          <form onSubmit={handleCreateHabit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Habit Name *
              </label>
              <input
                type="text"
                value={newHabit.name}
                onChange={(e) =>
                  setNewHabit({ ...newHabit, name: e.target.value })
                }
                placeholder="e.g., Morning Run, Drink Water"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                required
                minLength="3"
                maxLength="255"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={newHabit.description}
                onChange={(e) =>
                  setNewHabit({ ...newHabit, description: e.target.value })
                }
                placeholder="Optional: Add details about this habit"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                rows="3"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Frequency *
                </label>
                <select
                  value={newHabit.frequency}
                  onChange={(e) =>
                    setNewHabit({ ...newHabit, frequency: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Target Days/Week *
                </label>
                <input
                  type="number"
                  value={newHabit.target_days_per_week}
                  onChange={(e) =>
                    setNewHabit({
                      ...newHabit,
                      target_days_per_week: parseInt(e.target.value),
                    })
                  }
                  min="1"
                  max="7"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  required
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
              >
                Create Habit
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b">
        {['all', 'active', 'inactive'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-3 font-medium capitalize border-b-2 transition ${
              filter === f
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-800'
            }`}
          >
            {f === 'all' && `All (${habits.length})`}
            {f === 'active' && `Active (${habits.filter((h) => h.is_active).length})`}
            {f === 'inactive' && `Inactive (${habits.filter((h) => !h.is_active).length})`}
          </button>
        ))}
      </div>

      {/* Habits Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-4xl mb-2 animate-spin">⟳</div>
            <p className="text-gray-600">Loading habits...</p>
          </div>
        </div>
      ) : habits.length === 0 ? (
        <div className="bg-gray-50 rounded-lg p-12 text-center">
          <p className="text-4xl mb-4">📋</p>
          <p className="text-gray-600 font-medium">No habits yet</p>
          <p className="text-sm text-gray-500 mt-2">
            Create your first habit to start building consistency!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Habits List */}
          <div className="lg:col-span-1 space-y-3">
            {habits.map((habit) => (
              <div
                key={habit.id}
                onClick={() => {
                  setSelectedHabit(habit);
                  fetchHabitStats(habit.id);
                }}
                className={`bg-white rounded-lg shadow-md p-4 cursor-pointer transition transform hover:scale-105 ${
                  selectedHabit?.id === habit.id ? 'ring-2 ring-blue-600' : ''
                } ${!habit.is_active ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-bold text-gray-800 flex-1">{habit.name}</h3>
                  <span
                    className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      getFrequencyBadge(habit.frequency).color
                    }`}
                  >
                    {getFrequencyBadge(habit.frequency).icon} {habit.frequency}
                  </span>
                </div>

                <div className="flex items-center gap-4 mb-3">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-500">
                      🔥 {habit.current_streak || 0}
                    </div>
                    <p className="text-xs text-gray-600">Current</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-500">
                      ⭐ {habit.best_streak || 0}
                    </div>
                    <p className="text-xs text-gray-600">Best</p>
                  </div>
                </div>

                <p className="text-xs text-gray-600 mb-3">
                  Last: {formatDate(habit.last_completion)}
                </p>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLogCompletion(habit.id);
                  }}
                  disabled={!habit.is_active}
                  className={`w-full py-2 px-3 rounded-lg font-semibold transition ${
                    habit.is_active
                      ? 'bg-green-600 hover:bg-green-700 text-white'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  ✓ Log Today
                </button>
              </div>
            ))}
          </div>

          {/* Habit Details */}
          {selectedHabit && (
            <div className="lg:col-span-2">
              {statsLoading ? (
                <div className="flex items-center justify-center h-96">
                  <div className="text-center">
                    <div className="text-4xl mb-2 animate-spin">⟳</div>
                    <p className="text-gray-600">Loading stats...</p>
                  </div>
                </div>
              ) : habitStats ? (
                <div className="space-y-6">
                  {/* Header */}
                  <div className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-2">
                          {selectedHabit.name}
                        </h3>
                        {selectedHabit.description && (
                          <p className="text-gray-600">{selectedHabit.description}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            handleToggleActive(
                              selectedHabit.id,
                              selectedHabit.is_active
                            )
                          }
                          className={`px-3 py-2 rounded-lg font-semibold transition ${
                            selectedHabit.is_active
                              ? 'bg-green-100 text-green-800 hover:bg-green-200'
                              : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          }`}
                        >
                          {selectedHabit.is_active ? '✓ Active' : '○ Inactive'}
                        </button>
                        <button
                          onClick={() => handleDeleteHabit(selectedHabit.id)}
                          className="px-3 py-2 bg-red-100 text-red-800 rounded-lg font-semibold hover:bg-red-200 transition"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-4 gap-3">
                      <div className="bg-blue-50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-blue-600">
                          {habitStats.total || 0}
                        </p>
                        <p className="text-xs text-gray-600">Total</p>
                      </div>
                      <div className="bg-purple-50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-purple-600">
                          {habitStats.seven_day || 0}
                        </p>
                        <p className="text-xs text-gray-600">7 Days</p>
                      </div>
                      <div className="bg-orange-50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-orange-600">
                          {habitStats.thirty_day || 0}
                        </p>
                        <p className="text-xs text-gray-600">30 Days</p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-green-600">
                          {habitStats.average_per_day?.toFixed(1) || '0.0'}
                        </p>
                        <p className="text-xs text-gray-600">Avg/Day</p>
                      </div>
                    </div>
                  </div>

                  {/* Year View */}
                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h4 className="text-lg font-bold mb-4">365-Day Activity</h4>
                    <div className="text-sm text-gray-600">
                      <p className="mb-3">Total 365-Day: {habitStats.year_total || 0} completions</p>
                      <div className="grid grid-cols-13 gap-1">
                        {Array(52)
                          .fill(0)
                          .map((_, i) => (
                            <div
                              key={i}
                              className="flex flex-col gap-1"
                              title={`Week ${i + 1}`}
                            >
                              {Array(7)
                                .fill(0)
                                .map((_, j) => (
                                  <div
                                    key={`${i}-${j}`}
                                    className="w-2 h-2 rounded-sm bg-gray-200"
                                  />
                                ))}
                            </div>
                          ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-3">
                        📊 Activity heatmap - track your consistency over the year
                      </p>
                    </div>
                  </div>

                  {/* Completion History */}
                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h4 className="text-lg font-bold mb-4">Recent Completions</h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {habitStats.recent_completions &&
                      habitStats.recent_completions.length > 0 ? (
                        habitStats.recent_completions.slice(0, 10).map((c, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between p-2 bg-gray-50 rounded"
                          >
                            <span className="text-gray-700">
                              {new Date(c.completed_at).toLocaleDateString(
                                'en-US',
                                {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                }
                              )}
                            </span>
                            <span className="text-green-600 font-bold">✓</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-gray-600 text-center py-4">
                          No completions yet
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default HabitTracking;
