import React, { useState } from 'react';

/**
 * Step 5: Medical Waiver
 * File upload for medical waiver (PDF)
 */

const OnboardingStep5 = ({ onFileUpload }) => {
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setError('');
    setSuccess(false);

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a PDF or image file (JPEG/PNG)');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB');
      return;
    }

    try {
      setUploading(true);
      setFileName(file.name);

      // In production, upload to backend with FormData
      // For demo, create file metadata object
      const fileData = {
        name: file.name,
        type: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      };

      onFileUpload(fileData);
      setSuccess(true);
      setFileName(file.name);
    } catch (err) {
      setError('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-yellow-50 border-l-4 border-yellow-600 p-4">
        <h4 className="font-semibold text-yellow-900 mb-2">⚠️ Important:</h4>
        <p className="text-sm text-yellow-800">
          You must sign and upload the medical waiver before beginning training. This helps us understand any
          health considerations and protects both parties.
        </p>
      </div>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition">
        <div className="mb-4">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            stroke="currentColor"
            fill="none"
            viewBox="0 0 48 48"
          >
            <path
              d="M28 8H12a4 4 0 00-4 4v20a4 4 0 004 4h24a4 4 0 004-4V20m-6-12l6 6m0 0v14m0-14l-6 6"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <label className="cursor-pointer">
          <p className="text-lg font-semibold text-gray-700 mb-2">
            Click to upload or drag and drop
          </p>
          <p className="text-sm text-gray-600 mb-4">PDF or image (JPEG, PNG) up to 10MB</p>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden"
          />
          <button
            type="button"
            onClick={(e) => e.currentTarget.previousElementSibling.click()}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            disabled={uploading}
          >
            {uploading ? 'Uploading...' : 'Choose File'}
          </button>
        </label>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {success && fileName && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
          ✓ File uploaded: <strong>{fileName}</strong>
        </div>
      )}

      <div className="bg-blue-50 border-l-4 border-blue-600 p-4">
        <h4 className="font-semibold text-blue-900 mb-2">📄 What to upload:</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Signed medical waiver form (provided by trainer)</li>
          <li>• Scan or photograph of signed document</li>
          <li>• Must be clear and legible</li>
          <li>• File will be securely stored</li>
        </ul>
      </div>
    </div>
  );
};

export default OnboardingStep5;
