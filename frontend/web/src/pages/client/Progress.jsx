/**
 * Client Progress Page
 * Track fitness progress with charts and metrics
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export function ProgressPage() {
  const { user } = useAuth();
  const { data: progress, loading, execute: fetchProgress } = useApi(apiCall.client.getProgress);

  useEffect(() => {
    fetchProgress();
  }, []);

  if (loading) return <LoadingSpinner message="Loading progress..." />;

  return (
    <div style={{ padding: '30px' }}>
      <h1 style={{ marginBottom: '30px' }}>📈 Progress Tracking</h1>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ margin: '0 0 10px 0', color: '#999', fontSize: '12px', fontWeight: '600' }}>
            CURRENT WEIGHT
          </p>
          <h2 style={{ margin: 0, fontSize: '32px', color: '#667eea' }}>
            {progress?.current_weight || '--'} kg
          </h2>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#28a745' }}>
            ↓ {progress?.weight_lost || 0} kg lost
          </p>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ margin: '0 0 10px 0', color: '#999', fontSize: '12px', fontWeight: '600' }}>
            BODY FAT
          </p>
          <h2 style={{ margin: 0, fontSize: '32px', color: '#764ba2' }}>
            {progress?.body_fat || '--'}%
          </h2>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#28a745' }}>
            ↓ {progress?.body_fat_lost || 0}% lost
          </p>
        </div>

        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ margin: '0 0 10px 0', color: '#999', fontSize: '12px', fontWeight: '600' }}>
            MUSCLE MASS
          </p>
          <h2 style={{ margin: 0, fontSize: '32px', color: '#28a745' }}>
            {progress?.muscle_mass || '--'} kg
          </h2>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#28a745' }}>
            ↑ {progress?.muscle_gained || 0} kg gained
          </p>
        </div>
      </div>

      {/* Progress Chart */}
      <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' }}>
        <h2 style={{ margin: '0 0 20px 0' }}>Weight Progress</h2>
        <div style={{ height: '300px', background: '#f5f5f5', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: '14px' }}>📊 Chart placeholder</p>
            <p style={{ margin: '5px 0 0 0', fontSize: '12px' }}>
              (integrate Chart.js or similar)
            </p>
          </div>
        </div>
      </div>

      {/* Measurements */}
      <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <h2 style={{ margin: '0 0 20px 0' }}>📏 Body Measurements</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
          {[
            { label: 'Chest', value: progress?.chest || '--', unit: 'cm' },
            { label: 'Waist', value: progress?.waist || '--', unit: 'cm' },
            { label: 'Hips', value: progress?.hips || '--', unit: 'cm' },
            { label: 'Biceps', value: progress?.biceps || '--', unit: 'cm' },
            { label: 'Thigh', value: progress?.thigh || '--', unit: 'cm' },
            { label: 'Calves', value: progress?.calves || '--', unit: 'cm' },
          ].map((measurement, idx) => (
            <div
              key={idx}
              style={{
                padding: '15px',
                background: '#f9f9f9',
                borderRadius: '8px',
                textAlign: 'center',
                borderLeft: '4px solid #667eea',
              }}
            >
              <p style={{ margin: '0 0 8px 0', color: '#999', fontSize: '12px' }}>
                {measurement.label}
              </p>
              <p style={{ margin: 0, fontSize: '20px', fontWeight: '600', color: '#333' }}>
                {measurement.value} {measurement.unit}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
