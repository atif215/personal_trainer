import React, { useState, useEffect } from 'react';
import API from '../services/api';
import OnboardingStep1 from './onboarding/OnboardingStep1';
import OnboardingStep2 from './onboarding/OnboardingStep2';
import OnboardingStep3 from './onboarding/OnboardingStep3';
import OnboardingStep4 from './onboarding/OnboardingStep4';
import OnboardingStep5 from './onboarding/OnboardingStep5';
import OnboardingStep6 from './onboarding/OnboardingStep6';

/**
 * Multi-Step Client Onboarding Form
 * Guides clients through health questionnaire, fitness goals, and emergency contacts
 */

const Onboarding = ({ user }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    health_questionnaire: {},
    injury_history: '',
    fitness_goals: '',
    experience_level: 'beginner',
    body_metrics: {},
    medical_waivers: [],
    emergency_contact: {},
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const totalSteps = 6;

  // Load existing profile data on mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const { data } = await API.get('/api/client/profile');
        if (data) {
          setFormData({
            health_questionnaire: data.health_questionnaire || {},
            injury_history: data.injury_history || '',
            fitness_goals: data.fitness_goals || '',
            experience_level: data.experience_level || 'beginner',
            body_metrics: data.body_metrics || {},
            medical_waivers: data.medical_waivers || [],
            emergency_contact: data.emergency_contact || {},
          });
        }
      } catch (err) {
        console.log('No existing profile');
      }
    };

    loadProfile();
  }, []);

  const updateFormData = (key, value) => {
    setFormData(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleNextStep = async () => {
    setError('');
    setSuccess(false);

    // Save current step data before moving to next
    try {
      setLoading(true);

      if (currentStep === 1) {
        await API.post('/api/onboarding/health-questionnaire', {
          health_questionnaire: formData.health_questionnaire,
        });
      } else if (currentStep === 2) {
        await API.post('/api/onboarding/injury-history', {
          injury_history: formData.injury_history,
        });
      } else if (currentStep === 3) {
        await API.post('/api/onboarding/fitness-goals', {
          fitness_goals: formData.fitness_goals,
          experience_level: formData.experience_level,
        });
      } else if (currentStep === 4) {
        await API.post('/api/onboarding/body-metrics', {
          body_metrics: formData.body_metrics,
        });
      } else if (currentStep === 5) {
        await API.post('/api/onboarding/emergency-contact', {
          emergency_contact: formData.emergency_contact,
        });
      }

      setSuccess(true);

      if (currentStep < totalSteps) {
        setCurrentStep(currentStep + 1);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setError('');
      setSuccess(false);
    }
  };

  const handleSubmit = async () => {
    setError('');
    try {
      setLoading(true);

      // Final submission
      if (currentStep === 6) {
        // Verify all data is complete
        const allValid =
          Object.keys(formData.health_questionnaire).length > 0 &&
          formData.emergency_contact.name;

        if (!allValid) {
          setError('Please complete all required fields');
          return;
        }

        setSuccess(true);
        // In production, redirect to dashboard
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1500);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      title: 'Health Questionnaire',
      description: 'Help us understand your health history',
      component: (
        <OnboardingStep1
          data={formData.health_questionnaire}
          onChange={(data) => updateFormData('health_questionnaire', data)}
        />
      ),
    },
    {
      title: 'Injury History',
      description: 'Tell us about any past or current injuries',
      component: (
        <OnboardingStep2
          data={formData.injury_history}
          onChange={(data) => updateFormData('injury_history', data)}
        />
      ),
    },
    {
      title: 'Fitness Goals',
      description: 'What do you want to achieve?',
      component: (
        <OnboardingStep3
          data={formData.fitness_goals}
          experience={formData.experience_level}
          onChange={(data) => updateFormData('fitness_goals', data)}
          onExperienceChange={(exp) => updateFormData('experience_level', exp)}
        />
      ),
    },
    {
      title: 'Body Metrics',
      description: 'Current measurements for progress tracking',
      component: (
        <OnboardingStep4
          data={formData.body_metrics}
          onChange={(data) => updateFormData('body_metrics', data)}
        />
      ),
    },
    {
      title: 'Medical Waiver',
      description: 'Please review and sign the medical waiver',
      component: (
        <OnboardingStep5
          onFileUpload={(file) => updateFormData('medical_waivers', [file])}
        />
      ),
    },
    {
      title: 'Emergency Contact',
      description: 'In case of emergency, who should we contact?',
      component: (
        <OnboardingStep6
          data={formData.emergency_contact}
          onChange={(data) => updateFormData('emergency_contact', data)}
        />
      ),
    },
  ];

  const currentStepData = steps[currentStep - 1];
  const isLastStep = currentStep === totalSteps;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between mb-2">
            <h1 className="text-3xl font-bold text-gray-800">Client Onboarding</h1>
            <span className="text-gray-600">Step {currentStep} of {totalSteps}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-6 gap-2 mb-8">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i + 1}
              className={`p-2 rounded text-center font-semibold text-sm ${
                i + 1 <= currentStep
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {i + 1}
            </div>
          ))}
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-lg shadow-xl p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {currentStepData.title}
          </h2>
          <p className="text-gray-600 mb-6">{currentStepData.description}</p>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
              ✓ Step completed successfully
            </div>
          )}

          {/* Form Component */}
          <div className="mb-8">{currentStepData.component}</div>

          {/* Navigation Buttons */}
          <div className="flex justify-between gap-4">
            <button
              onClick={handlePreviousStep}
              disabled={currentStep === 1 || loading}
              className={`px-6 py-2 rounded font-semibold ${
                currentStep === 1 || loading
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-gray-500 text-white hover:bg-gray-600'
              }`}
            >
              ← Previous
            </button>

            <button
              onClick={isLastStep ? handleSubmit : handleNextStep}
              disabled={loading}
              className={`px-6 py-2 rounded font-semibold text-white ${
                loading
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {loading ? 'Saving...' : isLastStep ? 'Complete' : 'Next →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
