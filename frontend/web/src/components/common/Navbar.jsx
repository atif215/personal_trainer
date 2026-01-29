/**
 * Navigation Bar Component
 * Professional navbar for authenticated users
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { NotificationCenter } from '../notifications/NotificationCenter';
import { ROUTES } from '../../utils/constants';
import logger from '../../utils/logger';

export function Navbar() {
  const { user, logout, isClient } = useAuth();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = async () => {
    const result = logout();
    if (result.success) {
      logger.success('Logged out successfully');
      navigate(ROUTES.LOGIN);
    }
  };

  return (
    <nav
      style={{
        background: 'white',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        padding: '15px 30px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      {/* Logo/Brand */}
      <div
        onClick={() => navigate(isClient ? ROUTES.CLIENT_DASHBOARD : ROUTES.TRAINER_DASHBOARD)}
        style={{
          fontSize: '24px',
          fontWeight: '700',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          cursor: 'pointer',
        }}
      >
        🏋️ FitTrainer
      </div>

      {/* Right Side - User Menu */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        {/* Notifications */}
        <NotificationCenter />

        {/* User Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            style={{
              background: '#f0f0f0',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 15px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              fontWeight: '500',
            }}
          >
            <span>👤</span>
            <span>{user?.first_name || 'User'}</span>
            <span style={{ fontSize: '12px' }}>▼</span>
          </button>

          {showDropdown && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                background: 'white',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                minWidth: '200px',
                marginTop: '10px',
                overflow: 'hidden',
                zIndex: 1000,
              }}
            >
              {/* Menu Items */}
              <div
                onClick={() => {
                  navigate(isClient ? ROUTES.CLIENT_PROFILE : ROUTES.TRAINER_SETTINGS);
                  setShowDropdown(false);
                }}
                style={{
                  padding: '12px 20px',
                  cursor: 'pointer',
                  borderBottom: '1px solid #f0f0f0',
                  fontSize: '14px',
                }}
                onMouseEnter={(e) => (e.target.style.background = '#f5f5f5')}
                onMouseLeave={(e) => (e.target.style.background = 'white')}
              >
                ⚙️ Settings
              </div>
              <div
                onClick={() => {
                  navigate(isClient ? ROUTES.CLIENT_PROFILE : ROUTES.TRAINER_SETTINGS);
                  setShowDropdown(false);
                }}
                style={{
                  padding: '12px 20px',
                  cursor: 'pointer',
                  borderBottom: '1px solid #f0f0f0',
                  fontSize: '14px',
                }}
                onMouseEnter={(e) => (e.target.style.background = '#f5f5f5')}
                onMouseLeave={(e) => (e.target.style.background = 'white')}
              >
                👤 Profile
              </div>
              <div
                onClick={handleLogout}
                style={{
                  padding: '12px 20px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  color: '#c33',
                  fontWeight: '500',
                }}
                onMouseEnter={(e) => (e.target.style.background = '#fee')}
                onMouseLeave={(e) => (e.target.style.background = 'white')}
              >
                🚪 Logout
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
