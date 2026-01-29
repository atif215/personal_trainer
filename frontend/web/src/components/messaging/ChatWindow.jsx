/**
 * Chat Window Component
 * Real-time messaging interface
 */

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useChat } from '../../hooks/useChat';
import { apiCall } from '../../services/api';
import logger from '../../utils/logger';

export function ChatWindow({ recipientId, recipientName }) {
  const { user } = useAuth();
  const { messages, addMessage } = useChat();
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!messageText.trim()) return;

    setLoading(true);
    try {
      const result = await apiCall.messaging.sendMessage({
        recipient_id: recipientId,
        content: messageText,
      });

      if (result.status === 201) {
        addMessage({
          chatId: recipientId,
          sender_id: user.id,
          sender_name: user.first_name,
          content: messageText,
          timestamp: new Date(),
        });
        setMessageText('');
        logger.success('Message sent');
      }
    } catch (error) {
      logger.error(`Failed to send message: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Filter messages for this chat
  const chatMessages = messages.filter((m) => m.chatId === recipientId || m.sender_id === recipientId);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '500px',
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px',
          borderBottom: '1px solid #eee',
          background: '#f9f9f9',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <h3 style={{ margin: 0 }}>💬 {recipientName}</h3>
        <span style={{ fontSize: '12px', color: '#999' }}>Online</span>
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        {chatMessages.length > 0 ? (
          chatMessages.map((msg) => (
            <div
              key={msg.id}
              style={{
                alignSelf: msg.sender_id === user.id ? 'flex-end' : 'flex-start',
                maxWidth: '70%',
              }}
            >
              <div
                style={{
                  background: msg.sender_id === user.id ? '#667eea' : '#f0f0f0',
                  color: msg.sender_id === user.id ? 'white' : '#333',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  wordWrap: 'break-word',
                  fontSize: '14px',
                }}
              >
                {msg.content}
              </div>
              <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#999' }}>
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', color: '#999', marginTop: 'auto', marginBottom: 'auto' }}>
            <p>No messages yet. Start the conversation!</p>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div
        style={{
          padding: '16px',
          borderTop: '1px solid #eee',
          display: 'flex',
          gap: '8px',
        }}
      >
        <input
          type="text"
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder="Type a message..."
          disabled={loading}
          style={{
            flex: 1,
            padding: '10px 14px',
            border: '1px solid #ddd',
            borderRadius: '6px',
            fontSize: '14px',
            boxSizing: 'border-box',
          }}
        />
        <button
          onClick={handleSendMessage}
          disabled={loading || !messageText.trim()}
          style={{
            background: '#667eea',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '6px',
            cursor: loading ? 'wait' : 'pointer',
            fontWeight: '600',
            opacity: loading || !messageText.trim() ? 0.6 : 1,
          }}
        >
          {loading ? '⏳' : '📤'}
        </button>
      </div>
    </div>
  );
}
