/**
 * Centralized API Service
 * Single point of truth for all backend API calls
 * Handles authentication, logging, and error management
 */

import axios from 'axios';
import logger from '../utils/logger';
import { API_BASE_URL, STORAGE_KEYS } from '../utils/constants';

// Create axios instance
const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add token to every request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    logger.api.request(config.method, config.url, config.data);
    return config;
  },
  (error) => {
    logger.error('Request setup failed', error);
    return Promise.reject(error);
  }
);

// Response interceptor - Log responses and handle errors
API.interceptors.response.use(
  (response) => {
    logger.api.response(response.status, response.config.url, response.data);
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const url = error.response?.config?.url;
    const errorData = error.response?.data;

    logger.api.error(status, url, errorData);

    // Handle token expiration
    if (status === 401) {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

/**
 * API Endpoints - Organized by feature
 */
export const apiCall = {
  // ==================== AUTH ====================
  auth: {
    login: (email, password) =>
      API.post('/auth/login', { email, password }),
    signup: (data) =>
      API.post('/auth/signup', data),
    verify: () =>
      API.get('/auth/verify'),
    logout: () =>
      API.post('/auth/logout'),
  },

  // ==================== CLIENT ====================
  client: {
    getDashboard: () =>
      API.get('/client/dashboard'),
    getProfile: () =>
      API.get('/client/profile'),
    updateProfile: (data) =>
      API.put('/client/profile', data),
    getSessions: () =>
      API.get('/client/sessions'),
    bookSession: (sessionId) =>
      API.post(`/client/sessions/${sessionId}/book`),
    getPrograms: () =>
      API.get('/client/programs'),
    getProgress: () =>
      API.get('/client/progress'),
    getAchievements: () =>
      API.get('/client/achievements'),
    getPayments: () =>
      API.get('/client/payments'),
  },

  // ==================== TRAINER ====================
  trainer: {
    getDashboard: () =>
      API.get('/trainer/dashboard'),
    getClients: () =>
      API.get('/trainer/clients'),
    getClientDetail: (clientId) =>
      API.get(`/trainer/clients/${clientId}`),
    createSession: (data) =>
      API.post('/trainer/sessions', data),
    getSessions: () =>
      API.get('/trainer/sessions'),
    updateSession: (sessionId, data) =>
      API.put(`/trainer/sessions/${sessionId}`, data),
    deleteSession: (sessionId) =>
      API.delete(`/trainer/sessions/${sessionId}`),
    createProgram: (data) =>
      API.post('/trainer/programs', data),
    getPrograms: () =>
      API.get('/trainer/programs'),
    assignProgram: (clientId, programId) =>
      API.post(`/trainer/clients/${clientId}/programs/${programId}`),
    getAnalytics: () =>
      API.get('/trainer/analytics'),
    getSettings: () =>
      API.get('/trainer/settings'),
    updateSettings: (data) =>
      API.put('/trainer/settings', data),
  },

  // ==================== SESSIONS ====================
  sessions: {
    list: () =>
      API.get('/sessions'),
    getById: (id) =>
      API.get(`/sessions/${id}`),
  },

  // ==================== PAYMENTS ====================
  payments: {
    list: () =>
      API.get('/payments'),
    create: (data) =>
      API.post('/payments', data),
    getInvoices: () =>
      API.get('/payments/invoices'),
  },

  // ==================== NOTIFICATIONS ====================
  notifications: {
    list: () =>
      API.get('/notifications'),
    markAsRead: (id) =>
      API.put(`/notifications/${id}/read`),
    delete: (id) =>
      API.delete(`/notifications/${id}`),
  },
};

export default API;
