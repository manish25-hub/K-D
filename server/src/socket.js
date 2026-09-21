const { v4: uuidv4 } = require('uuid');
const {
  saveMessage,
  getMessages,
  markMessagesAsRead,
  markMessageAsDelivered,
  softDeleteMessage,
  toggleStarMessage,
  getSubscriptionsForRoomExcept,
  deleteSubscriptionByEndpoint,
  tryDecryptLegacy
} = require('./db');
const { sendStealthPushNotification } = require('./services/pushNotification');

const activeRoomUsers = new Map();

function setupSocketIO(io) {
  io.on('connection', (socket) => {
    let currentRoom = null;
    let currentUser = null;

    socket.on('join_room', async ({ room, user }) => {
      try {
        currentRoom = room || 'general';
        currentUser = user || 'Anonymous';
        socket.join(currentRoom);

        if (!activeRoomUsers.has(currentRoom)) {
          activeRoomUsers.set(currentRoom, new Map());
        }
        activeRoomUsers.get(currentRoom).set(socket.id, {
          id: socket.id, name: currentUser, online: true, joinedAt: Date.now()
        });

        const history = await getMessages(currentRoom);
        socket.emit('chat_history', history);

        await markMessagesAsRead(currentRoom, currentUser);
        io.to(currentRoom).emit('messages_read', { room: currentRoom, reader: currentUser });

        const usersList = Array.from(activeRoomUsers.get(currentRoom).values());
        io.to(currentRoom).emit('room_users', usersList);
      } catch (err) {
        console.error('[Socket join_room error]:', err);
      }
    });

    socket.on('send_message', async (data, callback) => {
      try {
        const { id, room, sender, text, iv, type, fileUrl, fileName, fileSize, fileType, replyTo, parentMessageId } = data;
        if (!room || !sender) return;

        let cleanText = text || '';
        // If an un-refreshed client tab sends encrypted ciphertext with iv, recover plain text on the fly!
        if (iv || (cleanText && (cleanText.includes(':') || cleanText === '[Encrypted Message - Key Mismatch]'))) {
          const decrypted = tryDecryptLegacy(cleanText, iv, room);
          if (decrypted) {
            cleanText = decrypted;
          }
        }

        const newMsg = {
          id: id || uuidv4(),
          room,
          sender,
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
        // 1. ALWAYS perform the database INSERT FIRST into Neon PostgreSQL / SQLite
        // This guarantees complete persistence before evaluating if recipients are offline or backgrounded.
        const saved = await saveMessage(newMsg);

        if (typeof callback === 'function') {
          callback({ status: 'sent', id: saved.id, timestamp: saved.timestamp });
        }

        // 2. Broadcast the persisted message to all connected clients in the room
        io.to(room).emit('receive_message', { ...saved, isDeleted: false, isStarred: false });

        // 3. Dispatch disguised stealth push notifications to offline / backgrounded room members
        // The message is already safely recorded in the database, ensuring zero message loss on fresh app open.
        try {
          const subscriptions = await getSubscriptionsForRoomExcept(room, sender);
          if (subscriptions && subscriptions.length > 0) {
            Promise.allSettled(
              subscriptions.map(sub =>
                sendStealthPushNotification(sub.subscription, deleteSubscriptionByEndpoint)
              )
            ).catch(err => console.error('[Push] Batch error:', err));
          }
        } catch (pushErr) {
          console.error('[Push Notification Error]:', pushErr);
        }
      } catch (err) {
        console.error('[Socket send_message error]:', err);
        if (typeof callback === 'function') {
          callback({ error: 'Failed to send message' });
        }
      }
    });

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

module.exports = { setupSocketIO };
