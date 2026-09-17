import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

export function useSocket(room, username) {
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [roomUsers, setRoomUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!room || !username) return;

    const socketUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const socket = io(socketUrl, { transports: ['websocket', 'polling'], autoConnect: true });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('join_room', { room, user: username });
    });

    socket.on('disconnect', () => setIsConnected(false));

    socket.on('chat_history', (history) => setMessages(history || []));

    socket.on('receive_message', (msg) => {
      setMessages((prev) => [...prev, msg]);
      if (msg.sender !== username) {
        socket.emit('mark_read', { room, user: username });
      }
    });

    socket.on('room_users', (users) => setRoomUsers(users || []));

    socket.on('user_typing', ({ user, isTyping }) => {
      setTypingUsers((prev) => {
        if (isTyping) return prev.includes(user) ? prev : [...prev, user];
        return prev.filter((u) => u !== user);
      });
    });

    socket.on('messages_read', () => {
      setMessages((prev) => prev.map((m) => (m.status !== 'read' ? { ...m, status: 'read' } : m)));
    });

    // Soft delete: mark message as deleted instead of removing
    socket.on('message_deleted', ({ messageId, deletedBy }) => {
      setMessages((prev) => prev.map((m) =>
        m.id === messageId ? { ...m, isDeleted: true, deletedBy } : m
      ));
    });

    // Star toggle
    socket.on('message_starred', ({ messageId, starredBy, starred }) => {
      setMessages((prev) => prev.map((m) =>
        m.id === messageId ? { ...m, isStarred: starred, starredBy: starred ? starredBy : null } : m
      ));
    });

    return () => { socket.disconnect(); };
  }, [room, username]);

  const sendMessage = useCallback((msgData) => {
    if (!socketRef.current || !room || !username) return;
    socketRef.current.emit('send_message', { room, sender: username, ...msgData });
  }, [room, username]);

  const sendTyping = useCallback((isTyping) => {
    if (!socketRef.current || !room || !username) return;
    socketRef.current.emit(isTyping ? 'typing_start' : 'typing_stop', { room, user: username });
  }, [room, username]);

  const markRead = useCallback(() => {
    if (!socketRef.current || !room || !username) return;
    socketRef.current.emit('mark_read', { room, user: username });
  }, [room, username]);

  const deleteMessage = useCallback((messageId) => {
    if (!socketRef.current || !room) return;
    socketRef.current.emit('delete_message', { room, messageId, user: username });
  }, [room, username]);

  const toggleStar = useCallback((messageId, starred) => {
    if (!socketRef.current || !room) return;
    socketRef.current.emit('toggle_star', { room, messageId, user: username, starred });
  }, [room, username]);

  return { isConnected, messages, roomUsers, typingUsers, sendMessage, sendTyping, markRead, deleteMessage, toggleStar };
}
