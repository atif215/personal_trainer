import React, { useState } from 'react';

/**
 * Step 3: Fitness Goals
 * Defines client goals and experience level
 */

const OnboardingStep3 = ({ data, experience, onChange, onExperienceChange }) => {
  const [goals, setGoals] = useState(data || '');

  const handleGoalsChange = (value) => {
    setGoals(value);
    onChange(value);
  };

  const experienceLevels = [
    { value: 'beginner', label: 'Beginner - Little to no gym experience' },
    { value: 'intermediate', label: 'Intermediate - Regular workout routine' },
    { value: 'advanced', label: 'Advanced - Competitive/elite level' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-gray-700 font-semibold mb-3">
          Experience Level
        </label>
        <div className="space-y-2">
          {experienceLevels.map((level) => (
            <label key={level.value} className="flex items-center">
              <input
                type="radio"
                name="experience_level"
                value={level.value}
                checked={experience === level.value}
                onChange={(e) => onExperienceChange(e.target.value)}
                className="mr-3 w-4 h-4"
              />
              <span className="text-gray-700">{level.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-gray-700 font-semibold mb-2">
          What are your fitness goals?
        </label>
        <p className="text-gray-600 text-sm mb-2">
          Tell us what you want to achieve (weight loss, muscle gain, endurance, etc.)
        </p>
        <textarea
          value={goals}
          onChange={(e) => handleGoalsChange(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
          rows="5"
          placeholder="Example: I want to lose 20 lbs and build muscle. I'd like to be able to run a 5K without stopping."
          required
        />
      </div>

      <div className="bg-green-50 border-l-4 border-green-600 p-4">
        <h4 className="font-semibold text-green-900 mb-2">🎯 Goal Setting Tips:</h4>
        <ul className="text-sm text-green-800 space-y-1">
          <li>• Be specific about what you want to achieve</li>
          <li>• Include a timeline if possible</li>
          <li>• Mention any constraints or preferences</li>
          <li>• Share what motivates you</li>
        </ul>
      </div>
    </div>
  );
};

export default OnboardingStep3;
