/**
 * Protected Route Component
 * Enforces authentication and role-based access
 */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';
import logger from '../../utils/logger';

export function ProtectedRoute({ children, requiredRole = null }) {
  const { isAuthenticated, user, loading } = useAuth();

  console.log('🔐 ProtectedRoute rendering:', {
    isAuthenticated,
    user,
    loading,
    requiredRole,
    userRole: user?.role,
    roleMatch: user?.role === requiredRole,
  });

  logger.debug('ProtectedRoute check:', {
    isAuthenticated,
    user,
    requiredRole,
    userRole: user?.role,
    roleMatch: user?.role === requiredRole,
  });

  if (loading) {
    console.log('🔄 ProtectedRoute: Still loading auth state...');
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <div
          style={{
            textAlign: 'center',
            color: 'white',
          }}
        >
          <div
            style={{
              width: '50px',
              height: '50px',
              border: '4px solid rgba(255,255,255,0.3)',
              borderTop: '4px solid white',
              borderRadius: '50%',
              margin: '0 auto 20px',
              animation: 'spin 1s linear infinite',
            }}
          />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    console.log('❌ ProtectedRoute: Not authenticated, redirecting to login');
    logger.warn('Access denied: Not authenticated. Redirecting to login.');
    return <Navigate to={ROUTES.LOGIN} />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    console.log('❌ ProtectedRoute: Role mismatch. User role:', user?.role, 'Required:', requiredRole);
    logger.warn(
      `Access denied: User role '${user?.role}' does not match required role '${requiredRole}'`
    );
    return <Navigate to="/" />;
  }

  console.log('✅ ProtectedRoute: Access granted for role:', requiredRole || 'any');
  logger.debug(`Access granted to ${requiredRole || 'protected'} route`);
  return children;
}
