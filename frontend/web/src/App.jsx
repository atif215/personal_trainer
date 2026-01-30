/**
 * Main Application Component
 * Sets up routing, providers, and error boundaries
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ChatProvider } from './contexts/ChatContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { useAuth } from './hooks/useAuth';
// Pages - Auth
import { LoginPage } from './pages/LoginPage';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';
// Pages - Client
import { ClientDashboard } from './pages/client/Dashboard';
import { SessionsPage } from './pages/client/Sessions';
import { ProgramsPage } from './pages/client/Programs';
import { ProgressPage } from './pages/client/Progress';
import { ProfilePage } from './pages/client/Profile';
import { PaymentsPage } from './pages/client/Payments';
import { GamificationPage } from './pages/client/Gamification';
// Pages - Trainer
import { TrainerDashboard } from './pages/trainer/Dashboard';
import { ClientsPage } from './pages/trainer/Clients';
import { TrainerSessionsPage } from './pages/trainer/Sessions';
import { AnalyticsPage } from './pages/trainer/Analytics';
import { TrainerSettingsPage } from './pages/trainer/Settings';

console.log('🚀 App.jsx loaded');

// Main layout wrapper
function AuthenticatedLayout({ children }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f5f5' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Navbar />
        <main style={{ flex: 1, overflow: 'auto' }}>{children}</main>
      </div>
    </div>
  );
}

// Public layout for login
function PublicLayout({ children }) {
  return <main>{children}</main>;
}

// Router component (inside AuthProvider so it can use useAuth)
function AppRoutes() {
  const { isAuthenticated, isClient, loading } = useAuth();

  if (loading) {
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
        <div style={{ textAlign: 'center', color: 'white' }}>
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
          <p>Initializing...</p>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/"
        element={
          isAuthenticated ? (
            <Navigate to={isClient ? '/client/dashboard' : '/trainer/dashboard'} replace />
          ) : (
            <PublicLayout>
              <LandingPage />
            </PublicLayout>
          )
        }
      />
      <Route
        path="/login"
        element={
          isAuthenticated ? (
            <Navigate to={isClient ? '/client/dashboard' : '/trainer/dashboard'} replace />
          ) : (
            <PublicLayout>
              <LoginPage />
            </PublicLayout>
          )
        }
      />

      {/* Client Routes */}
      <Route
        path="/client/dashboard"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="client">
              <ClientDashboard />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/client/sessions"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="client">
              <SessionsPage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/client/programs"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="client">
              <ProgramsPage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/client/progress"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="client">
              <ProgressPage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/client/profile"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="client">
              <ProfilePage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/client/payments"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="client">
              <PaymentsPage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/client/gamification"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="client">
              <GamificationPage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />

      {/* Trainer Routes */}
      <Route
        path="/trainer/dashboard"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="trainer">
              <TrainerDashboard />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/trainer/clients"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="trainer">
              <ClientsPage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/trainer/sessions"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="trainer">
              <TrainerSessionsPage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/trainer/analytics"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="trainer">
              <AnalyticsPage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />
      <Route
        path="/trainer/settings"
        element={
          <AuthenticatedLayout>
            <ProtectedRoute requiredRole="trainer">
              <TrainerSettingsPage />
            </ProtectedRoute>
          </AuthenticatedLayout>
        }
      />

      {/* Fallback Routes */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

// Main App component
export default function App() {
  console.log('📱 App rendering...');
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NotificationProvider>
          <ChatProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </ChatProvider>
        </NotificationProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
