const { v4: uuidv4 } = require('uuid');
const { saveMessage, getMessages, markMessagesAsRead, softDeleteMessage, toggleStarMessage, getMessage } = require('./db');

const activeRoomUsers = new Map();

function setupSocketIO(io) {
  io.on('connection', (socket) => {
    let currentRoom = null;
    let currentUser = null;

    socket.on('join_room', ({ room, user }) => {
      currentRoom = room || 'general';
      currentUser = user || 'Anonymous';
      socket.join(currentRoom);

      if (!activeRoomUsers.has(currentRoom)) {
        activeRoomUsers.set(currentRoom, new Map());
      }
      activeRoomUsers.get(currentRoom).set(socket.id, {
        id: socket.id, name: currentUser, online: true, joinedAt: Date.now()
      });

      const history = getMessages(currentRoom);
      socket.emit('chat_history', history);

      markMessagesAsRead(currentRoom, currentUser);
      io.to(currentRoom).emit('messages_read', { room: currentRoom, reader: currentUser });

      const usersList = Array.from(activeRoomUsers.get(currentRoom).values());
      io.to(currentRoom).emit('room_users', usersList);
    });

    socket.on('send_message', (data) => {
      const { room, sender, text, type, fileUrl, fileName, fileSize, fileType } = data;
      if (!room || !sender) return;
      const newMsg = {
        id: uuidv4(), room, sender, text: text || '', type: type || 'text',
        fileUrl: fileUrl || null, fileName: fileName || null,
        fileSize: fileSize || null, fileType: fileType || null,
        timestamp: Date.now(), status: 'sent'
      };
      saveMessage(newMsg);
      io.to(room).emit('receive_message', { ...newMsg, isDeleted: false, isStarred: false });
    });

    socket.on('typing_start', ({ room, user }) => {
      socket.to(room).emit('user_typing', { user, isTyping: true });
    });

    socket.on('typing_stop', ({ room, user }) => {
      socket.to(room).emit('user_typing', { user, isTyping: false });
    });

    socket.on('mark_read', ({ room, user }) => {
      if (room && user) {
        markMessagesAsRead(room, user);
        socket.to(room).emit('messages_read', { room, reader: user });
      }
    });

    // Soft delete message
    socket.on('delete_message', ({ room, messageId, user }) => {
      if (room && messageId) {
        softDeleteMessage(messageId, user || currentUser);
        io.to(room).emit('message_deleted', { messageId, deletedBy: user || currentUser });
      }
    });

    // Toggle star
    socket.on('toggle_star', ({ room, messageId, user, starred }) => {
      if (room && messageId) {
        toggleStarMessage(messageId, user || currentUser, starred);
        io.to(room).emit('message_starred', { messageId, starredBy: user || currentUser, starred });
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
