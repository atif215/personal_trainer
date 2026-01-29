import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const NotificationCenter = ({ isOpen, onClose }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all'); // all, unread, achievement, milestone, habit
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const wsRef = useRef(null);

  const LIMIT = 15;
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

  // Fetch notifications
  const fetchNotifications = async (pageNum = 1, filterType = filter) => {
    try {
      setLoading(true);
      const offset = (pageNum - 1) * LIMIT;
      
      const params = {
        limit: LIMIT,
        offset: offset,
      };

      if (filterType !== 'all') {
        params.type = filterType;
      }

      const response = await axios.get(`${API_BASE_URL}/notifications`, {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      const newNotifications = response.data.notifications || [];
      
      if (pageNum === 1) {
        setNotifications(newNotifications);
      } else {
        setNotifications([...notifications, ...newNotifications]);
      }

      setHasMore(newNotifications.length === LIMIT);
      setPage(pageNum);
      
      // Calculate unread count
      const unread = newNotifications.filter(n => !n.is_read).length;
      setUnreadCount(unread);

    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Setup WebSocket for real-time updates
  useEffect(() => {
    if (!isOpen) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    
    wsRef.current = new WebSocket(wsUrl);

    wsRef.current.onopen = () => {
      console.log('WebSocket connected');
    };

    wsRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'notification') {
          // Add new notification to the top
          setNotifications(prev => [data, ...prev]);
          setUnreadCount(prev => prev + 1);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    };
  }, [isOpen]);

  // Initial fetch
  useEffect(() => {
    if (isOpen) {
      fetchNotifications(1, filter);
    }
  }, [isOpen, filter]);

  // Mark notification as read
  const handleMarkAsRead = async (notificationId) => {
    try {
      await axios.patch(
        `${API_BASE_URL}/notifications/${notificationId}/read`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, is_read: true } : n
        )
      );

      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Mark all as read
  const handleMarkAllAsRead = async () => {
    try {
      await axios.patch(
        `${API_BASE_URL}/notifications/read-all`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      setNotifications(prev =>
        prev.map(n => ({ ...n, is_read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  // Delete notification
  const handleDelete = async (notificationId) => {
    try {
      await axios.delete(
        `${API_BASE_URL}/notifications/${notificationId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      setNotifications(prev => prev.filter(n => n.id !== notificationId));
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  // Load more
  const handleLoadMore = () => {
    fetchNotifications(page + 1, filter);
  };

  // Get notification icon and color based on type
  const getNotificationStyle = (type) => {
    const styles = {
      achievement: {
        icon: '🏆',
        bgColor: 'bg-yellow-50',
        borderColor: 'border-l-4 border-yellow-400',
        textColor: 'text-yellow-700',
      },
      milestone: {
        icon: '🎯',
        bgColor: 'bg-blue-50',
        borderColor: 'border-l-4 border-blue-400',
        textColor: 'text-blue-700',
      },
      habit: {
        icon: '✅',
        bgColor: 'bg-green-50',
        borderColor: 'border-l-4 border-green-400',
        textColor: 'text-green-700',
      },
      reminder: {
        icon: '🔔',
        bgColor: 'bg-purple-50',
        borderColor: 'border-l-4 border-purple-400',
        textColor: 'text-purple-700',
      },
      default: {
        icon: '📢',
        bgColor: 'bg-gray-50',
        borderColor: 'border-l-4 border-gray-400',
        textColor: 'text-gray-700',
      },
    };
    return styles[type] || styles.default;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl rounded-l-lg z-50 flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold">Notifications</h2>
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-1 transition"
        >
          ✕
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b bg-gray-50">
        {['all', 'unread', 'achievement', 'milestone', 'habit', 'reminder'].map((f) => (
          <button
            key={f}
            onClick={() => {
              setFilter(f);
              setPage(1);
            }}
            className={`flex-1 px-3 py-3 text-sm font-medium capitalize transition ${
              filter === f
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            {f === 'unread' ? `Unread (${unreadCount})` : f}
          </button>
        ))}
      </div>

      {/* Action Bar */}
      {unreadCount > 0 && (
        <div className="px-4 py-2 bg-blue-50 border-b">
          <button
            onClick={handleMarkAllAsRead}
            className="text-sm text-blue-600 font-medium hover:text-blue-800 transition"
          >
            Mark all as read
          </button>
        </div>
      )}

      {/* Notifications List */}
      <div className="flex-1 overflow-y-auto">
        {loading && notifications.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-gray-500">
              <div className="animate-spin text-3xl mb-2">⟳</div>
              <p>Loading notifications...</p>
            </div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-gray-500">
              <p className="text-2xl mb-2">📭</p>
              <p>No notifications</p>
            </div>
          </div>
        ) : (
          <div className="divide-y">
            {notifications.map((notification) => {
              const style = getNotificationStyle(notification.type);
              return (
                <div
                  key={notification.id}
                  className={`${style.bgColor} ${style.borderColor} p-4 cursor-pointer transition hover:bg-opacity-75 ${
                    !notification.is_read ? 'bg-opacity-100' : 'bg-opacity-50'
                  }`}
                  onClick={() => {
                    if (!notification.is_read) {
                      handleMarkAsRead(notification.id);
                    }
                  }}
                >
                  <div className="flex gap-3">
                    <div className="text-2xl flex-shrink-0">{style.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1">
                          <p className={`font-semibold ${style.textColor} text-sm`}>
                            {notification.title}
                          </p>
                          <p className="text-gray-700 text-sm mt-1">
                            {notification.message}
                          </p>
                        </div>
                        {!notification.is_read && (
                          <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-1"></div>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        {formatDate(notification.created_at)}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 mt-3 pt-2 border-t border-gray-200">
                    {!notification.is_read && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkAsRead(notification.id);
                        }}
                        className="text-xs text-blue-600 font-medium hover:text-blue-800 transition"
                      >
                        Mark as read
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(notification.id);
                      }}
                      className="text-xs text-red-600 font-medium hover:text-red-800 transition ml-auto"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Load More */}
      {hasMore && (
        <div className="p-4 border-t">
          <button
            onClick={handleLoadMore}
            disabled={loading}
            className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 font-medium transition"
          >
            {loading ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
