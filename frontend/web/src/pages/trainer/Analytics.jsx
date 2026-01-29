/**
 * Trainer Analytics Page
 * Track performance metrics and earnings
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function AnalyticsPage() {
  const { user } = useAuth();
  const { data: analytics, loading, execute: fetchAnalytics } = useApi(apiCall.trainer.getAnalytics);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) return <LoadingSpinner message="Loading analytics..." />;

  return (
    <div style={{ padding: '30px' }}>
      <h1 style={{ marginBottom: '30px' }}>📊 Analytics & Performance</h1>

      {/* KPIs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '20px',
          marginBottom: '30px',
        }}
      >
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ margin: '0 0 10px 0', color: '#999', fontSize: '12px', fontWeight: '600' }}>
            MONTHLY EARNINGS
          </p>
          <h2 style={{ margin: 0, fontSize: '32px', color: '#28a745' }}>
            £{analytics?.monthly_earnings || '0.00'}
          </h2>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ margin: '0 0 10px 0', color: '#999', fontSize: '12px', fontWeight: '600' }}>
            TOTAL CLIENTS
          </p>
          <h2 style={{ margin: 0, fontSize: '32px', color: '#667eea' }}>
            {analytics?.total_clients || 0}
          </h2>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ margin: '0 0 10px 0', color: '#999', fontSize: '12px', fontWeight: '600' }}>
            SESSIONS COMPLETED
          </p>
          <h2 style={{ margin: 0, fontSize: '32px', color: '#764ba2' }}>
            {analytics?.sessions_completed || 0}
          </h2>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ margin: '0 0 10px 0', color: '#999', fontSize: '12px', fontWeight: '600' }}>
            AVERAGE RATING
          </p>
          <h2 style={{ margin: 0, fontSize: '32px', color: '#ffc107' }}>
            {analytics?.average_rating || '0'} ⭐
          </h2>
        </div>
      </div>

      {/* Charts Placeholder */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h2 style={{ margin: '0 0 20px 0' }}>Revenue Trend</h2>
          <div style={{ height: '250px', background: '#f5f5f5', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
            📊 Chart placeholder
          </div>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h2 style={{ margin: '0 0 20px 0' }}>Sessions Per Month</h2>
          <div style={{ height: '250px', background: '#f5f5f5', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
            📊 Chart placeholder
          </div>
        </div>
      </div>

      {/* Top Clients */}
      <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <h2 style={{ margin: '0 0 20px 0' }}>Top Clients</h2>
        {analytics?.top_clients && analytics.top_clients.length > 0 ? (
          <div>
            {analytics.top_clients.map((client, idx) => (
              <div
                key={idx}
                style={{
                  padding: '15px 0',
                  borderBottom: idx < analytics.top_clients.length - 1 ? '1px solid #eee' : 'none',
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr 1fr',
                  gap: '15px',
                  alignItems: 'center',
                }}
              >
                <p style={{ margin: 0, fontWeight: '600' }}>#{idx + 1} {client.name}</p>
                <p style={{ margin: 0, textAlign: 'center', fontSize: '14px' }}>
                  {client.sessions} sessions
                </p>
                <p style={{ margin: 0, textAlign: 'right', fontWeight: '600', color: '#667eea' }}>
                  £{client.revenue}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: '#999' }}>No client data yet</p>
        )}
      </div>
    </div>
  );
}
