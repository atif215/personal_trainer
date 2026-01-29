/**
 * Trainer Dashboard Page
 * Overview of clients, sessions, earnings, and performance
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function TrainerDashboard() {
  const { user } = useAuth();
  const { data: dashboard, loading, execute: fetchDashboard } = useApi(apiCall.trainer.getDashboard);

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner message="Loading dashboard..." />;

  return (
    <div style={{ padding: '30px' }}>
      {/* Welcome Section */}
      <div
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '40px',
          borderRadius: '12px',
          marginBottom: '30px',
        }}
      >
        <h1 style={{ marginBottom: '10px' }}>👋 Welcome back, {user?.first_name || 'Coach'}!</h1>
        <p style={{ fontSize: '16px', opacity: 0.9 }}>
          You have {dashboard?.pending_sessions || 0} upcoming sessions and{' '}
          {dashboard?.pending_programs || 0} programs to review.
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
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>👥</div>
          <h3 style={{ margin: '0 0 5px 0', color: '#333' }}>Clients</h3>
          <p style={{ margin: '0', fontSize: '28px', fontWeight: 'bold', color: '#667eea' }}>
            {dashboard?.total_clients || 0}
          </p>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#999' }}>
            {dashboard?.active_clients || 0} active this week
          </p>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>📅</div>
          <h3 style={{ margin: '0 0 5px 0', color: '#333' }}>Sessions</h3>
          <p style={{ margin: '0', fontSize: '28px', fontWeight: 'bold', color: '#764ba2' }}>
            {dashboard?.total_sessions || 0}
          </p>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#999' }}>
            {dashboard?.pending_sessions || 0} pending approval
          </p>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>💰</div>
          <h3 style={{ margin: '0 0 5px 0', color: '#333' }}>Earnings</h3>
          <p style={{ margin: '0', fontSize: '28px', fontWeight: 'bold', color: '#28a745' }}>
            £{dashboard?.monthly_earnings || '0.00'}
          </p>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#999' }}>
            This month
          </p>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>⭐</div>
          <h3 style={{ margin: '0 0 5px 0', color: '#333' }}>Rating</h3>
          <p style={{ margin: '0', fontSize: '28px', fontWeight: 'bold', color: '#ffc107' }}>
            {dashboard?.rating || '0'} / 5.0
          </p>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#999' }}>
            ({dashboard?.reviews || 0} reviews)
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
        {/* Upcoming Sessions */}
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h2 style={{ margin: '0 0 20px 0', fontSize: '18px' }}>📋 Upcoming Sessions</h2>
          {dashboard?.upcoming_sessions && dashboard.upcoming_sessions.length > 0 ? (
            <div>
              {dashboard.upcoming_sessions.slice(0, 3).map((session, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '12px 0',
                    borderBottom: idx < 2 ? '1px solid #f0f0f0' : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <p style={{ margin: '0 0 5px 0', fontWeight: '500' }}>
                      {session.client_name || 'Client'}
                    </p>
                    <p style={{ margin: '0', fontSize: '12px', color: '#999' }}>
                      {session.time || 'Time TBD'}
                    </p>
                  </div>
                  <span
                    style={{
                      background: '#e7f3ff',
                      color: '#667eea',
                      padding: '5px 10px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: '600',
                    }}
                  >
                    1:1
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: '#999' }}>No upcoming sessions.</p>
          )}
        </div>

        {/* Pending Approvals */}
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h2 style={{ margin: '0 0 20px 0', fontSize: '18px' }}>⏳ Pending Approvals</h2>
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
                {dashboard?.pending_programs || 0} programs awaiting review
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
                {dashboard?.pending_sessions || 0} sessions to confirm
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
                {dashboard?.pending_feedback || 0} client feedback messages
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
