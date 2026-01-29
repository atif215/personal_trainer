/**
 * useAuth Hook
 * Easy access to auth context throughout the app
 */

import { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import logger from '../utils/logger';

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    logger.error('useAuth must be used within AuthProvider');
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
