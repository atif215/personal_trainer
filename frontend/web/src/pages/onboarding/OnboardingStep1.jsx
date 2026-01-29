import React, { useState } from 'react';

/**
 * Step 1: Health Questionnaire
 * Collects health history information
 */

const OnboardingStep1 = ({ data, onChange }) => {
  const [formData, setFormData] = useState(data || {});

  const questions = [
    { key: 'chronic_conditions', label: 'Do you have any chronic health conditions?' },
    { key: 'medications', label: 'Are you currently taking any medications?' },
    { key: 'allergies', label: 'Do you have any allergies?' },
    { key: 'surgeries', label: 'Have you had any major surgeries?' },
    { key: 'pregnancy', label: 'Are you pregnant or breastfeeding?' },
  ];

  const handleChange = (key, value) => {
    const updated = { ...formData, [key]: value };
    setFormData(updated);
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      {questions.map((q) => (
        <div key={q.key} className="border-b pb-4">
          <label className="block text-gray-700 font-semibold mb-2">{q.label}</label>
          <div className="flex gap-4">
            <label className="flex items-center">
              <input
                type="radio"
                name={q.key}
                value="yes"
                checked={formData[q.key] === 'yes'}
                onChange={(e) => handleChange(q.key, e.target.value)}
                className="mr-2"
              />
              Yes
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name={q.key}
                value="no"
                checked={formData[q.key] === 'no'}
                onChange={(e) => handleChange(q.key, e.target.value)}
                className="mr-2"
              />
              No
            </label>
          </div>
        </div>
      ))}

      <div className="border-b pb-4">
        <label className="block text-gray-700 font-semibold mb-2">Additional Notes</label>
        <textarea
          value={formData.notes || ''}
          onChange={(e) => handleChange('notes', e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
          rows="4"
          placeholder="Any additional health information we should know?"
        />
      </div>
    </div>
  );
};

export default OnboardingStep1;
