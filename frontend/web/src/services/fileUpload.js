import axios from 'axios';

/**
 * File Upload Utility
 * Handles file uploads for medical waivers and progress photos
 */

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const ALLOWED_TYPES = {
  waiver: ['application/pdf', 'image/jpeg', 'image/png'],
  photo: ['image/jpeg', 'image/png', 'image/jpg'],
};

/**
 * Upload medical waiver file
 * @param {File} file - File object from input
 * @param {string} token - JWT token for authentication
 * @returns {Promise} Upload response
 */
export const uploadMedicalWaiver = async (file, token) => {
  validateFile(file, ALLOWED_TYPES.waiver);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('file_name', file.name);
  formData.append('file_type', file.type);

  return axios.post('/api/onboarding/medical-waiver', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      Authorization: `Bearer ${token}`,
    },
  });
};

/**
 * Upload progress photo
 * @param {File} file - File object from input
 * @param {string} token - JWT token for authentication
 * @returns {Promise} Upload response
 */
export const uploadProgressPhoto = async (file, token) => {
  validateFile(file, ALLOWED_TYPES.photo);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('file_name', file.name);
  formData.append('file_type', file.type);

  return axios.post('/api/onboarding/progress-photo', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      Authorization: `Bearer ${token}`,
    },
  });
};

/**
 * Validate file before upload
 * @param {File} file - File to validate
 * @param {Array} allowedTypes - Allowed MIME types
 * @throws {Error} If validation fails
 */
const validateFile = (file, allowedTypes) => {
  if (!file) {
    throw new Error('No file selected');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`);
  }

  if (!allowedTypes.includes(file.type)) {
    throw new Error(`Invalid file type. Allowed: ${allowedTypes.join(', ')}`);
  }
};

/**
 * Get file upload progress
 * @param {ProgressEvent} event - Upload progress event
 * @returns {number} Progress percentage
 */
export const getUploadProgress = (event) => {
  if (event.lengthComputable) {
    return (event.loaded / event.total) * 100;
  }
  return 0;
};

/**
 * Format file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Get file extension
 * @param {string} fileName - File name
 * @returns {string} File extension
 */
export const getFileExtension = (fileName) => {
  return fileName.split('.').pop().toLowerCase();
};

/**
 * Check if file is image
 * @param {File} file - File to check
 * @returns {boolean} True if file is image
 */
export const isImage = (file) => {
  return ALLOWED_TYPES.photo.includes(file.type);
};

/**
 * Check if file is PDF
 * @param {File} file - File to check
 * @returns {boolean} True if file is PDF
 */
export const isPDF = (file) => {
  return file.type === 'application/pdf';
};

export default {
  uploadMedicalWaiver,
  uploadProgressPhoto,
  getUploadProgress,
  formatFileSize,
  getFileExtension,
  isImage,
  isPDF,
};
