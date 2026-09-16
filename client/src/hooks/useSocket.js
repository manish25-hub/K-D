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

    // Connect to Socket.IO backend via Vite proxy
    const socket = io({
      transports: ['websocket', 'polling'],
      autoConnect: true
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('join_room', { room, user: username });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    // Existing chat history on initial join
    socket.on('chat_history', (history) => {
      setMessages(history || []);
    });

    // Real-time incoming message
    socket.on('receive_message', (msg) => {
      setMessages((prev) => [...prev, msg]);

      // If we received a message from someone else in this room, automatically send mark_read
      if (msg.sender !== username) {
        socket.emit('mark_read', { room, user: username });
      }
    });

    // Active room participants
    socket.on('room_users', (users) => {
      setRoomUsers(users || []);
    });

    // Typing notifications
    socket.on('user_typing', ({ user, isTyping }) => {
      setTypingUsers((prev) => {
        if (isTyping) {
          if (!prev.includes(user)) return [...prev, user];
          return prev;
        } else {
          return prev.filter((u) => u !== user);
        }
      });
    });

    // Messages marked as read (ticks turn blue)
    socket.on('messages_read', () => {
      setMessages((prev) =>
        prev.map((m) => (m.status !== 'read' ? { ...m, status: 'read' } : m))
      );
    });

    // Message deleted
    socket.on('message_deleted', ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    });

    return () => {
      socket.disconnect();
    };
  }, [room, username]);

  const sendMessage = useCallback(
    (msgData) => {
      if (!socketRef.current || !room || !username) return;
      socketRef.current.emit('send_message', {
        room,
        sender: username,
        ...msgData
      });
    },
    [room, username]
  );

  const sendTyping = useCallback(
    (isTyping) => {
      if (!socketRef.current || !room || !username) return;
      if (isTyping) {
        socketRef.current.emit('typing_start', { room, user: username });
      } else {
        socketRef.current.emit('typing_stop', { room, user: username });
      }
    },
    [room, username]
  );

  const markRead = useCallback(() => {
    if (!socketRef.current || !room || !username) return;
    socketRef.current.emit('mark_read', { room, user: username });
  }, [room, username]);

  const deleteMessage = useCallback(
    (messageId) => {
      if (!socketRef.current || !room) return;
      socketRef.current.emit('delete_message', { room, messageId });
    },
    [room]
  );

  return {
    isConnected,
    messages,
    roomUsers,
    typingUsers,
    sendMessage,
    sendTyping,
    markRead,
    deleteMessage
  };
}
