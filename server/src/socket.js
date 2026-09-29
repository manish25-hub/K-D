const { v4: uuidv4 } = require('uuid');
const {
  saveMessage,
  getMessages,
  getMessagesForUser,
  canUserAccessRoom,
  markMessagesAsRead,
  markMessageAsDelivered,
  softDeleteMessage,
  toggleStarMessage,
  getSubscriptionsForRoomMembersExcept,
  getSubscriptionsForRoomExcept,
  deleteSubscriptionByEndpoint,
  tryDecryptLegacy
} = require('./db');
const { sendStealthPushNotification } = require('./services/pushNotification');

let ioInstance = null;
const activeRoomUsers = new Map();

function setupSocketIO(io) {
  ioInstance = io;

  io.on('connection', (socket) => {
    let currentRoom = null;
    let currentUser = null;

    socket.on('join_room', async ({ room, user }) => {
      try {
        if (!room || !user) {
          socket.emit('room_access_denied', { error: 'Room code and user credentials are required' });
          return;
        }

        const cleanRoom = String(room).trim();
        const cleanUser = String(user).trim();

        if (!/^\d{6}$/.test(cleanRoom)) {
          socket.emit('room_access_denied', {
            room: cleanRoom,
            error: 'Invalid room format: Room must be a 6-digit numerical code.'
          });
          socket.emit('chat_history', []);
          return;
        }

        // Validate that user is Host, Admin, or an approved room member
        const hasAccess = await canUserAccessRoom(cleanRoom, cleanUser);
        if (!hasAccess) {
          socket.emit('room_access_denied', {
            room: cleanRoom,
            error: 'Access denied: You must be an approved member to enter this room.'
          });
          socket.emit('chat_history', []);
          return;
        }

        currentRoom = cleanRoom;
        currentUser = cleanUser;
        socket.join(currentRoom);

        // Store currentUser and currentRoom on the socket instance for fast lookup
        socket.currentUser = currentUser;
        socket.currentRoom = currentRoom;

        if (!activeRoomUsers.has(currentRoom)) {
          activeRoomUsers.set(currentRoom, new Map());
        }
        activeRoomUsers.get(currentRoom).set(socket.id, {
          id: socket.id, name: currentUser, online: true, joinedAt: Date.now()
        });

        const history = await getMessagesForUser(currentRoom, currentUser);
        socket.emit('chat_history', history);

        await markMessagesAsRead(currentRoom, currentUser);
        io.to(currentRoom).emit('messages_read', { room: currentRoom, reader: currentUser });

        const usersList = Array.from(activeRoomUsers.get(currentRoom).values());
        io.to(currentRoom).emit('room_users', usersList);
      } catch (err) {
        console.error('[Socket join_room error]:', err);
      }
    });

    const handleSendMessageTransaction = async (data, callback) => {
      try {
        const { id, room, sender, text, iv, type, fileUrl, fileName, fileSize, fileType, replyTo, parentMessageId } = data || {};
        if (!room || !sender) {
          if (typeof callback === 'function') {
            callback({ error: 'Missing room or sender' });
          }
          return;
        }

        const cleanRoom = String(room).trim();
        const cleanSender = String(sender).trim();

        if (!/^\d{6}$/.test(cleanRoom)) {
          if (typeof callback === 'function') {
            callback({ error: 'Invalid room: Must be a 6-digit numerical code' });
          }
          return;
        }

        // Verify sender is authorized to post in this room
        const hasAccess = await canUserAccessRoom(cleanRoom, cleanSender);
        if (!hasAccess) {
          if (typeof callback === 'function') {
            callback({ error: 'Access denied: You are not an approved member of this room' });
          }
          return;
        }

        let cleanText = text != null ? String(text) : '';
        // If an un-refreshed client tab sends encrypted ciphertext with iv, recover plain text on the fly!
        if (!/[^\x00-\x7F]/.test(cleanText) && (iv || (cleanText && (cleanText.includes(':') || cleanText === '[Encrypted Message - Key Mismatch]')))) {
          const decrypted = tryDecryptLegacy(cleanText, iv, cleanRoom);
          if (decrypted) {
            cleanText = decrypted;
          }
        }

        const newMsg = {
          id: id || uuidv4(),
          room: cleanRoom,
          sender: cleanSender,
          text: cleanText,
          type: type || 'text',
          fileUrl: fileUrl || null,
          fileName: fileName || null,
          fileSize: fileSize || null,
          fileType: fileType || null,
          timestamp: Date.now(),
          status: 'sent',
          replyTo: replyTo || (parentMessageId ? { id: parentMessageId } : null),
          parentMessageId: parentMessageId || replyTo?.id || null
        };

        // =========================================================================
        // 1. STRICT DATABASE-CONFIRMED ACKNOWLEDGEMENT TRANSACTION & PIPELINE LOCK
        // =========================================================================
        let saved;
        try {
          // The server must wait for the database 'INSERT' query promise to successfully resolve
          // and return a verified database row ID before proceeding.
          saved = await saveMessage(newMsg);
          if (!saved || !saved.id) {
            throw new Error(`Database returned invalid record or missing verified row ID for message ${newMsg.id}`);
          }
        } catch (dbErr) {
          // LOG ENGINE ISOLATION: Explicit prefix capturing exact error, message ID, room, sender, error code, and stack trace
          console.error('[DATABASE_PIPELINE_LOCK_ERROR]', {
            messageId: newMsg.id,
            room: newMsg.room,
            sender: newMsg.sender,
            errorCode: dbErr?.code || 'DB_WRITE_FAILURE',
            errorMessage: dbErr?.message || String(dbErr),
            stack: dbErr?.stack || ''
          });

          // Delivery rejection sent back to client
          if (typeof callback === 'function') {
            callback({
              error: 'Database write rejected: Message could not be saved to database',
              id: newMsg.id
            });
          }
          // PIPELINE LOCK: Halt immediately. Do NOT broadcast to room channel or dispatch push notifications.
          return;
        }

        // Database write succeeded! Return acknowledgement with status and confirmed row ID
        if (typeof callback === 'function') {
          callback({
            status: 'sent',
            pipelineStatus: 'saved',
            id: saved.id,
            timestamp: saved.timestamp
          });
        }

        // 2. PIPELINE LOCK: ONLY broadcast message packet out to room channel users once DB write succeeded
        io.to(room).emit('receive_message', {
          ...saved,
          pipelineStatus: 'saved',
          isDeleted: false,
          isStarred: false
        });

        // 3. Dispatch disguised stealth push notifications to ALL approved room members (excluding sender)
        // Multi-user room push distribution: Fetch active push subscriptions for all approved room members
        try {
          const cleanSender = String(sender).trim();
          const cleanRoom = String(room).trim();
          const roomSubscriptions = await getSubscriptionsForRoomMembersExcept(cleanRoom, cleanSender);

          if (Array.isArray(roomSubscriptions) && roomSubscriptions.length > 0) {
            // ITERATIVE BROADCAST LOOP: Loop through all retrieved room member subscriptions
            // and trigger the masked 'web-push' payload for each one
            for (const memberSub of roomSubscriptions) {
              // SENDER EXCLUSION: Ensure the server automatically filters out the message sender's own username
              if (
                memberSub &&
                memberSub.subscription &&
                memberSub.subscription.endpoint &&
                memberSub.username?.toLowerCase() !== cleanSender.toLowerCase()
              ) {
                sendStealthPushNotification(memberSub.subscription, deleteSubscriptionByEndpoint)
                  .catch((err) => {
                    console.error(`[Push] Error dispatching to member ${memberSub.username}:`, err?.message || err);
                  });
              }
            }
          }
        } catch (pushErr) {
          console.error('[Push Notification Error]:', pushErr);
        }
      } catch (err) {
        console.error('[Socket send_message fatal error]:', err);
        if (typeof callback === 'function') {
          callback({ error: 'Failed to send message: ' + (err?.message || 'Server error') });
        }
      }
    };

    socket.on('send_message', handleSendMessageTransaction);
    socket.on('sendMessage', handleSendMessageTransaction);

    socket.on('message_delivered', async ({ room, messageId, sender }) => {
      try {
        const targetRoom = room || currentRoom;
        if (messageId && targetRoom) {
          await markMessageAsDelivered(messageId);
          io.to(targetRoom).emit('message_delivered', { messageId, room: targetRoom });
        }
      } catch (err) {
        console.error('[Socket message_delivered error]:', err);
      }
    });

    socket.on('typing_start', ({ room, user }) => {
      socket.to(room).emit('user_typing', { user, isTyping: true });
    });

    socket.on('typing_stop', ({ room, user }) => {
      socket.to(room).emit('user_typing', { user, isTyping: false });
    });

    socket.on('mark_read', async ({ room, user }) => {
      try {
        const targetRoom = room || currentRoom;
        const targetUser = user || currentUser;
        if (targetRoom && targetUser) {
          await markMessagesAsRead(targetRoom, targetUser);
          io.to(targetRoom).emit('messages_read', { room: targetRoom, reader: targetUser });
        }
      } catch (err) {
        console.error('[Socket mark_read error]:', err);
      }
    });

    // Soft delete message
    socket.on('delete_message', async ({ room, messageId, user }) => {
      try {
        if (room && messageId) {
          await softDeleteMessage(messageId, user || currentUser);
          io.to(room).emit('message_deleted', { messageId, deletedBy: user || currentUser });
        }
      } catch (err) {
        console.error('[Socket delete_message error]:', err);
      }
    });

    // Toggle star
    socket.on('toggle_star', async ({ room, messageId, user, starred }) => {
      try {
        if (room && messageId) {
          await toggleStarMessage(messageId, user || currentUser, starred);
          io.to(room).emit('message_starred', { messageId, starredBy: user || currentUser, starred });
        }
      } catch (err) {
        console.error('[Socket toggle_star error]:', err);
      }
    });

    socket.on('disconnect', () => {
      if (currentRoom && activeRoomUsers.has(currentRoom)) {
        activeRoomUsers.get(currentRoom).delete(socket.id);
        const usersList = Array.from(activeRoomUsers.get(currentRoom).values());
        io.to(currentRoom).emit('room_users', usersList);
        if (usersList.length === 0) activeRoomUsers.delete(currentRoom);
      }
    });
  });
}

