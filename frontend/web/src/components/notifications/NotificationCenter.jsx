/**
 * Notification Center Component
 * Displays notifications in dropdown/panel
 */

import React, { useState } from 'react';
import { useNotification } from '../../hooks/useNotification';
import logger from '../../utils/logger';

export function NotificationCenter() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } =
    useNotification();
  const [isOpen, setIsOpen] = useState(false);

  const getNotificationColor = (type) => {
    switch (type) {
      case 'success':
        return '#28a745';
      case 'warning':
        return '#ff9800';
      case 'error':
        return '#dc3545';
      case 'info':
        return '#667eea';
      default:
        return '#667eea';
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      {/* Bell Icon */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'relative',
          background: 'transparent',
          border: 'none',
          fontSize: '20px',
          cursor: 'pointer',
          padding: '8px',
        }}
      >
        🔔
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '0',
              right: '0',
              background: '#dc3545',
              color: 'white',
              borderRadius: '50%',
              width: '22px',
              height: '22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: 'bold',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            right: '0',
            background: 'white',
            borderRadius: '12px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
            width: '380px',
            maxHeight: '500px',
            overflow: 'auto',
            zIndex: 1000,
            marginTop: '8px',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '16px',
              borderBottom: '1px solid #eee',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#f9f9f9',
              borderRadius: '12px 12px 0 0',
            }}
          >
            <h3 style={{ margin: '0', fontSize: '16px', fontWeight: '600' }}>
              Notifications
            </h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#667eea',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '600',
                  padding: '4px 8px',
                }}
              >
                Mark all read
              </button>
            )}
          </div>

          {/* Notifications List */}
          {notifications.length > 0 ? (
            <div>
              {notifications.slice(0, 10).map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => !notif.read && markAsRead(notif.id)}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid #f0f0f0',
                    background: notif.read ? 'white' : '#f5f9ff',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = notif.read ? '#f9f9f9' : '#e7f3ff';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = notif.read ? 'white' : '#f5f9ff';
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '12px',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: getNotificationColor(notif.type),
                          }}
                        />
                        <p style={{ margin: '0 0 4px 0', fontWeight: '600', fontSize: '14px' }}>
                          {notif.title}
                        </p>
                      </div>
                      <p
                        style={{
                          margin: '0 0 6px 0',
                          fontSize: '12px',
                          color: '#666',
                          lineHeight: '1.4',
                        }}
                      >
                        {notif.message}
                      </p>
                      <p style={{ margin: '0', fontSize: '11px', color: '#999' }}>
                        {new Date(notif.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(notif.id);
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#999',
                        cursor: 'pointer',
                        fontSize: '16px',
                        padding: '4px 8px',
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                padding: '32px 16px',
                textAlign: 'center',
                color: '#999',
              }}
            >
              <p style={{ margin: 0, fontSize: '14px' }}>📭 No notifications</p>
            </div>
          )}

          {/* Footer */}
          {notifications.length > 0 && (
            <div
              style={{
                padding: '12px 16px',
                textAlign: 'center',
                borderTop: '1px solid #eee',
                background: '#f9f9f9',
              }}
            >
              <button
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#667eea',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '600',
                  padding: '4px 8px',
                }}
                onClick={() => {
                  // Navigate to notification history or clear all
                }}
              >
                View all notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
