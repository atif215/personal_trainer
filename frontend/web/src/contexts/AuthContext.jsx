/**
 * Authentication Context
 * Global auth state management
 */

import React, { createContext, useEffect, useState, useCallback } from 'react';
import { apiCall } from '../services/api';
import { STORAGE_KEYS } from '../utils/constants';
import logger from '../utils/logger';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize from localStorage
  useEffect(() => {
    try {
      console.log('🔐 AuthContext initializing...');
      const storedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
      const storedUser = localStorage.getItem(STORAGE_KEYS.USER);

      console.log('📦 Stored token:', storedToken ? 'exists' : 'none');
      console.log('📦 Stored user:', storedUser ? 'exists' : 'none');

      if (storedToken && storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(parsedUser);
          console.log('✅ Auth restored from storage');
          logger.success('Auth restored from storage', storedUser);
        } catch (parseErr) {
          console.error('❌ Failed to parse user data:', parseErr);
          logger.error('Failed to parse user data', parseErr);
          localStorage.removeItem(STORAGE_KEYS.TOKEN);
          localStorage.removeItem(STORAGE_KEYS.USER);
        }
      } else {
        console.log('📭 No stored auth data found');
      }
    } catch (err) {
      console.error('❌ AuthContext init error:', err);
      logger.error('AuthContext init failed', err);
    } finally {
      console.log('🔓 AuthContext loading complete');
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    try {
      console.log('🔐 AuthContext.login called with email:', email);
      setLoading(true);
      setError(null);

      const response = await apiCall.auth.login(email, password);
      console.log('📡 API Response:', response);
      logger.debug('Login response received', response);
      
      const { token, user } = response.data;
      console.log('🔑 Token:', token ? 'exists' : 'missing');
      console.log('👤 User:', user);
      
      if (!token || !user) {
        throw new Error('Invalid response structure from login');
      }

      // Store in localStorage
      localStorage.setItem(STORAGE_KEYS.TOKEN, token);
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      console.log('💾 Stored in localStorage');

      // Update state
      setToken(token);
      setUser(user);
      console.log('✅ State updated - token and user set');

      logger.success('User logged in', user.email);
      logger.debug('User object after login:', user);
      
      console.log('🎯 Returning success with user:', user);
      return { success: true, user };
    } catch (err) {
      console.error('❌ Login error:', err);
      const errorMsg = err.response?.data?.error || err.message || 'Login failed';
      setError(errorMsg);
      logger.error('Login failed', errorMsg);
      logger.error('Full error:', err);
      return { success: false, error: errorMsg };
    } finally {
      console.log('🔓 Login finally: setting loading to false');
      setLoading(false);
    }
  }, []);

  const signup = useCallback(async (data) => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiCall.auth.signup(data);
      const { token, user } = response.data;

      // Store in localStorage
      localStorage.setItem(STORAGE_KEYS.TOKEN, token);
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));

      // Update state
      setToken(token);
      setUser(user);

      logger.success('User signed up', user.email);
      return { success: true, user };
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Signup failed';
      setError(errorMsg);
      logger.error('Signup failed', errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    try {
      // Clear localStorage
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);

      // Clear state
      setToken(null);
      setUser(null);
      setError(null);

      logger.success('User logged out');
      return { success: true };
    } catch (err) {
      logger.error('Logout failed', err);
      return { success: false, error: err.message };
    }
  }, []);

  const isAuthenticated = !!token && !!user;
  const isClient = user?.role === 'client';
  const isTrainer = user?.role === 'trainer';

  const value = {
    user,
    token,
    loading,
    error,
    isAuthenticated,
    isClient,
    isTrainer,
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
