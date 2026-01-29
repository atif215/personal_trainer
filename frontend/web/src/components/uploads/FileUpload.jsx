/**
 * File Upload Component
 * Reusable file upload with preview
 */

import React, { useState, useRef } from 'react';
import { fileUploadService } from '../../services/fileService';
import logger from '../../utils/logger';

export function FileUpload({ onUpload, type = 'image', label = 'Upload File' }) {
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setLoading(true);

    try {
      // Validate
      const validation = fileUploadService.validateFile(file, type);
      if (!validation.valid) {
        setError(validation.error);
        setLoading(false);
        return;
      }

      // Get preview
      if (type === 'image') {
        const preview = await fileUploadService.getPreview(file);
        setPreview(preview);
      }

      // Call parent handler
      if (onUpload) {
        await onUpload(file);
      }

      logger.success('File selected successfully');
    } catch (err) {
      setError(err.message);
      logger.error(`File selection error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileSelect}
        accept={type === 'image' ? 'image/*' : type === 'video' ? 'video/*' : '*'}
        style={{ display: 'none' }}
        disabled={loading}
      />

      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={loading}
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          border: 'none',
          padding: '10px 20px',
          borderRadius: '6px',
          cursor: loading ? 'wait' : 'pointer',
          fontWeight: '600',
          fontSize: '14px',
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? '⏳ Uploading...' : `📁 ${label}`}
      </button>

      {error && (
        <div
          style={{
            marginTop: '10px',
            padding: '10px 12px',
            background: '#fee',
            color: '#c33',
            borderRadius: '6px',
            fontSize: '12px',
          }}
        >
          ❌ {error}
        </div>
      )}

      {preview && type === 'image' && (
        <div style={{ marginTop: '10px' }}>
          <img
            src={preview}
            alt="Preview"
            style={{
              maxWidth: '200px',
              maxHeight: '200px',
              borderRadius: '6px',
              border: '1px solid #ddd',
            }}
          />
        </div>
      )}
    </div>
  );
}
