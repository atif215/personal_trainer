/**
 * File Upload Service
 * Handle file uploads to backend
 */

import { apiCall } from './api';
import logger from '../utils/logger';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm'];
const ALLOWED_DOCUMENT_TYPES = ['application/pdf', 'application/msword'];

export const fileUploadService = {
  /**
   * Validate file
   */
  validateFile: (file, type = 'image') => {
    if (!file) {
      return { valid: false, error: 'No file selected' };
    }

    if (file.size > MAX_FILE_SIZE) {
      return { valid: false, error: 'File size exceeds 10MB limit' };
    }

    let allowedTypes = ALLOWED_IMAGE_TYPES;
    if (type === 'video') allowedTypes = ALLOWED_VIDEO_TYPES;
    if (type === 'document') allowedTypes = ALLOWED_DOCUMENT_TYPES;

    if (!allowedTypes.includes(file.type)) {
      return { valid: false, error: `Invalid file type for ${type}` };
    }

    return { valid: true };
  },

  /**
   * Upload profile picture
   */
  uploadProfilePicture: async (file, userId) => {
    try {
      const validation = fileUploadService.validateFile(file, 'image');
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('user_id', userId);
      formData.append('type', 'profile');

      const response = await apiCall.file.uploadImage(formData);
      logger.success('Profile picture uploaded successfully');
      return response;
    } catch (error) {
      logger.error(`Profile upload failed: ${error.message}`);
      throw error;
    }
  },

  /**
   * Upload program video
   */
  uploadProgramVideo: async (file, programId) => {
    try {
      const validation = fileUploadService.validateFile(file, 'video');
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('program_id', programId);
      formData.append('type', 'program');

      const response = await apiCall.file.uploadVideo(formData);
      logger.success('Video uploaded successfully');
      return response;
    } catch (error) {
      logger.error(`Video upload failed: ${error.message}`);
      throw error;
    }
  },

  /**
   * Upload progress photo
   */
  uploadProgressPhoto: async (file, clientId) => {
    try {
      const validation = fileUploadService.validateFile(file, 'image');
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('client_id', clientId);
      formData.append('type', 'progress');

      const response = await apiCall.file.uploadImage(formData);
      logger.success('Progress photo uploaded successfully');
      return response;
    } catch (error) {
      logger.error(`Progress photo upload failed: ${error.message}`);
      throw error;
    }
  },

  /**
   * Get file preview
   */
  getPreview: (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  /**
   * Format file size
   */
  formatFileSize: (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  },
};
