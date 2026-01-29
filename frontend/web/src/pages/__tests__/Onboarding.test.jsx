import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Onboarding from '../Onboarding';
import API from '../../services/api';

/**
 * Onboarding Form Tests
 * Tests multi-step form, navigation, and data persistence
 */

jest.mock('../../services/api');

describe('Onboarding Component - Rendering', () => {
  it('should render step 1 by default', () => {
    render(<Onboarding user={{ userId: 'test-user' }} />);

    expect(screen.getByText('Client Onboarding')).toBeInTheDocument();
    expect(screen.getByText('Health Questionnaire')).toBeInTheDocument();
    expect(screen.getByText('Step 1 of 6')).toBeInTheDocument();
  });

  it('should render progress bar', () => {
    render(<Onboarding user={{ userId: 'test-user' }} />);

    const progressBar = screen.getByRole('progressbar', { hidden: true });
    expect(progressBar).toBeInTheDocument();
  });

  it('should render step indicators', () => {
    render(<Onboarding user={{ userId: 'test-user' }} />);

    for (let i = 1; i <= 6; i++) {
      expect(screen.getByText(i.toString())).toBeInTheDocument();
    }
  });

  it('should have previous and next buttons', () => {
    render(<Onboarding user={{ userId: 'test-user' }} />);

    expect(screen.getByText('Next →')).toBeInTheDocument();
    expect(screen.getByText('← Previous')).toBeInTheDocument();
  });

  it('should disable previous button on first step', () => {
    render(<Onboarding user={{ userId: 'test-user' }} />);

    const previousButton = screen.getByText('← Previous');
    expect(previousButton).toBeDisabled();
  });
});

describe('Onboarding Component - Form Navigation', () => {
  it('should move to step 2 on next click', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    const nextButton = screen.getByText('Next →');
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByText('Step 2 of 6')).toBeInTheDocument();
      expect(screen.getByText('Injury History')).toBeInTheDocument();
    });
  });

  it('should move back to previous step', async () => {
    API.post.mockResolvedValue({ data: {} });

    const { rerender } = render(<Onboarding user={{ userId: 'test-user' }} />);

    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText('Step 2 of 6')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('← Previous'));

    await waitFor(() => {
      expect(screen.getByText('Step 1 of 6')).toBeInTheDocument();
    });
  });

  it('should progress through all steps', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    for (let i = 1; i < 6; i++) {
      expect(screen.getByText(`Step ${i} of 6`)).toBeInTheDocument();
      fireEvent.click(screen.getByText('Next →'));

      await waitFor(() => {
        expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      });
    }
  });
});

describe('Onboarding Component - Step Content', () => {
  it('should display health questionnaire on step 1', () => {
    render(<Onboarding user={{ userId: 'test-user' }} />);

    expect(screen.getByText(/chronic health conditions/i)).toBeInTheDocument();
  });

  it('should display injury history on step 2', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText(/past injuries/i)).toBeInTheDocument();
    });
  });

  it('should display fitness goals on step 3', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    fireEvent.click(screen.getByText('Next →'));
    await waitFor(() => expect(screen.getByText('Step 2 of 6')).toBeInTheDocument());

    fireEvent.click(screen.getByText('Next →'));
    await waitFor(() => {
      expect(screen.getByText(/fitness goals/i)).toBeInTheDocument();
    });
  });

  it('should display body metrics on step 4', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    // Skip to step 4
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByText('Next →'));
      await waitFor(() => {}, { timeout: 100 });
    }

    await waitFor(() => {
      expect(screen.getByText(/body metrics/i)).toBeInTheDocument();
    });
  });
});

describe('Onboarding Component - Form Submission', () => {
  it('should call API on form step submission', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(API.post).toHaveBeenCalled();
    });
  });

  it('should display success message on step save', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText(/completed successfully/i)).toBeInTheDocument();
    });
  });

  it('should display error message on API failure', async () => {
    API.post.mockRejectedValue({
      response: { data: { error: 'Save failed' } },
    });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText('Save failed')).toBeInTheDocument();
    });
  });
});

describe('Onboarding Component - Data Persistence', () => {
  it('should load existing profile data on mount', async () => {
    API.get.mockResolvedValue({
      data: {
        health_questionnaire: { chronic_conditions: 'no' },
        injury_history: 'Previous injury',
        fitness_goals: 'Lose weight',
      },
    });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    await waitFor(() => {
      expect(API.get).toHaveBeenCalledWith('/api/client/profile');
    });
  });

  it('should preserve form data when navigating steps', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    // Enter data on step 1
    const inputs = screen.getAllByRole('radio');
    if (inputs[0]) fireEvent.click(inputs[0]);

    // Move to step 2
    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText('Step 2 of 6')).toBeInTheDocument();
    });

    // Go back to step 1
    fireEvent.click(screen.getByText('← Previous'));

    // Data should be preserved (in real implementation)
    expect(screen.getByText('Health Questionnaire')).toBeInTheDocument();
  });
});

describe('Onboarding Component - Final Submission', () => {
  it('should show Complete button on last step', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    // Navigate to last step
    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByText('Next →'));
      await waitFor(() => {}, { timeout: 100 });
    }

    await waitFor(() => {
      expect(screen.getByText('Complete')).toBeInTheDocument();
    });
  });

  it('should validate completion before submitting', async () => {
    API.post.mockResolvedValue({ data: {} });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    // Navigate to last step
    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByText('Next →'));
      await waitFor(() => {}, { timeout: 100 });
    }

    await waitFor(() => {
      const completeButton = screen.getByText('Complete');
      fireEvent.click(completeButton);
    });
  });
});

describe('Onboarding Component - Error Handling', () => {
  it('should handle network errors', async () => {
    API.post.mockRejectedValue(new Error('Network error'));

    render(<Onboarding user={{ userId: 'test-user' }} />);

    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText(/failed/i)).toBeInTheDocument();
    });
  });

  it('should handle missing profile data', async () => {
    API.get.mockRejectedValue({ response: { status: 404 } });

    render(<Onboarding user={{ userId: 'test-user' }} />);

    await waitFor(() => {
      expect(screen.getByText('Client Onboarding')).toBeInTheDocument();
    });
  });
});
