import React, { useState } from 'react';

/**
 * Step 4: Body Metrics
 * Collects current body measurements for progress tracking
 */

const OnboardingStep4 = ({ data, onChange }) => {
  const [metrics, setMetrics] = useState(data || {});

  const handleChange = (key, value) => {
    const updated = { ...metrics, [key]: value };
    setMetrics(updated);
    onChange(updated);
  };

  const fields = [
    { key: 'weight', label: 'Weight (lbs)', type: 'number', placeholder: '170' },
    { key: 'height', label: 'Height (inches)', type: 'number', placeholder: '70' },
    { key: 'chest', label: 'Chest (inches)', type: 'number', placeholder: '38' },
    { key: 'waist', label: 'Waist (inches)', type: 'number', placeholder: '32' },
    { key: 'hips', label: 'Hips (inches)', type: 'number', placeholder: '40' },
    { key: 'thigh', label: 'Thigh (inches)', type: 'number', placeholder: '22' },
    { key: 'arm', label: 'Arm (inches)', type: 'number', placeholder: '14' },
    { key: 'body_fat', label: 'Body Fat % (optional)', type: 'number', placeholder: '20' },
  ];

  return (
    <div className="space-y-4">
      <p className="text-gray-600 mb-6">
        Current measurements help us track your progress. All fields are optional but recommended.
      </p>

      <div className="grid grid-cols-2 gap-4">
        {fields.map((field) => (
          <div key={field.key}>
            <label className="block text-gray-700 font-semibold mb-1 text-sm">
              {field.label}
            </label>
            <input
              type={field.type}
              value={metrics[field.key] || ''}
              onChange={(e) => handleChange(field.key, e.target.value)}
              placeholder={field.placeholder}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
        ))}
      </div>

      <div className="bg-purple-50 border-l-4 border-purple-600 p-4 mt-6">
        <h4 className="font-semibold text-purple-900 mb-2">📏 How to Measure:</h4>
        <ul className="text-sm text-purple-800 space-y-1">
          <li>• <strong>Chest:</strong> Measure around the fullest part of your chest</li>
          <li>• <strong>Waist:</strong> Measure at your narrowest point</li>
          <li>• <strong>Hips:</strong> Measure at the fullest part of your hips</li>
          <li>• <strong>Arm:</strong> Measure around your bicep when flexed</li>
        </ul>
      </div>
    </div>
  );
};

export default OnboardingStep4;
