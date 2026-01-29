/**
 * Client Gamification Page
 * Achievements, badges, leaderboards, and points
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function GamificationPage() {
  const { user } = useAuth();
  const { data: achievements, loading, execute: fetchAchievements } = useApi(
    apiCall.client.getAchievements
  );
  const [activeTab, setActiveTab] = useState('badges');

  useEffect(() => {
    fetchAchievements();
  }, []);

  if (loading) return <LoadingSpinner message="Loading achievements..." />;

  return (
    <div style={{ padding: '30px' }}>
      <h1 style={{ marginBottom: '30px' }}>🏆 Achievements & Gamification</h1>

      {/* Points Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '20px',
          borderRadius: '12px',
          marginBottom: '30px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '20px',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '12px', opacity: 0.9 }}>TOTAL POINTS</p>
          <h2 style={{ margin: 0, fontSize: '32px' }}>{achievements?.total_points || 0}</h2>
        </div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '12px', opacity: 0.9 }}>RANK</p>
          <h2 style={{ margin: 0, fontSize: '32px' }}>#{achievements?.rank || '--'}</h2>
        </div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '12px', opacity: 0.9 }}>LEVEL</p>
          <h2 style={{ margin: 0, fontSize: '32px' }}>⭐ {achievements?.level || 1}</h2>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', borderBottom: '1px solid #ddd' }}>
        {['badges', 'leaderboard', 'milestones'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 20px',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontWeight: activeTab === tab ? '600' : '500',
              color: activeTab === tab ? '#667eea' : '#999',
              borderBottom: activeTab === tab ? '2px solid #667eea' : 'none',
              marginBottom: '-1px',
              fontSize: '14px',
              textTransform: 'capitalize',
            }}
          >
            {tab === 'badges' && '🏅 Badges'}
            {tab === 'leaderboard' && '📊 Leaderboard'}
            {tab === 'milestones' && '🎯 Milestones'}
          </button>
        ))}
      </div>

      {/* Badges Tab */}
      {activeTab === 'badges' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: '15px',
          }}
        >
          {achievements && achievements.badges && achievements.badges.length > 0 ? (
            achievements.badges.map((badge) => (
              <div
                key={badge.id}
                style={{
                  background: 'white',
                  padding: '15px',
                  borderRadius: '12px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  textAlign: 'center',
                  opacity: badge.unlocked ? 1 : 0.5,
                }}
              >
                <div style={{ fontSize: '48px', marginBottom: '10px' }}>{badge.emoji || '🏅'}</div>
                <h3 style={{ margin: '0 0 5px 0', fontSize: '14px' }}>{badge.name}</h3>
                <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#999' }}>
                  {badge.unlocked ? `✓ Unlocked ${badge.date}` : 'Locked'}
                </p>
              </div>
            ))
          ) : (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: '#999' }}>
              <p>No badges yet. Keep training to unlock achievements!</p>
            </div>
          )}
        </div>
      )}

      {/* Leaderboard Tab */}
      {activeTab === 'leaderboard' && (
        <div style={{ background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
          <div style={{ padding: '20px', borderBottom: '1px solid #eee' }}>
            <h2 style={{ margin: 0 }}>Top Performers</h2>
          </div>
          <div>
            {achievements && achievements.leaderboard && achievements.leaderboard.length > 0 ? (
              achievements.leaderboard.map((entry, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '15px 20px',
                    borderBottom: idx < achievements.leaderboard.length - 1 ? '1px solid #eee' : 'none',
                    display: 'grid',
                    gridTemplateColumns: '50px 1fr 100px',
                    gap: '15px',
                    alignItems: 'center',
                    background: entry.rank <= 3 ? '#f9f9f9' : 'white',
                  }}
                >
                  <div style={{ textAlign: 'center', fontWeight: '600', fontSize: '16px' }}>
                    {entry.rank === 1 && '🥇'}
                    {entry.rank === 2 && '🥈'}
                    {entry.rank === 3 && '🥉'}
                    {entry.rank > 3 && `#${entry.rank}`}
                  </div>
                  <div>
                    <p style={{ margin: 0, fontWeight: '600' }}>
                      {entry.name} {entry.rank === 1 && '👑'}
                    </p>
                    <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: '#999' }}>
                      {entry.level || 'Level 1'}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right', fontWeight: '600' }}>
                    {entry.points || 0} pts
                  </div>
                </div>
              ))
            ) : (
              <div style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
                Leaderboard coming soon
              </div>
            )}
          </div>
        </div>
      )}

      {/* Milestones Tab */}
      {activeTab === 'milestones' && (
        <div style={{ display: 'grid', gap: '15px' }}>
          {achievements && achievements.milestones && achievements.milestones.length > 0 ? (
            achievements.milestones.map((milestone, idx) => (
              <div
                key={idx}
                style={{
                  background: 'white',
                  padding: '20px',
                  borderRadius: '12px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  borderLeft: `4px solid ${milestone.completed ? '#28a745' : '#ddd'}`,
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '15px', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ margin: '0 0 5px 0' }}>{milestone.title}</h3>
                    <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
                      {milestone.description}
                    </p>
                    <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#999' }}>
                      {milestone.progress || 0} / {milestone.target}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ margin: '0 0 5px 0', fontWeight: '600', fontSize: '16px', color: '#667eea' }}>
                      +{milestone.reward || 0} pts
                    </p>
                    {milestone.completed && (
                      <span
                        style={{
                          background: '#e8f5e9',
                          color: '#28a745',
                          padding: '4px 12px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '600',
                        }}
                      >
                        ✓ Completed
                      </span>
                    )}
                  </div>
                </div>
                {!milestone.completed && (
                  <div style={{ marginTop: '10px' }}>
                    <div
                      style={{
                        width: '100%',
                        height: '6px',
                        background: '#f0f0f0',
                        borderRadius: '3px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${(milestone.progress / milestone.target) * 100}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                          transition: 'width 0.3s',
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div style={{ background: 'white', padding: '40px', borderRadius: '12px', textAlign: 'center', color: '#999' }}>
              <p>No milestones yet</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
