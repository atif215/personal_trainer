/**
 * Client Dashboard Page
 * Main view for clients with overview, recent sessions, programs, etc.
 */

import React from 'react';
import { useAuth } from '../../hooks/useAuth';

export function ClientDashboard() {
  const { user } = useAuth();

  return (
    <div style={{ padding: '30px' }}>
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: '40px',
        borderRadius: '12px',
        marginBottom: '30px',
      }}>
        <h1 style={{ marginBottom: '10px' }}>👋 Welcome back, {user?.first_name || 'Guest'}!</h1>
        <p style={{ fontSize: '16px', opacity: 0.9 }}>
          You're on track! Keep pushing to reach your fitness goals.
        </p>
      </div>

      {/* Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '20px',
          marginBottom: '30px',
        }}
      >
        {/* Card 1: Sessions Completed */}
        <div
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>📅</div>
          <h3 style={{ margin: '0 0 5px 0', color: '#333' }}>Sessions</h3>
          <p style={{ margin: '0', fontSize: '28px', fontWeight: 'bold', color: '#667eea' }}>
            3
          </p>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#999' }}>
            Upcoming sessions
          </p>
        </div>

        {/* Card 2: Active Programs */}
        <div
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>💪</div>
          <h3 style={{ margin: '0 0 5px 0', color: '#333' }}>Programs</h3>
          <p style={{ margin: '0', fontSize: '28px', fontWeight: 'bold', color: '#764ba2' }}>
            2
          </p>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#999' }}>
            Total training hours
          </p>
        </div>

        {/* Card 3: Achievements */}
        <div
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>🏆</div>
          <h3 style={{ margin: '0 0 5px 0', color: '#333' }}>Achievements</h3>
          <p style={{ margin: '0', fontSize: '28px', fontWeight: 'bold', color: '#ffc107' }}>
            5
          </p>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#999' }}>
            Unlocked badges
          </p>
        </div>

        {/* Card 4: Progress */}
        <div
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>📊</div>
          <h3 style={{ margin: '0 0 5px 0', color: '#333' }}>Progress</h3>
          <p style={{ margin: '0', fontSize: '28px', fontWeight: 'bold', color: '#28a745' }}>
            75%
          </p>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#999' }}>
            Goal completion
          </p>
        </div>
      </div>

      {/* Recent Activity Section */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
        {/* Recent Sessions */}
        <div
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <h2 style={{ margin: '0 0 20px 0', fontSize: '18px' }}>📋 Recent Sessions</h2>
          <div>
            <div
              style={{
                padding: '12px 0',
                borderBottom: '1px solid #f0f0f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <p style={{ margin: '0 0 5px 0', fontWeight: '500' }}>
                  Strength Training
                </p>
                <p style={{ margin: '0', fontSize: '12px', color: '#999' }}>
                  Dec 20, 2024
                </p>
              </div>
              <span
                style={{
                  background: '#e8f5e9',
                  color: '#28a745',
                  padding: '5px 10px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontWeight: '600',
                }}
              >
                ✓ Completed
              </span>
            </div>
            <div
              style={{
                padding: '12px 0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <p style={{ margin: '0 0 5px 0', fontWeight: '500' }}>
                  Cardio Session
                </p>
                <p style={{ margin: '0', fontSize: '12px', color: '#999' }}>
                  Dec 19, 2024
                </p>
              </div>
              <span
                style={{
                  background: '#e8f5e9',
                  color: '#28a745',
                  padding: '5px 10px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontWeight: '600',
                }}
              >
                ✓ Completed
              </span>
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <h2 style={{ margin: '0 0 20px 0', fontSize: '18px' }}>📌 Next Steps</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              style={{
                padding: '12px',
                background: '#fff3cd',
                borderLeft: '4px solid #ffc107',
                borderRadius: '4px',
              }}
            >
              <p style={{ margin: '0', fontWeight: '500', fontSize: '14px' }}>
                📅 Schedule your next session
              </p>
            </div>
            <div
              style={{
                padding: '12px',
                background: '#e7f3ff',
                borderLeft: '4px solid #667eea',
                borderRadius: '4px',
              }}
            >
              <p style={{ margin: '0', fontWeight: '500', fontSize: '14px' }}>
                💪 Check your current program
              </p>
            </div>
            <div
              style={{
                padding: '12px',
                background: '#f0e7ff',
                borderLeft: '4px solid #764ba2',
                borderRadius: '4px',
              }}
            >
              <p style={{ margin: '0', fontWeight: '500', fontSize: '14px' }}>
                📊 View your progress analytics
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

