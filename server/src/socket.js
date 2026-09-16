const { v4: uuidv4 } = require('uuid');
const { saveMessage, getMessages, markMessagesAsRead, deleteMessage } = require('./db');

// Map to track active users per room: room -> Map(socketId -> { name, avatarColor })
const activeRoomUsers = new Map();

function setupSocketIO(io) {
  io.on('connection', (socket) => {
    let currentRoom = null;
    let currentUser = null;

    // Join room
    socket.on('join_room', ({ room, user }) => {
      currentRoom = room || 'general';
      currentUser = user || 'Anonymous';

      socket.join(currentRoom);

      if (!activeRoomUsers.has(currentRoom)) {
        activeRoomUsers.set(currentRoom, new Map());
      }
      activeRoomUsers.get(currentRoom).set(socket.id, {
        id: socket.id,
        name: currentUser,
        online: true,
        joinedAt: Date.now()
      });

      // Send existing chat history to the newly joined user
      const history = getMessages(currentRoom);
      socket.emit('chat_history', history);

      // Notify others that messages might now be read by this user
      markMessagesAsRead(currentRoom, currentUser);
      io.to(currentRoom).emit('messages_read', { room: currentRoom, reader: currentUser });

      // Broadcast active user list to the room
      const usersList = Array.from(activeRoomUsers.get(currentRoom).values());
      io.to(currentRoom).emit('room_users', usersList);
    });

    // Handle new message
    socket.on('send_message', (data) => {
      const { room, sender, text, type, fileUrl, fileName, fileSize, fileType } = data;
      if (!room || !sender) return;

      const newMsg = {
        id: uuidv4(),
        room,
        sender,
        text: text || '',
        type: type || 'text',
        fileUrl: fileUrl || null,
        fileName: fileName || null,
        fileSize: fileSize || null,
        fileType: fileType || null,
        timestamp: Date.now(),
        status: 'sent'
      };

      // Save to SQLite
      saveMessage(newMsg);

      // Broadcast to all sockets in the room
      io.to(room).emit('receive_message', newMsg);
    });

    // Typing indicators
    socket.on('typing_start', ({ room, user }) => {
      socket.to(room).emit('user_typing', { user, isTyping: true });
    });

    socket.on('typing_stop', ({ room, user }) => {
      socket.to(room).emit('user_typing', { user, isTyping: false });
    });

    // Read receipts
    socket.on('mark_read', ({ room, user }) => {
      if (room && user) {
        markMessagesAsRead(room, user);
        socket.to(room).emit('messages_read', { room, reader: user });
      }
    });

    // Delete message
    socket.on('delete_message', ({ room, messageId }) => {
      if (room && messageId) {
        deleteMessage(messageId);
        io.to(room).emit('message_deleted', { messageId });
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      if (currentRoom && activeRoomUsers.has(currentRoom)) {
        activeRoomUsers.get(currentRoom).delete(socket.id);
        const usersList = Array.from(activeRoomUsers.get(currentRoom).values());
        io.to(currentRoom).emit('room_users', usersList);

        if (usersList.length === 0) {
          activeRoomUsers.delete(currentRoom);
        }
      }
    });
  });
}

module.exports = { setupSocketIO };
