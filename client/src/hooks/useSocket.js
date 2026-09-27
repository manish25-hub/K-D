import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

export function useSocket(room, username, options = {}) {
  const { onRoomDeleted, onForceLogout, onKnockRequest, onKnockApproved, onKnockRejected } = options;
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

    socket.on('disconnect', () => {
      setIsConnected(false);
      // Give socket a moment to reconnect before marking pending as error
      setTimeout(() => {
        if (!socketRef.current?.connected) {
          setMessages((prev) => prev.map((m) =>
            m.status === 'pending'
              ? { ...m, status: 'error', sendError: 'Connection lost. Tap to retry' }
              : m
          ));
        }
      }, 3500);
    });

    socket.on('chat_history', (history) => {
      const historyList = history || [];
      setMessages(historyList);

      if (Array.isArray(historyList) && historyList.length > 0) {
        // Confirm delivery for unconfirmed messages from others
        historyList.forEach((m) => {
          if (m && m.sender?.toLowerCase() !== username?.toLowerCase() && m.status === 'sent') {
            socket.emit('message_delivered', { room, messageId: m.id, sender: m.sender });
          }
        });

        // If recipient window/tab is visible, immediately mark messages as read so sender gets double blue ticks
        if (document.visibilityState === 'visible') {
          socket.emit('mark_read', { room, user: username });
        }
      }
    });

    socket.on('receive_message', (msg) => {
      setMessages((prev) => {
        const index = prev.findIndex((m) => m.id === msg.id);
        if (index !== -1) {
          const updated = [...prev];
          const currStatus = updated[index].status;
          // Keep delivered or read status if already reached
          const status = (currStatus === 'delivered' || currStatus === 'read') ? currStatus : (msg.status || 'sent');
          updated[index] = { ...updated[index], ...msg, status, sendError: null };
          return updated;
        }
        return [...prev, msg];
      });

      // Recipient side actions
      if (msg.sender?.toLowerCase() !== username?.toLowerCase()) {
        // Confirm delivery over active socket -> double grey ticks
        socket.emit('message_delivered', { room, messageId: msg.id, sender: msg.sender });

        // If recipient window/tab is visible, mark as read -> double blue ticks
        if (document.visibilityState === 'visible') {
          socket.emit('mark_read', { room, user: username });
        }
      }
    });

    // Double grey ticks: message reached recipient's active frontend
    socket.on('message_delivered', ({ messageId }) => {
      setMessages((prev) => prev.map((m) => {
        if (m.id === messageId && (m.status === 'sent' || m.status === 'pending')) {
          return { ...m, status: 'delivered' };
        }
        return m;
      }));
    });

    // Double blue ticks: recipient read the messages
    socket.on('messages_read', ({ room: readRoom, reader }) => {
      setMessages((prev) => prev.map((m) => {
        if (reader && m.sender?.toLowerCase() !== reader.toLowerCase() && m.status !== 'read') {
          return { ...m, status: 'read' };
        }
        return m;
      }));
    });

    socket.on('room_users', (users) => setRoomUsers(users || []));

    socket.on('user_typing', ({ user, isTyping }) => {
      setTypingUsers((prev) => {
        if (isTyping) return prev.includes(user) ? prev : [...prev, user];
        return prev.filter((u) => u !== user);
      });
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

    // Administrative real-time events
    socket.on('force_logout', ({ reason, message }) => {
      if (typeof onForceLogout === 'function') {
        onForceLogout(reason || message);
      }
    });

    socket.on('room_deleted', ({ room: deletedRoom, message }) => {
      if (deletedRoom === room) {
        setMessages([]);
        if (typeof onRoomDeleted === 'function') {
          onRoomDeleted(deletedRoom, message);
        }
      }
    });

    socket.on('messages_purged', ({ days, cutoffTimestamp, room: targetRoom }) => {
      if (!targetRoom || targetRoom === room) {
        setMessages((prev) => {
          if (days === 0) return [];
          const cutoff = cutoffTimestamp || (Date.now() - (days * 24 * 60 * 60 * 1000));
          return prev.filter((m) => Number(m.timestamp) >= cutoff);
        });
      }
    });

    socket.on('user_messages_removed', ({ username: deletedUser }) => {
      if (deletedUser) {
        setMessages((prev) =>
          prev.filter((m) => m.sender?.toLowerCase() !== deletedUser.toLowerCase())
        );
      }
    });

    socket.on('user_deleted', ({ username: deletedUser }) => {
      if (deletedUser) {
        setRoomUsers((prev) =>
          prev.filter((u) => u.name?.toLowerCase() !== deletedUser.toLowerCase())
        );
      }
    });

    // Knock-to-enter real-time listeners
    socket.on('knock_request', (data) => {
      if (typeof onKnockRequest === 'function') {
        onKnockRequest(data);
      }
    });

    socket.on('knock_approved', (data) => {
      if (typeof onKnockApproved === 'function') {
        onKnockApproved(data);
      }
    });

    socket.on('knock_rejected', (data) => {
      if (typeof onKnockRejected === 'function') {
        onKnockRejected(data);
      }
    });

    // Trigger read receipt on focus, click, or tab visibility change
    const handleActive = () => {
      if (socket.connected && room && username) {
        socket.emit('mark_read', { room, user: username });
      }
    };

    window.addEventListener('focus', handleActive);
    window.addEventListener('click', handleActive);
    window.addEventListener('touchstart', handleActive, { passive: true });
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        handleActive();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('focus', handleActive);
      window.removeEventListener('click', handleActive);
      window.removeEventListener('touchstart', handleActive);
      document.removeEventListener('visibilitychange', handleVisibility);
      socket.disconnect();
    };
  }, [room, username]);

  const emitMessageWithAck = useCallback((msgRecord) => {
    const messageId = msgRecord.id;

    if (!socketRef.current) {
      setMessages((prev) => prev.map((m) =>
        m.id === messageId
          ? { ...m, status: 'error', sendError: 'Connection not initialized. Tap to retry' }
          : m
      ));
      return;
    }

    let ackReceived = false;
    const timeoutId = setTimeout(() => {
      if (!ackReceived) {
        setMessages((prev) => prev.map((m) =>
          m.id === messageId && m.status === 'pending'
            ? { ...m, status: 'error', sendError: 'Server confirmation timeout. Tap to retry' }
            : m
        ));
      }
    }, 15000);

    socketRef.current.emit('send_message', {
      ...msgRecord,
      status: 'sent'
    }, (ack) => {
      ackReceived = true;
      clearTimeout(timeoutId);

      if (ack && ack.status === 'sent') {
        // ✓ 2. SENT: Server acknowledged receipt over WebSocket and verified database persistence -> swap clock for single grey tick
        setMessages((prev) => prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                status: (m.status === 'delivered' || m.status === 'read') ? m.status : 'sent',
                pipelineStatus: ack.pipelineStatus || 'saved',
                sendError: null,
                ...(ack.timestamp ? { timestamp: ack.timestamp } : {})
              }
            : m
        ));
      } else {
        // ✗ Server write rejected or delivery error
        const errMsg = ack?.error || 'Database write rejected. Tap to retry';
        setMessages((prev) => prev.map((m) =>
          m.id === messageId
            ? { ...m, status: 'error', sendError: errMsg }
            : m
        ));
      }
    });
  }, []);

  const sendMessage = useCallback((msgData) => {
    if (!room || !username) return;

    const messageId = msgData.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Date.now() + '-' + Math.random().toString(36).substring(2, 9)));
    const timestamp = msgData.timestamp || Date.now();

    // 🕒 1. PENDING: Instantly append message locally with status 'pending'
    const optimisticMsg = {
      room,
      sender: username,
      ...msgData,
      id: messageId,
      timestamp,
      status: 'pending',
      sendError: null,
      isDeleted: false,
      isStarred: false
    };

    setMessages((prev) => {
      if (prev.some((m) => m.id === messageId)) return prev;
      return [...prev, optimisticMsg];
    });

    emitMessageWithAck(optimisticMsg);
  }, [room, username, emitMessageWithAck]);

  const retrySendMessage = useCallback((failedMsg) => {
    if (!room || !username || !failedMsg) return;

    // Transition failed bubble back to pending state
    setMessages((prev) => prev.map((m) =>
      m.id === failedMsg.id
        ? { ...m, status: 'pending', sendError: null }
        : m
    ));

    emitMessageWithAck({
      ...failedMsg,
      room,
      sender: username,
      status: 'pending'
    });
  }, [room, username, emitMessageWithAck]);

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

  return { isConnected, messages, roomUsers, typingUsers, sendMessage, retrySendMessage, sendTyping, markRead, deleteMessage, toggleStar };
}
