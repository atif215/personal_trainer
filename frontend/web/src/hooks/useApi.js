/**
 * useApi Hook
 * Simplified API calls with loading, error, and data states
 */

import { useState, useCallback } from 'react';
import logger from '../utils/logger';

export function useApi(apiFunc) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(
    async (...args) => {
      try {
        setLoading(true);
        setError(null);

        const response = await apiFunc(...args);
        setData(response.data);

        return { success: true, data: response.data };
      } catch (err) {
        const errorMsg = err.response?.data?.error || err.message || 'Request failed';
        setError(errorMsg);
        logger.error('API call failed', errorMsg);

        return { success: false, error: errorMsg };
      } finally {
        setLoading(false);
      }
    },
    [apiFunc]
  );

  const reset = useCallback(() => {
    setData(null);
    setLoading(false);
    setError(null);
  }, []);

  return {
    data,
    loading,
    error,
    execute,
    reset,
  };
}
