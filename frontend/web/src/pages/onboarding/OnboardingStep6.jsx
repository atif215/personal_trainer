import React, { useState } from 'react';

/**
 * Step 6: Emergency Contact
 * Collects emergency contact information
 */

const OnboardingStep6 = ({ data, onChange }) => {
  const [contact, setContact] = useState(data || {});

  const handleChange = (key, value) => {
    const updated = { ...contact, [key]: value };
    setContact(updated);
    onChange(updated);
  };

  const relationships = ['Spouse', 'Parent', 'Sibling', 'Friend', 'Relative', 'Other'];

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-gray-700 font-semibold mb-2">
          Full Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={contact.name || ''}
          onChange={(e) => handleChange('name', e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
          placeholder="John Doe"
          required
        />
      </div>

      <div>
        <label className="block text-gray-700 font-semibold mb-2">
          Phone Number <span className="text-red-500">*</span>
        </label>
        <input
          type="tel"
          value={contact.phone || ''}
          onChange={(e) => handleChange('phone', e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
          placeholder="(555) 123-4567"
          pattern="[0-9\-\(\)\s]+"
          required
        />
      </div>

      <div>
        <label className="block text-gray-700 font-semibold mb-2">
          Relationship <span className="text-red-500">*</span>
        </label>
        <select
          value={contact.relationship || ''}
          onChange={(e) => handleChange('relationship', e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
          required
        >
          <option value="">Select relationship</option>
          {relationships.map((rel) => (
            <option key={rel} value={rel}>
              {rel}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-gray-700 font-semibold mb-2">
          Email Address (optional)
        </label>
        <input
          type="email"
          value={contact.email || ''}
          onChange={(e) => handleChange('email', e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
          placeholder="john@example.com"
        />
      </div>

      <div>
        <label className="block text-gray-700 font-semibold mb-2">
          Address (optional)
        </label>
        <input
          type="text"
          value={contact.address || ''}
          onChange={(e) => handleChange('address', e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-blue-600"
          placeholder="123 Main St, City, State 12345"
        />
      </div>

      <div className="bg-green-50 border-l-4 border-green-600 p-4 mt-6">
        <h4 className="font-semibold text-green-900 mb-2">👥 About Emergency Contacts:</h4>
        <ul className="text-sm text-green-800 space-y-1">
          <li>• Choose someone who will be available during training hours</li>
          <li>• We'll only contact them in case of medical emergency</li>
          <li>• Ensure the contact information is current</li>
          <li>• Preferably someone familiar with your medical history</li>
        </ul>
      </div>

      <div className="bg-red-50 border-l-4 border-red-600 p-4">
        <p className="text-sm text-red-800">
          <strong>Note:</strong> This information is kept strictly confidential and only used in emergencies.
        </p>
      </div>
    </div>
  );
};

export default OnboardingStep6;
