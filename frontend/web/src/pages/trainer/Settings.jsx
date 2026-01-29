/**
 * Trainer Settings Page
 * Profile and account settings for trainers
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useApi } from '../../hooks/useApi';
import { apiCall } from '../../services/api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import logger from '../../utils/logger';

export function TrainerSettingsPage() {
  const { user } = useAuth();
  const { data: settings, loading, execute: fetchSettings } = useApi(apiCall.trainer.getSettings);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    bio: user?.bio || '',
    specialties: user?.specialties || '',
    hourly_rate: user?.hourly_rate || '',
    availability: user?.availability || '',
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    const result = await apiCall.trainer.updateSettings(formData);
    if (result.status === 200) {
      logger.success('Settings updated successfully');
      setIsEditing(false);
      fetchSettings();
    }
  };

  if (loading) return <LoadingSpinner message="Loading settings..." />;

  return (
    <div style={{ padding: '30px', maxWidth: '800px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1 style={{ margin: 0 }}>⚙️ Settings</h1>
        <button
          onClick={() => setIsEditing(!isEditing)}
          style={{
            background: isEditing ? '#ff6b6b' : '#667eea',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '6px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          {isEditing ? '✕ Cancel' : '✏️ Edit'}
        </button>
      </div>

      {/* Profile Settings */}
      <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '20px' }}>
        <h2 style={{ margin: '0 0 20px 0' }}>Profile Information</h2>
        <div style={{ display: 'grid', gap: '15px', marginBottom: '20px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#333' }}>
              Bio
            </label>
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              disabled={!isEditing}
              rows="4"
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                backgroundColor: isEditing ? 'white' : '#f5f5f5',
                cursor: isEditing ? 'text' : 'default',
                boxSizing: 'border-box',
                fontFamily: 'inherit',
              }}
              placeholder="Tell clients about your experience and expertise..."
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#333' }}>
              Specialties
            </label>
            <input
              type="text"
              name="specialties"
              value={formData.specialties}
              onChange={handleChange}
              disabled={!isEditing}
              placeholder="e.g., Weight Loss, Strength Training, Yoga"
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                backgroundColor: isEditing ? 'white' : '#f5f5f5',
                cursor: isEditing ? 'text' : 'default',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#333' }}>
                Hourly Rate (£)
              </label>
              <input
                type="number"
                name="hourly_rate"
                value={formData.hourly_rate}
                onChange={handleChange}
                disabled={!isEditing}
                step="0.01"
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  backgroundColor: isEditing ? 'white' : '#f5f5f5',
                  cursor: isEditing ? 'text' : 'default',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#333' }}>
                Availability
              </label>
              <select
                name="availability"
                value={formData.availability}
                onChange={handleChange}
                disabled={!isEditing}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  backgroundColor: isEditing ? 'white' : '#f5f5f5',
                  cursor: isEditing ? 'pointer' : 'default',
                  boxSizing: 'border-box',
                }}
              >
                <option value="">Select...</option>
                <option value="available">Available</option>
                <option value="limited">Limited</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>
          </div>
        </div>

        {isEditing && (
          <button
            onClick={handleSave}
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              padding: '12px',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '16px',
            }}
          >
            ✓ Save Changes
          </button>
        )}
      </div>

      {/* Notifications Settings */}
      <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <h2 style={{ margin: '0 0 20px 0' }}>Notifications</h2>
        <div style={{ display: 'grid', gap: '12px' }}>
          {[
            { label: 'Email notifications for new bookings', enabled: true },
            { label: 'SMS reminders for upcoming sessions', enabled: true },
            { label: 'Weekly performance summary', enabled: false },
            { label: 'Client feedback alerts', enabled: true },
          ].map((notif, idx) => (
            <label key={idx} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="checkbox"
                defaultChecked={notif.enabled}
                style={{ marginRight: '12px', width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <span style={{ fontSize: '14px', color: '#333' }}>{notif.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
