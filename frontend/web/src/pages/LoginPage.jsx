/**
 * Login Page Component
 * Email/password authentication with signup toggle
 */

import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import logger from '../utils/logger';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, signup, loading, error } = useAuth();
  const [searchParams] = useSearchParams();
  
  // Get initial mode and role from URL params
  const initialMode = searchParams.get('signup') === 'true' ? 'signup' : 'login';
  const initialRole = searchParams.get('role') || 'client';
  
  const [isSignup, setIsSignup] = useState(initialMode === 'signup');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    role: initialRole,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    logger.debug('Form submitted', { isSignup, email: formData.email });

    if (isSignup) {
      if (formData.password !== formData.confirmPassword) {
        logger.warn('Passwords do not match');
        alert('Passwords do not match');
        return;
      }

      const result = await signup({
        email: formData.email,
        password: formData.password,
        first_name: formData.firstName,
        last_name: formData.lastName,
        role: formData.role,
      });

      if (result.success) {
        logger.success('Signup successful, redirecting...');
        setTimeout(() => {
          navigate(formData.role === 'client' ? '/client/dashboard' : '/trainer/dashboard', { replace: true });
        }, 100);
      }
    } else {
      const result = await login(formData.email, formData.password);
      console.log('🔍 LOGIN RESULT:', result);
      logger.debug('Login result:', result);
      
      if (result.success) {
        console.log('✅ LOGIN SUCCESS');
        console.log('👤 USER DATA:', result.user);
        logger.success('Login successful, user data:', result.user);
        
        const redirectPath = result.user.role === 'client' ? '/client/dashboard' : '/trainer/dashboard';
        console.log('🔀 REDIRECT PATH:', redirectPath);
        logger.debug('Redirecting to:', redirectPath);
        
        // Immediate navigation without setTimeout
        console.log('📍 CALLING NAVIGATE');
        navigate(redirectPath, { replace: true });
      } else {
        console.log('❌ LOGIN FAILED:', result.error);
        logger.error('Login failed:', result.error);
      }
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '20px',
      }}
    >
      <div
        style={{
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          maxWidth: '450px',
          width: '100%',
          padding: '50px 40px',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1
            style={{
              fontSize: '32px',
              marginBottom: '10px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            🏋️ FitTrainer
          </h1>
          <p style={{ color: '#666', margin: 0 }}>
            {isSignup ? 'Create your account' : 'Welcome back'}
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div
            style={{
              background: '#fee',
              color: '#c33',
              padding: '12px 16px',
              borderRadius: '8px',
              marginBottom: '20px',
              fontSize: '14px',
              border: '1px solid #fcc',
            }}
          >
            ❌ {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Signup Fields */}
          {isSignup && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      marginBottom: '8px',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#333',
                    }}
                  >
                    First Name
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                    disabled={loading}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'block',
                      marginBottom: '8px',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#333',
                    }}
                  >
                    Last Name
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    required
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                    disabled={loading}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '500',
                    color: '#333',
                  }}
                >
                  I am a...
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                  disabled={loading}
                >
                  <option value="client">Client</option>
                  <option value="trainer">Trainer</option>
                </select>
              </div>
            </>
          )}

          {/* Email */}
          <div style={{ marginBottom: '16px' }}>
            <label
              style={{
                display: 'block',
                marginBottom: '8px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#333',
              }}
            >
              Email
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '8px',
                fontSize: '14px',
                boxSizing: 'border-box',
              }}
              disabled={loading}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: isSignup ? '16px' : '24px' }}>
            <label
              style={{
                display: 'block',
                marginBottom: '8px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#333',
              }}
            >
              Password
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '8px',
                fontSize: '14px',
                boxSizing: 'border-box',
              }}
              disabled={loading}
            />
          </div>

          {/* Confirm Password */}
          {isSignup && (
            <div style={{ marginBottom: '24px' }}>
              <label
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#333',
                }}
              >
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                }}
                disabled={loading}
              />
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              background: loading
                ? '#ccc'
                : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s',
              marginBottom: '16px',
            }}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span
                  style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTop: '2px solid white',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    marginRight: '8px',
                  }}
                />
                {isSignup ? 'Creating account...' : 'Logging in...'}
              </span>
            ) : isSignup ? (
              'Create Account'
            ) : (
              'Login'
            )}
          </button>

          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </form>

        {/* Toggle Link */}
        <p style={{ textAlign: 'center', margin: 0, fontSize: '14px', color: '#666' }}>
          {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            onClick={() => setIsSignup(!isSignup)}
            style={{
              background: 'none',
              border: 'none',
              color: '#667eea',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              textDecoration: 'underline',
            }}
          >
            {isSignup ? 'Login' : 'Sign up'}
          </button>
        </p>

        {/* Test Credentials */}
        {!isSignup && (
          <div
            style={{
              marginTop: '30px',
              paddingTop: '30px',
              borderTop: '1px solid #eee',
              fontSize: '12px',
              color: '#999',
            }}
          >
            <p style={{ margin: '0 0 8px 0', fontWeight: '600' }}>📌 Test Credentials:</p>
            <p style={{ margin: '4px 0' }}>Email: test@example.com</p>
            <p style={{ margin: '4px 0' }}>Password: password123</p>
            <p style={{ margin: '4px 0' }}>Alternate: john@example.com</p>
          </div>
        )}

        {/* Connection Status */}
        <div
          style={{
            marginTop: '20px',
            paddingTop: '20px',
            borderTop: '1px solid #eee',
            textAlign: 'center',
          }}
        >
        </div>
      </div>
    </div>
  );
}
