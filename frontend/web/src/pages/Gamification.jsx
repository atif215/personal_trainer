import React, { useState, useEffect } from 'react';
import API from '../services/api';

const Gamification = () => {
  const [achievements, setAchievements] = useState([]);
  const [streaks, setStreaks] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGamificationData();
  }, []);

  const fetchGamificationData = async () => {
    try {
      const [achievementsRes, streaksRes, leaderboardRes] = await Promise.all([
        API.get('/api/gamification/achievements'),
        API.get('/api/gamification/streaks'),
        API.get('/api/gamification/leaderboard'),
      ]);
      setAchievements(achievementsRes.data);
      setStreaks(streaksRes.data);
      setLeaderboard(leaderboardRes.data);
    } catch (error) {
      console.error('Failed to fetch gamification data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center p-8">Loading...</div>;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-4xl font-bold mb-8">🏆 Achievements & Gamification</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Total Badges</h3>
          <p className="text-3xl font-bold text-yellow-600">{achievements.length}</p>
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Current Streaks</h3>
          <p className="text-3xl font-bold text-orange-600">{streaks.length}</p>
        </div>
        <div className="card">
          <h3 className="text-lg font-semibold mb-2">Total Points</h3>
          <p className="text-3xl font-bold text-purple-600">
            {achievements.reduce((sum, a) => sum + (a.points || 0), 0)}
          </p>
        </div>
      </div>

      <h2 className="text-2xl font-bold mb-4">🎖️ Your Achievements</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {achievements.length === 0 ? (
          <p className="text-gray-600">No achievements yet. Keep working!</p>
        ) : (
          achievements.map((achievement) => (
            <div key={achievement.id} className="card text-center">
              <h3 className="text-lg font-semibold mb-2">{achievement.badge_name}</h3>
              <p className="text-gray-600 mb-2">{achievement.description}</p>
              <p className="text-xl font-bold text-yellow-600">+{achievement.points} pts</p>
            </div>
          ))
        )}
      </div>

      <h2 className="text-2xl font-bold mb-4">🔥 Streaks</h2>
      <div className="space-y-4 mb-8">
        {streaks.length === 0 ? (
          <p className="text-gray-600">Start a streak by completing sessions!</p>
        ) : (
          streaks.map((streak) => (
            <div key={streak.id} className="card">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-lg capitalize">{streak.streak_type}</h3>
                  <p className="text-gray-600">Current: {streak.current_count} | Best: {streak.best_count}</p>
                </div>
                <span className="text-2xl">🔥</span>
              </div>
            </div>
          ))
        )}
      </div>

      <h2 className="text-2xl font-bold mb-4">🏅 Leaderboard</h2>
      <div className="space-y-2">
        {leaderboard.map((user, index) => (
          <div key={user.id} className="card flex justify-between items-center">
            <div>
              <span className="text-2xl font-bold mr-4">#{index + 1}</span>
              <span className="font-semibold">{user.first_name} {user.last_name}</span>
            </div>
            <div className="text-right">
              <p className="font-bold text-lg">{user.total_points || 0} pts</p>
              <p className="text-sm text-gray-600">{user.badge_count} badges</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Gamification;
