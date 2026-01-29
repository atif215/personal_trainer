/**
 * Logger utility for consistent logging across the app
 */

const logger = {
  info: (message, data = '') => {
    console.log(`ℹ️ [INFO] ${message}`, data);
  },
  success: (message, data = '') => {
    console.log(`✅ [SUCCESS] ${message}`, data);
  },
  warn: (message, data = '') => {
    console.warn(`⚠️ [WARN] ${message}`, data);
  },
  error: (message, error = '') => {
    console.error(`❌ [ERROR] ${message}`, error);
  },
  debug: (message, data = '') => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`🐛 [DEBUG] ${message}`, data);
    }
  },
  api: {
    request: (method, url, data = null) => {
      console.log(`📤 [API] ${method.toUpperCase()} ${url}`, data || '');
    },
    response: (status, url, data = null) => {
      console.log(`📥 [API] ${status} ${url}`, data || '');
    },
    error: (status, url, error = null) => {
      console.error(`❌ [API ERROR] ${status} ${url}`, error || '');
    },
  },
};

export default logger;
