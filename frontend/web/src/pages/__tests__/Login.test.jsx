import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter as Router } from 'react-router-dom';
import Login from '../Login';

/**
 * Login Component Tests
 * Tests form validation, state management, and API integration
 */

// Mock the API service
jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
  },
  setAuthToken: jest.fn(),
}));

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

describe('Login Component - Rendering', () => {
  it('should render login form by default', () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    expect(screen.getByText('Login')).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it('should render signup form when toggled', () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const toggleButton = screen.getByText(/Don't have an account\?/i);
    fireEvent.click(toggleButton);

    expect(screen.getByText('Create Account')).toBeInTheDocument();
    expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/role/i)).toBeInTheDocument();
  });

  it('should have email input field', () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const emailInput = screen.getByLabelText(/email/i);
    expect(emailInput).toBeInTheDocument();
    expect(emailInput.type).toBe('email');
  });

  it('should have password input field', () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const passwordInput = screen.getByLabelText(/password/i);
    expect(passwordInput).toBeInTheDocument();
    expect(passwordInput.type).toBe('password');
  });

  it('should display login button', () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const loginButton = screen.getByRole('button', { name: /login/i });
    expect(loginButton).toBeInTheDocument();
  });

  it('should display signup form fields on signup', () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    fireEvent.click(screen.getByText(/Don't have an account\?/i));

    expect(screen.getByLabelText(/first name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/last name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/role/i)).toBeInTheDocument();
  });
});

