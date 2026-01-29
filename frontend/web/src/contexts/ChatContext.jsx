/**
 * Chat Context
 * Global state for messaging
 */

import React, { createContext, useState, useCallback } from 'react';
import logger from '../utils/logger';

export const ChatContext = createContext();

export function ChatProvider({ children }) {
  const [messages, setMessages] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [unreadChats, setUnreadChats] = useState({});

  // Add message
  const addMessage = useCallback((message) => {
    const newMessage = {
      id: Date.now(),
      timestamp: new Date(),
      ...message,
    };
    setMessages((prev) => [...prev, newMessage]);
    logger.info(`Message added to chat ${message.chatId}`);
  }, []);

  // Load chat history
  const loadChatHistory = useCallback((chatId) => {
    setActiveChat(chatId);
    // Mark messages as read
    setUnreadChats((prev) => ({
      ...prev,
      [chatId]: 0,
    }));
  }, []);

  // Mark chat as read
  const markChatAsRead = useCallback((chatId) => {
    setUnreadChats((prev) => ({
      ...prev,
      [chatId]: 0,
    }));
  }, []);

  // Get unread count
  const getTotalUnread = useCallback(() => {
    return Object.values(unreadChats).reduce((sum, count) => sum + count, 0);
  }, [unreadChats]);

  return (
    <ChatContext.Provider
      value={{
        messages,
        activeChat,
        unreadChats,
        addMessage,
        loadChatHistory,
        markChatAsRead,
        getTotalUnread,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
