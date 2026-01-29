/**
 * Sidebar Navigation Component
 * Professional sidebar for authenticated users
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';

export function Sidebar() {
  const { isClient } = useAuth();
  const location = useLocation();

  const clientMenuItems = [
    { label: 'Dashboard', path: ROUTES.CLIENT_DASHBOARD, icon: '📊' },
    { label: 'Sessions', path: ROUTES.CLIENT_SESSIONS, icon: '📅' },
    { label: 'Programs', path: ROUTES.CLIENT_PROGRAMS, icon: '💪' },
    { label: 'Progress', path: ROUTES.CLIENT_PROGRESS, icon: '📈' },
    { label: 'Gamification', path: ROUTES.CLIENT_GAMIFICATION, icon: '🏆' },
    { label: 'Payments', path: ROUTES.CLIENT_PAYMENTS, icon: '💳' },
  ];

  const trainerMenuItems = [
    { label: 'Dashboard', path: ROUTES.TRAINER_DASHBOARD, icon: '📊' },
    { label: 'Clients', path: ROUTES.TRAINER_CLIENTS, icon: '👥' },
    { label: 'Sessions', path: ROUTES.TRAINER_SESSIONS, icon: '📅' },
    { label: 'Analytics', path: ROUTES.TRAINER_ANALYTICS, icon: '📈' },
    { label: 'Settings', path: ROUTES.TRAINER_SETTINGS, icon: '⚙️' },
  ];

  const menuItems = isClient ? clientMenuItems : trainerMenuItems;

  return (
    <aside
      style={{
        background: '#f8f9fa',
        borderRight: '1px solid #e0e0e0',
        padding: '20px',
        minHeight: 'calc(100vh - 70px)',
        width: '250px',
        position: 'sticky',
        top: '70px',
      }}
    >
      <nav>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                marginBottom: '8px',
                borderRadius: '8px',
                textDecoration: 'none',
                color: isActive ? 'white' : '#333',
                background: isActive
                  ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  : 'transparent',
                fontSize: '14px',
                fontWeight: isActive ? '600' : '500',
                transition: 'all 0.3s',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.target.style.background = '#e8e8e8';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.target.style.background = 'transparent';
                }
              }}
            >
              <span style={{ fontSize: '18px' }}>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
