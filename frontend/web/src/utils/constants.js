/**
 * Application Constants
 */

export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
export const APP_NAME = 'FitTrainer';
export const VERSION = '1.0.0';

export const ROLES = {
  CLIENT: 'client',
  TRAINER: 'trainer',
};

export const STORAGE_KEYS = {
  TOKEN: 'token',
  USER: 'user',
  PREFERENCES: 'preferences',
};

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
};

export const ROUTES = {
  // Public
  LOGIN: '/login',
  SIGNUP: '/signup',
  
  // Client
  CLIENT_DASHBOARD: '/client/dashboard',
  CLIENT_SESSIONS: '/client/sessions',
  CLIENT_PROGRAMS: '/client/programs',
  CLIENT_PROGRESS: '/client/progress',
  CLIENT_GAMIFICATION: '/client/gamification',
  CLIENT_PAYMENTS: '/client/payments',
  CLIENT_PROFILE: '/client/profile',
  
  // Trainer
  TRAINER_DASHBOARD: '/trainer/dashboard',
  TRAINER_CLIENTS: '/trainer/clients',
  TRAINER_SESSIONS: '/trainer/sessions',
  TRAINER_ANALYTICS: '/trainer/analytics',
  TRAINER_SETTINGS: '/trainer/settings',
};

export const SESSION_TYPES = {
  ONE_ON_ONE: '1:1',
  GROUP: 'group',
  HYBRID: 'hybrid',
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};