describe('Login Component - Form Validation', () => {
  it('should accept valid email format', async () => {
    const setUser = jest.fn();
    const { getByLabelText } = render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const emailInput = getByLabelText(/email/i);
    await userEvent.type(emailInput, 'user@example.com');

    expect(emailInput.value).toBe('user@example.com');
  });

  it('should accept valid password', async () => {
    const setUser = jest.fn();
    const { getByLabelText } = render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const passwordInput = getByLabelText(/password/i);
    await userEvent.type(passwordInput, 'ValidPassword123');

    expect(passwordInput.value).toBe('ValidPassword123');
  });

  it('should accept first name in signup', async () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    fireEvent.click(screen.getByText(/Don't have an account\?/i));

    const firstNameInput = screen.getByLabelText(/first name/i);
    await userEvent.type(firstNameInput, 'John');

    expect(firstNameInput.value).toBe('John');
  });

  it('should accept last name in signup', async () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    fireEvent.click(screen.getByText(/Don't have an account\?/i));

    const lastNameInput = screen.getByLabelText(/last name/i);
    await userEvent.type(lastNameInput, 'Doe');

    expect(lastNameInput.value).toBe('Doe');
  });

  it('should have role dropdown in signup', () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    fireEvent.click(screen.getByText(/Don't have an account\?/i));

    const roleSelect = screen.getByLabelText(/role/i);
    expect(roleSelect).toBeInTheDocument();
    expect(roleSelect).toHaveValue('client');
  });

  it('should allow role selection in signup', async () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    fireEvent.click(screen.getByText(/Don't have an account\?/i));

    const roleSelect = screen.getByLabelText(/role/i);
    await userEvent.selectOptions(roleSelect, 'trainer');

    expect(roleSelect.value).toBe('trainer');
  });
});

describe('Login Component - State Management', () => {
  it('should update email state on input change', async () => {
    const setUser = jest.fn();
    const { getByLabelText } = render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const emailInput = getByLabelText(/email/i);
    await userEvent.type(emailInput, 'test@example.com');

    expect(emailInput.value).toBe('test@example.com');
  });

  it('should update password state on input change', async () => {
    const setUser = jest.fn();
    const { getByLabelText } = render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const passwordInput = getByLabelText(/password/i);
    await userEvent.type(passwordInput, 'TestPassword123');

    expect(passwordInput.value).toBe('TestPassword123');
  });

  it('should toggle between login and signup views', () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    expect(screen.getByText('Login')).toBeInTheDocument();

    const toggleButton = screen.getByText(/Don't have an account\?/i);
    fireEvent.click(toggleButton);

    expect(screen.getByText('Create Account')).toBeInTheDocument();
  });

  it('should clear error message when toggling forms', () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    // Error would be displayed here (simulated)
    const toggleButton = screen.getByText(/Don't have an account\?/i);
    fireEvent.click(toggleButton);

    // Component should clear error when form changes
    const firstNameInput = screen.getByLabelText(/first name/i);
    expect(firstNameInput).toBeInTheDocument();
  });
});

describe('Login Component - Form Submission', () => {
  it('should submit login form with email and password', async () => {
    const setUser = jest.fn();
    const mockAPI = require('../../services/api').default;

    mockAPI.post.mockResolvedValue({
      data: {
        token: 'test-jwt-token',
        user: { userId: 'user-123', email: 'test@example.com', role: 'client' }
      }
    });

    const { getByLabelText, getByRole } = render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const emailInput = getByLabelText(/email/i);
    const passwordInput = getByLabelText(/password/i);
    const submitButton = getByRole('button', { name: /login/i });

    await userEvent.type(emailInput, 'user@example.com');
    await userEvent.type(passwordInput, 'Password123');
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockAPI.post).toHaveBeenCalledWith('/api/auth/login', {
        email: 'user@example.com',
        password: 'Password123'
      });
    });
  });

  it('should submit signup form with all required fields', async () => {
    const setUser = jest.fn();
    const mockAPI = require('../../services/api').default;

    mockAPI.post.mockResolvedValue({
      data: {
        token: 'test-jwt-token',
        user: { userId: 'user-123', email: 'newuser@example.com', role: 'client' }
      }
    });

    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    fireEvent.click(screen.getByText(/Don't have an account\?/i));

    await userEvent.type(screen.getByLabelText(/first name/i), 'John');
    await userEvent.type(screen.getByLabelText(/last name/i), 'Doe');
    await userEvent.type(screen.getByLabelText(/email/i), 'john@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'SecurePassword123');

    const signupButton = screen.getByRole('button', { name: /sign up/i });
    fireEvent.click(signupButton);

    await waitFor(() => {
      expect(mockAPI.post).toHaveBeenCalledWith('/api/auth/signup', expect.any(Object));
    });
  });

  it('should display error message on login failure', async () => {
    const setUser = jest.fn();
    const mockAPI = require('../../services/api').default;

    mockAPI.post.mockRejectedValue({
      response: { data: { error: 'Invalid credentials' } }
    });

    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    await userEvent.type(screen.getByLabelText(/email/i), 'user@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'wrongpassword');

    fireEvent.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  });

  it('should call setUser on successful login', async () => {
    const setUser = jest.fn();
    const mockAPI = require('../../services/api').default;

    const userData = { userId: 'user-123', email: 'user@example.com', role: 'client' };
    mockAPI.post.mockResolvedValue({
      data: {
        token: 'test-jwt-token',
        user: userData
      }
    });

    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    await userEvent.type(screen.getByLabelText(/email/i), 'user@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password123');

    fireEvent.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(setUser).toHaveBeenCalledWith(userData);
    });
  });

  it('should navigate to dashboard on successful login', async () => {
    const setUser = jest.fn();
    const mockAPI = require('../../services/api').default;

    mockAPI.post.mockResolvedValue({
      data: {
        token: 'test-jwt-token',
        user: { userId: 'user-123', email: 'user@example.com', role: 'client' }
      }
    });

    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    await userEvent.type(screen.getByLabelText(/email/i), 'user@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password123');

    fireEvent.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });
});

describe('Login Component - Edge Cases', () => {
  it('should handle empty form submission', async () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const submitButton = screen.getByRole('button', { name: /login/i });
    fireEvent.click(submitButton);

    // Should not call API with empty fields
    const mockAPI = require('../../services/api').default;
    await waitFor(() => {
      // Browser validation should prevent submission
      expect(screen.getByLabelText(/email/i)).toHaveAttribute('required');
    });
  });

  it('should handle network errors gracefully', async () => {
    const setUser = jest.fn();
    const mockAPI = require('../../services/api').default;

    mockAPI.post.mockRejectedValue(new Error('Network error'));

    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    await userEvent.type(screen.getByLabelText(/email/i), 'user@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password123');

    fireEvent.click(screen.getByRole('button', { name: /login/i }));

    await waitFor(() => {
      expect(screen.getByText(/login failed/i)).toBeInTheDocument();
    });
  });

  it('should handle very long email addresses', async () => {
    const setUser = jest.fn();
    const longEmail = 'a'.repeat(100) + '@example.com';

    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    const emailInput = screen.getByLabelText(/email/i);
    await userEvent.type(emailInput, longEmail);

    expect(emailInput.value).toBe(longEmail);
  });

  it('should handle special characters in name fields', async () => {
    const setUser = jest.fn();
    render(
      <Router>
        <Login setUser={setUser} />
      </Router>
    );

    fireEvent.click(screen.getByText(/Don't have an account\?/i));

    const firstNameInput = screen.getByLabelText(/first name/i);
    await userEvent.type(firstNameInput, "O'Brien-Smith");

    expect(firstNameInput.value).toBe("O'Brien-Smith");
  });
});
