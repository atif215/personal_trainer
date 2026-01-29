import React, { useState, useEffect } from 'react';
import axios from 'axios';

const GamificationDashboard = () => {
  const [stats, setStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // overview, leaderboard, badges
  const [period, setPeriod] = useState('lifetime'); // lifetime, monthly

  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    fetchGamificationData();
    const interval = setInterval(fetchGamificationData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchGamificationData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      // Fetch stats
      const statsResponse = await axios.get(
        `${API_BASE_URL}/gamification/stats/me`,
        { headers }
      );
      setStats(statsResponse.data);

      // Fetch leaderboard
      const leaderboardResponse = await axios.get(
        `${API_BASE_URL}/gamification/leaderboard?period=${period}&limit=10`,
        { headers }
      );
      setLeaderboard(leaderboardResponse.data.leaderboard || []);

      // Fetch badges
      const badgesResponse = await axios.get(
        `${API_BASE_URL}/gamification/badges/me`,
        { headers }
      );
      setBadges(badgesResponse.data.badges || []);
    } catch (error) {
      console.error('Error fetching gamification data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getLevelColor = (level) => {
    if (level >= 80) return 'from-red-500 to-pink-500';
    if (level >= 60) return 'from-purple-500 to-pink-500';
    if (level >= 40) return 'from-blue-500 to-purple-500';
    if (level >= 20) return 'from-green-500 to-blue-500';
    return 'from-yellow-500 to-green-500';
  };

  const getLevelTitle = (level) => {
    if (level >= 80) return 'Legend';
    if (level >= 60) return 'Master';
    if (level >= 40) return 'Expert';
    if (level >= 20) return 'Intermediate';
    return 'Beginner';
  };

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="text-4xl mb-2 animate-bounce">⟳</div>
          <p className="text-gray-600">Loading your gamification stats...</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <p className="text-red-800">Failed to load gamification data</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Level Card */}
        <div className={`bg-gradient-to-br ${getLevelColor(stats.level)} text-white rounded-lg p-6 shadow-lg`}>
          <div className="text-center">
            <div className="text-5xl font-bold mb-2">{stats.level}</div>
            <p className="text-lg opacity-90 font-semibold">{getLevelTitle(stats.level)}</p>
            <div className="mt-4 bg-white bg-opacity-20 rounded-full h-2">
              <div
                className="bg-white rounded-full h-2 transition-all duration-500"
                style={{ width: `${(stats.level % 20) * 5}%` }}
              ></div>
            </div>
            <p className="text-xs mt-2 opacity-75">
              {stats.level % 20}/20 to next level
            </p>
          </div>
        </div>

        {/* Points Card */}
        <div className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white rounded-lg p-6 shadow-lg">
          <div className="text-sm opacity-90 mb-2">Total Points</div>
          <div className="text-4xl font-bold mb-2">{stats.total_points || 0}</div>
          <p className="text-xs opacity-75">
            💫 {stats.lifetime_points || 0} lifetime
          </p>
        </div>

        {/* Rank Card */}
        <div className="bg-gradient-to-br from-amber-500 to-orange-500 text-white rounded-lg p-6 shadow-lg">
          <div className="text-sm opacity-90 mb-2">Rank</div>
          <div className="text-4xl font-bold mb-2">#{stats.rank || 'N/A'}</div>
          <p className="text-xs opacity-75">
            🏆 Global leaderboard
          </p>
        </div>

        {/* Streaks Card */}
        <div className="bg-gradient-to-br from-red-500 to-pink-500 text-white rounded-lg p-6 shadow-lg">
          <div className="text-sm opacity-90 mb-2">Best Streak</div>
          <div className="text-4xl font-bold mb-2">{stats.streaks?.best || 0}</div>
          <p className="text-xs opacity-75">
            🔥 days in a row
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-4">
          {['overview', 'leaderboard', 'badges'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 font-medium capitalize border-b-2 transition ${
                activeTab === tab
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-800'
              }`}
            >
              {tab}
              {tab === 'badges' && ` (${badges.length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Active Habits */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span>📋</span> Active Habits
            </h3>
            {stats.active_habits && stats.active_habits.length > 0 ? (
              <div className="space-y-3">
                {stats.active_habits.map((habit) => (
                  <div key={habit.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-semibold text-gray-800">{habit.name}</p>
                      <p className="text-sm text-gray-600">
                        Streak: {habit.current_streak} 🔥 | Best: {habit.best_streak}
                      </p>
                    </div>
                    <div className="text-2xl">✅</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 text-center py-8">No active habits yet. Start building one!</p>
            )}
          </div>

          {/* Achievements */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span>🎖️</span> Recent Achievements
            </h3>
            {stats.achievements && stats.achievements.length > 0 ? (
              <div className="space-y-3">
                {stats.achievements.slice(0, 5).map((achievement) => (
                  <div
                    key={achievement.id}
                    className="flex items-center justify-between p-3 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg border border-yellow-200"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">{achievement.name}</p>
                      <p className="text-sm text-gray-600">+{achievement.points} points</p>
                    </div>
                    <div className="text-3xl">🏅</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 text-center py-8">Keep going! Earn achievements to see them here.</p>
            )}
          </div>

          {/* Milestone Progress */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span>🎯</span> Milestone Progress
            </h3>
            {stats.milestones && stats.milestones.length > 0 ? (
              <div className="space-y-4">
                {stats.milestones.slice(0, 3).map((milestone) => {
                  const progress = Math.min(
                    100,
                    Math.round((milestone.current_value / milestone.target_value) * 100)
                  );
                  return (
                    <div key={milestone.id}>
                      <div className="flex justify-between items-center mb-2">
                        <p className="font-semibold text-gray-800">{milestone.name}</p>
                        <span className="text-sm text-gray-600">
                          {milestone.current_value}/{milestone.target_value}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div
                          className="bg-gradient-to-r from-blue-600 to-indigo-600 h-2.5 rounded-full transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {progress}% complete · +{milestone.reward_points} points
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-600 text-center py-8">No active milestones. Create one to get started!</p>
            )}
          </div>
        </div>
      )}

      {/* Leaderboard Tab */}
      {activeTab === 'leaderboard' && (
        <div>
          <div className="mb-4 flex gap-2">
            {['lifetime', 'monthly'].map((p) => (
              <button
                key={p}
                onClick={() => {
                  setPeriod(p);
                  fetchGamificationData();
                }}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  period === p
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {p === 'lifetime' ? '🏆 All Time' : '📅 This Month'}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Rank</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Client</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Points</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Level</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {leaderboard.length > 0 ? (
                  leaderboard.map((entry, index) => (
                    <tr
                      key={entry.client_id}
                      className={`hover:bg-gray-50 transition ${
                        index === 0 ? 'bg-yellow-50' : index === 1 ? 'bg-gray-50' : index === 2 ? 'bg-orange-50' : ''
                      }`}
                    >
                      <td className="px-6 py-4 font-bold">
                        <span className="text-lg">
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}`}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-800">{entry.client_name || `Client #${entry.client_id}`}</td>
                      <td className="px-6 py-4 text-right font-semibold text-blue-600">
                        {entry.total_points || 0}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                          Lvl {entry.level || 1}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-gray-600">
                      No leaderboard data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Badges Tab */}
      {activeTab === 'badges' && (
        <div>
          {badges.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className="bg-white rounded-lg shadow-md p-4 text-center hover:shadow-lg transition transform hover:scale-105"
                >
                  <div className="text-5xl mb-2">{badge.icon || '🎖️'}</div>
                  <h4 className="font-bold text-gray-800 text-sm">{badge.name}</h4>
                  <p className="text-xs text-gray-600 mt-1">{badge.description}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    Earned {new Date(badge.earned_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-gray-50 rounded-lg p-12 text-center">
              <p className="text-4xl mb-4">🎖️</p>
              <p className="text-gray-600 font-medium">No badges earned yet</p>
              <p className="text-sm text-gray-500 mt-2">
                Complete milestones and achievements to earn badges!
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GamificationDashboard;
