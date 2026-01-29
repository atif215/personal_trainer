/**
 * Trainer Sessions Management Page
 * Schedule, manage, and track training sessions
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import logger from '../../utils/logger';

export function TrainerSessionsPage() {
  const { user } = useAuth();
  const { data: sessions, loading, execute: fetchSessions } = useApi(apiCall.trainer.getSessions);
  const [showCreateSession, setShowCreateSession] = useState(false);

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleCreateSession = async (sessionData) => {
    const result = await apiCall.trainer.createSession(sessionData);
    if (result.status === 201) {
      logger.success('Session created successfully');
      fetchSessions();
      setShowCreateSession(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading sessions..." />;

  return (
    <div style={{ padding: '30px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1 style={{ margin: 0 }}>📅 Sessions</h1>
        <button
          onClick={() => setShowCreateSession(!showCreateSession)}
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          {showCreateSession ? 'Cancel' : '+ Create Session'}
        </button>
      </div>

      {/* Create Session Form */}
      {showCreateSession && (
        <div
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            marginBottom: '30px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <h2 style={{ marginTop: 0 }}>Schedule New Session</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                Client
              </label>
              <select
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              >
                <option>Select client...</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                Date
              </label>
              <input
                type="date"
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                Time
              </label>
              <input
                type="time"
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                Duration
              </label>
              <select
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
              >
                <option>30 minutes</option>
                <option>45 minutes</option>
                <option>60 minutes</option>
                <option>90 minutes</option>
              </select>
            </div>
          </div>
          <button
            style={{
              background: '#28a745',
              color: 'white',
              border: 'none',
              padding: '12px 30px',
              borderRadius: '8px',
              marginTop: '15px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            ✓ Create Session
          </button>
        </div>
      )}

      {/* Sessions List */}
      <div style={{ display: 'grid', gap: '15px' }}>
        {sessions && sessions.length > 0 ? (
          sessions.map((session) => (
            <div
              key={session.id}
              style={{
                background: 'white',
                padding: '20px',
                borderRadius: '12px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                borderLeft: '4px solid #667eea',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '20px' }}>
                <div>
                  <h3 style={{ margin: '0 0 10px 0', color: '#333' }}>
                    {session.client_name || 'Client'}
                  </h3>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                    📅 {session.date || 'Date TBD'}
                  </p>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                    ⏰ {session.time || 'Time TBD'} • {session.duration || '60'} min
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <span
                    style={{
                      background: session.status === 'confirmed' ? '#e8f5e9' : '#fff3cd',
                      color: session.status === 'confirmed' ? '#28a745' : '#ff9800',
                      padding: '6px 12px',
                      borderRadius: '4px',
                      textAlign: 'center',
                      fontWeight: '600',
                      fontSize: '12px',
                    }}
                  >
                    {session.status === 'confirmed' ? '✓ Confirmed' : '⏳ Pending'}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <span
                    style={{
                      background: session.completed ? '#e8f5e9' : '#f0f0f0',
                      color: session.completed ? '#28a745' : '#999',
                      padding: '6px 12px',
                      borderRadius: '4px',
                      textAlign: 'center',
                      fontWeight: '600',
                      fontSize: '12px',
                    }}
                  >
                    {session.completed ? '✓ Completed' : 'Pending'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  {!session.completed && (
                    <button
                      style={{
                        background: '#28a745',
                        color: 'white',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        cursor: 'pointer',
                        fontWeight: '600',
                      }}
                    >
                      ✓ Complete
                    </button>
                  )}
                  <button
                    style={{
                      background: '#ff6b6b',
                      color: 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      cursor: 'pointer',
                      fontWeight: '600',
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div
            style={{
              background: 'white',
              padding: '40px',
              borderRadius: '12px',
              textAlign: 'center',
              color: '#999',
            }}
          >
            <p style={{ fontSize: '16px', marginBottom: '10px' }}>📅 No sessions scheduled</p>
            <button
              onClick={() => setShowCreateSession(true)}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '600',
              }}
            >
              Create your first session
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
