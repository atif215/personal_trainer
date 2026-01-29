/**
 * Client Sessions Page
 * Book, view, and manage training sessions
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import logger from '../../utils/logger';

export function SessionsPage() {
  const { user } = useAuth();
  const { data: sessions, loading, execute: fetchSessions } = useApi(apiCall.client.getSessions);
  const [showBooking, setShowBooking] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleBookSession = async (sessionId) => {
    const result = await apiCall.client.bookSession(sessionId);
    if (result.status === 200 || result.status === 201) {
      logger.success('Session booked successfully');
      fetchSessions();
      setShowBooking(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading sessions..." />;

  return (
    <div style={{ padding: '30px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1 style={{ margin: 0 }}>📅 Training Sessions</h1>
        <button
          onClick={() => setShowBooking(!showBooking)}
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
          {showBooking ? 'Cancel' : '+ Book New Session'}
        </button>
      </div>

      {/* Booking Form */}
      {showBooking && (
        <div
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            marginBottom: '30px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <h2 style={{ marginTop: 0 }}>Book a Session</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                Session Type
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
                <option>1:1 Personal Training</option>
                <option>Group Training</option>
                <option>Hybrid Session</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
                Preferred Date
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
                Trainer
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
                <option>Select trainer...</option>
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
            ✓ Book Session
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
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '20px' }}>
                <div>
                  <h3 style={{ margin: '0 0 10px 0', color: '#333' }}>
                    {session.type || 'Training Session'}
                  </h3>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                    📅 {session.date || 'Date TBD'}
                  </p>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                    ⏰ {session.time || 'Time TBD'}
                  </p>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                    👤 Trainer: {session.trainer_name || 'Not assigned'}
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
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => setSelectedSession(session)}
                    style={{
                      background: '#667eea',
                      color: 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      cursor: 'pointer',
                      fontWeight: '600',
                    }}
                  >
                    Details
                  </button>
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
            <p style={{ fontSize: '16px', marginBottom: '10px' }}>📅 No sessions booked yet</p>
            <button
              onClick={() => setShowBooking(true)}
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
              Book your first session
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