function getIO() {
  return ioInstance;
}

function broadcastUserDeleted(username) {
  if (!ioInstance || !username) return;
  const targetUser = username.trim().toLowerCase();

  // 1. Terminate all active sockets for this user
  for (const [, socket] of ioInstance.sockets.sockets.entries()) {
    if (socket.currentUser && socket.currentUser.toLowerCase() === targetUser) {
      socket.emit('force_logout', {
        reason: 'Your account has been deleted by an administrator.'
      });
      socket.disconnect(true);
    }
  }

  // 2. Remove user from active room users tracking
  for (const [room, usersMap] of activeRoomUsers.entries()) {
    let changed = false;
    for (const [sId, u] of usersMap.entries()) {
      if (u.name && u.name.toLowerCase() === targetUser) {
        usersMap.delete(sId);
        changed = true;
      }
    }
    if (changed) {
      const usersList = Array.from(usersMap.values());
      ioInstance.to(room).emit('room_users', usersList);
      if (usersList.length === 0) activeRoomUsers.delete(room);
    }
    // Remove user messages from clients in real-time
    ioInstance.to(room).emit('user_messages_removed', { username });
  }

  // 3. Global notification
  ioInstance.emit('user_deleted', { username });
}

function broadcastRoomDeleted(room) {
  if (!ioInstance || !room) return;

  // Inform all clients in the room
  ioInstance.to(room).emit('room_deleted', {
    room,
    message: `Room "${room}" was deleted by an administrator.`
  });

  // Clear messages on screen
  ioInstance.to(room).emit('chat_history', []);

  // Remove room from active tracking
  activeRoomUsers.delete(room);

  // Evict sockets from room channel
  try {
    ioInstance.in(room).socketsLeave(room);
  } catch (_) {}
}

function broadcastMessagesPurged({ days, deletedCount, room }) {
  if (!ioInstance) return;
  const cutoffTimestamp = days > 0 ? Date.now() - (days * 24 * 60 * 60 * 1000) : Date.now();

  const payload = { days, deletedCount, cutoffTimestamp, room: room || null };
  if (room) {
    ioInstance.to(room).emit('messages_purged', payload);
  } else {
    ioInstance.emit('messages_purged', payload);
  }
}

module.exports = {
  setupSocketIO,
  getIO,
  broadcastUserDeleted,
  broadcastRoomDeleted,
  broadcastMessagesPurged
};
