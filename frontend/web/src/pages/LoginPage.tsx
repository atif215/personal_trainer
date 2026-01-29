import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance with no timeout for debugging
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function LoginPage() {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState<'client' | 'trainer'>('client');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking');

  // Check backend connection on mount
  useEffect(() => {
    const checkBackend = async () => {
      try {
        await axios.get('http://localhost:5000/health', { timeout: 3000 });
        console.log('✅ Backend is connected');
        setBackendStatus('connected');
      } catch (err) {
        console.error('❌ Backend connection failed:', err);
        setBackendStatus('disconnected');
      }
    };
    
    checkBackend();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      console.log('Sending login request to:', `${API_BASE_URL}/auth/login`);
      console.log('Email:', email);
      
      const response = await api.post('/auth/login', {
        email,
        password,
      });

      setSuccess('✅ Login successful! Redirecting...');
      console.log('Login response:', response.data);
      
      // Store token in localStorage
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }

      // Redirect based on role
      const userRole = response.data.user?.role;
      const redirectPath = userRole === 'client' ? '/client/dashboard' : '/trainer/dashboard';
      console.log('🚀 Redirecting to:', redirectPath);
      
      // Redirect after a short delay to show success message
      setTimeout(() => {
        navigate(redirectPath, { replace: true });
      }, 500);

      // Clear form
      setEmail('');
      setPassword('');
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.response?.data?.message || err.message || 'Login failed. Please check your credentials.';
      setError(errorMsg);
      console.error('Login error details:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      console.log('Sending signup request to:', `${API_BASE_URL}/auth/signup`);
      console.log('Payload:', { email, first_name: firstName, last_name: lastName, role });
      
      const response = await api.post('/auth/signup', {
        email,
        password,
        first_name: firstName,
        last_name: lastName,
        role,
      });

      setSuccess('✅ Account created! Redirecting...');
      console.log('Signup response:', response.data);
      
      // Store token in localStorage
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }

      // Redirect based on role
      const userRole = response.data.user?.role;
      const redirectPath = userRole === 'client' ? '/client/dashboard' : '/trainer/dashboard';
      console.log('🚀 Redirecting to:', redirectPath);
      
      // Redirect after a short delay
      setTimeout(() => {
        navigate(redirectPath, { replace: true });
      }, 500);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || err.message || 'Sign up failed. Please try again.';
      setError(errorMsg);
      console.error('Signup error details:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>🏋️ FitTrainer</h1>
        <h2 style={styles.subtitle}>{isSignUp ? 'Create Account' : 'Login'}</h2>

        <form onSubmit={isSignUp ? handleSignUp : handleLogin} style={styles.form}>
          {isSignUp && (
            <>
              {/* First Name */}
              <div style={styles.formGroup}>
                <label htmlFor="firstName" style={styles.label}>
                  First Name
                </label>
                <input
                  id="firstName"
                  type="text"
                  placeholder="John"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required={isSignUp}
                  style={styles.input}
                />
              </div>

              {/* Last Name */}
              <div style={styles.formGroup}>
                <label htmlFor="lastName" style={styles.label}>
                  Last Name
                </label>
                <input
                  id="lastName"
                  type="text"
                  placeholder="Doe"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required={isSignUp}
                  style={styles.input}
                />
              </div>

              {/* Role Selection */}
              <div style={styles.formGroup}>
                <label htmlFor="role" style={styles.label}>
                  I am a:
                </label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'client' | 'trainer')}
                  style={styles.input}
                >
                  <option value="client">Client</option>
                  <option value="trainer">Trainer</option>
                </select>
              </div>
            </>
          )}

          {/* Email Input */}
          <div style={styles.formGroup}>
            <label htmlFor="email" style={styles.label}>
              Email Address
            </label>
            <input
              id="email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={styles.input}
            />
          </div>

          {/* Password Input */}
          <div style={styles.formGroup}>
            <label htmlFor="password" style={styles.label}>
              Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={styles.input}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div style={styles.error}>
              ❌ {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div style={styles.success}>
              ✅ {success}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.button,
              opacity: loading ? 0.6 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? (isSignUp ? 'Creating Account...' : 'Logging in...') : (isSignUp ? 'Create Account' : 'Login')}
          </button>
        </form>

        {/* Toggle Sign Up / Login */}
        <div style={styles.toggleSection}>
          <p style={styles.toggleText}>
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError('');
                setSuccess('');
              }}
              style={styles.toggleLink}
            >
              {isSignUp ? 'Login' : 'Sign Up'}
            </button>
          </p>
        </div>

        {!isSignUp && (
          <>
            {/* Test Credentials */}
            <div style={styles.testInfo}>
              <p style={styles.testTitle}>Test Credentials (or sign up):</p>
              <code style={styles.code}>
                Email: test@example.com<br />
                Password: password123
              </code>
            </div>

            {/* API Status */}
            <div style={{
              ...styles.apiStatus,
              borderLeft: `4px solid ${backendStatus === 'connected' ? '#3c3' : backendStatus === 'disconnected' ? '#c33' : '#999'}`,
            }}>
              <p style={styles.statusText}>
                {backendStatus === 'connected' ? '🟢' : backendStatus === 'disconnected' ? '🔴' : '🟡'} Backend: {backendStatus === 'checking' ? 'Checking...' : backendStatus === 'connected' ? 'Connected' : 'Disconnected'}
              </p>
              <p style={styles.statusText}>
                🟢 Frontend: http://localhost:3000
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    padding: '20px',
  },
  card: {
    background: 'white',
    borderRadius: '12px',
    padding: '48px 32px',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
    width: '100%',
    maxWidth: '400px',
  },
  title: {
    fontSize: '32px',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: '8px',
    color: '#333',
  },
  subtitle: {
    fontSize: '24px',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: '32px',
    color: '#666',
  },
  form: {
    marginBottom: '24px',
  },
  formGroup: {
    marginBottom: '16px',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '8px',
    color: '#333',
  },
  input: {
    width: '100%',
    padding: '12px',
    fontSize: '16px',
    border: '2px solid #e0e0e0',
    borderRadius: '8px',
    boxSizing: 'border-box',
    transition: 'border-color 0.3s',
    outline: 'none',
  },
  button: {
    width: '100%',
    padding: '12px',
    fontSize: '16px',
    fontWeight: '600',
    color: 'white',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    border: 'none',
    borderRadius: '8px',
    marginTop: '24px',
  },
  error: {
    padding: '12px',
    marginBottom: '16px',
    background: '#fee',
    color: '#c33',
    borderRadius: '8px',
    fontSize: '14px',
    borderLeft: '4px solid #c33',
  },
  success: {
    padding: '12px',
    marginBottom: '16px',
    background: '#efe',
    color: '#3c3',
    borderRadius: '8px',
    fontSize: '14px',
    borderLeft: '4px solid #3c3',
  },
  toggleSection: {
    textAlign: 'center',
    marginBottom: '16px',
    paddingTop: '16px',
    borderTop: '1px solid #e0e0e0',
  },
  toggleText: {
    fontSize: '14px',
    color: '#666',
    margin: '0',
  },
  toggleLink: {
    background: 'none',
    border: 'none',
    color: '#667eea',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
  testInfo: {
    padding: '16px',
    background: '#f5f5f5',
    borderRadius: '8px',
    marginBottom: '16px',
    borderLeft: '4px solid #667eea',
  },
  testTitle: {
    fontSize: '12px',
    fontWeight: '600',
    margin: '0 0 8px 0',
    color: '#666',
    textTransform: 'uppercase',
  },
  code: {
    fontSize: '13px',
    color: '#333',
    fontFamily: 'monospace',
    lineHeight: '1.6',
  },
  apiStatus: {
    padding: '12px',
    background: '#f0f8ff',
    borderRadius: '8px',
    borderLeft: '4px solid #667eea',
  },
  statusText: {
    fontSize: '13px',
    margin: '6px 0',
    color: '#333',
  },
};
