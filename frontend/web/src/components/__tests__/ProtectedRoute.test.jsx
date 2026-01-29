import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter as Router } from 'react-router-dom';
import ProtectedRoute from '../ProtectedRoute';

/**
 * ProtectedRoute Component Tests
 * Tests route protection and authorization logic
 */

describe('ProtectedRoute Component', () => {
  it('should render children when user is authenticated', () => {
    const mockUser = { userId: 'user-123', email: 'user@example.com', role: 'client' };

    render(
      <Router>
        <ProtectedRoute user={mockUser}>
          <div>Protected Content</div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('should redirect to login when user is not authenticated', () => {
    render(
      <Router>
        <ProtectedRoute user={null}>
          <div>Protected Content</div>
        </ProtectedRoute>
      </Router>
    );

    // When redirected, the protected content should not be visible
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('should redirect to login when user is undefined', () => {
    render(
      <Router>
        <ProtectedRoute user={undefined}>
          <div>Protected Content</div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('should handle different user roles', () => {
    const roles = ['client', 'trainer', 'admin'];

    roles.forEach(role => {
      const mockUser = { userId: 'user-123', role };

      const { rerender } = render(
        <Router>
          <ProtectedRoute user={mockUser}>
            <div>Protected Content for {role}</div>
          </ProtectedRoute>
        </Router>
      );

      expect(screen.getByText(new RegExp(`Protected Content for ${role}`))).toBeInTheDocument();
    });
  });

  it('should render content for authenticated trainer', () => {
    const trainerUser = { userId: 'trainer-123', role: 'trainer', email: 'trainer@example.com' };

    render(
      <Router>
        <ProtectedRoute user={trainerUser}>
          <div>Trainer Dashboard</div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.getByText('Trainer Dashboard')).toBeInTheDocument();
  });

  it('should render content for authenticated admin', () => {
    const adminUser = { userId: 'admin-123', role: 'admin', email: 'admin@example.com' };

    render(
      <Router>
        <ProtectedRoute user={adminUser}>
          <div>Admin Panel</div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.getByText('Admin Panel')).toBeInTheDocument();
  });

  it('should not care about specific user properties for authentication check', () => {
    const minimalUser = { userId: 'user' }; // Minimal user object

    render(
      <Router>
        <ProtectedRoute user={minimalUser}>
          <div>Content</div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('should handle empty user object', () => {
    const emptyUser = {}; // Empty object is falsy? No, objects are truthy

    render(
      <Router>
        <ProtectedRoute user={emptyUser}>
          <div>Protected Content</div>
        </ProtectedRoute>
      </Router>
    );

    // Empty object is truthy, so content should render
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('should protect nested routes', () => {
    const mockUser = { userId: 'user-123', role: 'client' };

    render(
      <Router>
        <ProtectedRoute user={mockUser}>
          <div>
            <div>Main Content</div>
            <div>Nested Content</div>
          </div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.getByText('Main Content')).toBeInTheDocument();
    expect(screen.getByText('Nested Content')).toBeInTheDocument();
  });

  it('should handle multiple protected routes', () => {
    const mockUser = { userId: 'user-123', role: 'client' };

    const { rerender } = render(
      <Router>
        <ProtectedRoute user={mockUser}>
          <div>Route 1</div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.getByText('Route 1')).toBeInTheDocument();

    rerender(
      <Router>
        <ProtectedRoute user={mockUser}>
          <div>Route 2</div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.getByText('Route 2')).toBeInTheDocument();
  });

  it('should handle user logout correctly', () => {
    const { rerender } = render(
      <Router>
        <ProtectedRoute user={{ userId: 'user-123', role: 'client' }}>
          <div>Protected Content</div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();

    // Simulate logout
    rerender(
      <Router>
        <ProtectedRoute user={null}>
          <div>Protected Content</div>
        </ProtectedRoute>
      </Router>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });
});
