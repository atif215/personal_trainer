/**
 * Not Found Page Component
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '20px',
      }}
    >
      <div style={{ textAlign: 'center', color: 'white' }}>
        <h1 style={{ fontSize: '120px', margin: '0', fontWeight: 'bold' }}>404</h1>
        <h2 style={{ fontSize: '32px', margin: '20px 0 10px 0' }}>Page Not Found</h2>
        <p style={{ fontSize: '16px', margin: '0 0 30px 0', opacity: 0.9 }}>
          Oops! The page you're looking for doesn't exist.
        </p>
        <button
          onClick={() => navigate('/')}
          style={{
            background: 'white',
            color: '#667eea',
            border: 'none',
            padding: '12px 30px',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.3s',
          }}
          onMouseEnter={(e) => (e.target.style.transform = 'translateY(-2px)')}
          onMouseLeave={(e) => (e.target.style.transform = 'translateY(0)')}
        >
          ← Go Home
        </button>
      </div>
    </div>
  );
}
