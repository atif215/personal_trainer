import React, { useState } from 'react';
import axios from 'axios';

const ContentUpload = ({ programId, onContentAdded, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    contentType: 'video',
    fileUrl: '',
    section: '',
    position: '',
  });
  const [files, setFiles] = useState([]);

  const contentTypes = [
    { value: 'video', label: '📹 Video' },
    { value: 'pdf', label: '📄 PDF Document' },
    { value: 'document', label: '📝 Document' },
    { value: 'image', label: '🖼️ Image' },
    { value: 'other', label: '📦 Other' },
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(selectedFiles);
    setError('');
  };

  const uploadFileToStorage = async (file) => {
    // This is a placeholder for actual file upload to S3/Cloudinary
    // In production, you'd use FormData and upload directly to cloud storage
    // For now, we'll return a mock URL
    return new Promise((resolve) => {
      // Simulate file upload delay
      setTimeout(() => {
        const mockUrl = `https://storage.example.com/${Date.now()}-${file.name}`;
        resolve(mockUrl);
      }, 1000);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Validate form
      if (!formData.title.trim()) {
        setError('Please enter a content title');
        setLoading(false);
        return;
      }

      if (!formData.fileUrl && files.length === 0) {
        setError('Please provide either a file URL or upload a file');
        setLoading(false);
        return;
      }

      let fileUrl = formData.fileUrl;

      // Upload file if provided
      if (files.length > 0) {
        fileUrl = await uploadFileToStorage(files[0]);
      }

      // Create content
      const response = await axios.post(
        '/api/content',
        {
          program_id: programId,
          title: formData.title,
          description: formData.description || null,
          content_type: formData.contentType,
          file_url: fileUrl,
          section: formData.section || null,
          position: formData.position ? parseInt(formData.position) : null,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      // Reset form
      setFormData({
        title: '',
        description: '',
        contentType: 'video',
        fileUrl: '',
        section: '',
        position: '',
      });
      setFiles([]);

      // Notify parent
      if (onContentAdded) {
        onContentAdded(response.data);
      }

      // Close modal if provided
      if (onClose) {
        onClose();
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          'Failed to upload content'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Upload Content</h2>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Content Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="e.g., Week 1: Introduction to Fitness"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Optional description of the content"
              rows="3"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Content Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Content Type *
            </label>
            <select
              name="contentType"
              value={formData.contentType}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {contentTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          {/* File Upload or URL */}
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              File Upload or URL *
            </label>

            {/* File Upload */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
              <input
                type="file"
                onChange={handleFileChange}
                className="w-full"
                accept="video/*,.pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
              />
              {files.length > 0 && (
                <p className="mt-2 text-sm text-gray-600">
                  Selected: {files[0].name}
                </p>
              )}
            </div>

            {/* Or */}
            <div className="flex items-center space-x-2">
              <div className="flex-1 border-t border-gray-300"></div>
              <span className="text-sm text-gray-500">OR</span>
              <div className="flex-1 border-t border-gray-300"></div>
            </div>

            {/* URL Input */}
            <input
              type="url"
              name="fileUrl"
              value={formData.fileUrl}
              onChange={handleInputChange}
              placeholder="https://example.com/video.mp4"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Section */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Section
            </label>
            <input
              type="text"
              name="section"
              value={formData.section}
              onChange={handleInputChange}
              placeholder="e.g., Week 1, Module A, Chapter 1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Position */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Position in Section
            </label>
            <input
              type="number"
              name="position"
              value={formData.position}
              onChange={handleInputChange}
              placeholder="Order within section (e.g., 1, 2, 3)"
              min="1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2 justify-end pt-4 border-t">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition"
            >
              {loading ? 'Uploading...' : 'Upload Content'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ContentUpload;
