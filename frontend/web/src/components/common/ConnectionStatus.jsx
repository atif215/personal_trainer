/**
 * Connection Status Indicator
 * Shows if backend is reachable
 */

import React, { useState, useEffect } from 'react';
import logger from '../../utils/logger';

export function ConnectionStatus() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const response = await fetch('http://localhost:5000/health', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });

        if (response.ok) {
          setStatus('connected');
          logger.success('Backend connected');
        } else {
          setStatus('disconnected');
          logger.warn('Backend health check failed');
        }
      } catch (error) {
        setStatus('disconnected');
        logger.error('Cannot reach backend', error.message);
      }
    };

    checkConnection();
    const interval = setInterval(checkConnection, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, []);

  const statusConfig = {
    checking: { color: '#999', emoji: '⏳', text: 'Checking...' },
    connected: { color: '#28a745', emoji: '🟢', text: 'Connected' },
    disconnected: { color: '#c33', emoji: '🔴', text: 'Disconnected' },
  };

  const config = statusConfig[status];

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '14px',
        color: config.color,
        fontWeight: '500',
      }}
    >
      <span style={{ fontSize: '16px' }}>{config.emoji}</span>
      <span>Backend: {config.text}</span>
    </div>
  );
}
