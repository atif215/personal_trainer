import React, { useState } from 'react';

/**
 * Step 2: Injury History
 * Documents past and current injuries
 */

const OnboardingStep2 = ({ data, onChange }) => {
  const [injury_history, setInjuryHistory] = useState(data || '');

  const handleChange = (value) => {
    setInjuryHistory(value);
    onChange(value);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-gray-700 font-semibold mb-2">
          Past Injuries
        </label>
        <p className="text-gray-600 text-sm mb-2">
          Please describe any injuries you've had (fractures, sprains, surgeries, etc.)
        </p>
        <textarea
          value={injury_history}
          onChange={(e) => handleChange(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
          rows="6"
          placeholder="Example: Fractured left ankle in 2019, fully recovered. Chronic knee pain from sports."
          required
        />
      </div>

      <div className="bg-blue-50 border-l-4 border-blue-600 p-4">
        <h4 className="font-semibold text-blue-900 mb-2">📌 Tip:</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Include the type of injury and when it occurred</li>
          <li>• Mention any ongoing pain or limitations</li>
          <li>• Include relevant surgeries or medical procedures</li>
        </ul>
      </div>
    </div>
  );
};

export default OnboardingStep2;
