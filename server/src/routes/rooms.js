const express = require('express');
const {
  getUserByUsername,
  createRoom,
  getRoomByCode,
  getUserRooms,
  knockRoom,
  approveKnock,
  rejectKnock,
  getPendingKnocksForHost,
  deleteRoom
} = require('../db');
const { activeTokens } = require('./auth');
const { getIO, broadcastRoomDeleted } = require('../socket');

const router = express.Router();

// Middleware: Authenticate active user session
async function getSessionUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.substring(7);
  const session = activeTokens.get(token);
  if (!session) return null;
  return await getUserByUsername(session.username);
}

// GET /api/rooms - List all rooms user owns or is approved in + pending knocks for host
router.get('/rooms', async (req, res) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const rooms = await getUserRooms(user.username);
    const pendingKnocks = await getPendingKnocksForHost(user.username);

    return res.json({
      success: true,
      rooms,
      pendingKnocks
    });
  } catch (err) {
    console.error('[Rooms API] Error fetching rooms:', err);
    return res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

// POST /api/rooms/create - Create a unique 6-digit room with current user as host
router.post('/rooms/create', async (req, res) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { name } = req.body || {};
    const room = await createRoom(user.username, name);

    return res.json({
      success: true,
      room: {
        ...room,
        isHost: true,
        messageCount: 0,
        memberCount: 1,
        lastActive: room.createdAt
      }
    });
  } catch (err) {
    console.error('[Rooms API] Error creating room:', err);
    return res.status(500).json({ error: 'Failed to create room' });
  }
});

// POST /api/rooms/knock - Request to join a 6-digit room
router.post('/rooms/knock', async (req, res) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { roomCode } = req.body || {};
    if (!roomCode || typeof roomCode !== 'string' || !/^\d{6}$/.test(roomCode.trim())) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit numeric room code.' });
    }

    const cleanCode = roomCode.trim();
    const result = await knockRoom(cleanCode, user.username);

    if (result.error) {
      return res.status(404).json({ error: result.error });
    }

    // If pending knock was registered, notify room host over Socket.IO in real time
    if (result.status === 'pending') {
      const io = getIO();
      if (io) {
        // Emit to all sockets belonging to host
        for (const [, s] of io.sockets.sockets.entries()) {
          if (s.currentUser && s.currentUser.toLowerCase() === result.hostUsername.toLowerCase()) {
            s.emit('knock_request', {
              roomCode: cleanCode,
              requester: user.username,
              requestedAt: Date.now()
            });
          }
        }
      }
    }

    return res.json({
      success: true,
      ...result
    });
  } catch (err) {
    console.error('[Rooms API] Error processing knock:', err);
    return res.status(500).json({ error: 'Failed to request room entry' });
  }
});

// POST /api/rooms/approve - Host approves a pending knock
router.post('/rooms/approve', async (req, res) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { roomCode, requester } = req.body || {};
    if (!roomCode || !requester) {
      return res.status(400).json({ error: 'Room code and requester username are required.' });
    }

    const result = await approveKnock(String(roomCode).trim(), requester.trim(), user.username);
    if (result.error) {
      return res.status(403).json({ error: result.error });
    }

    // Notify the approved user in real-time over Socket.IO
    const io = getIO();
    if (io) {
      for (const [, s] of io.sockets.sockets.entries()) {
        if (s.currentUser && s.currentUser.toLowerCase() === requester.trim().toLowerCase()) {
          s.emit('knock_approved', {
            roomCode: String(roomCode).trim(),
            approvedBy: user.username
          });
        }
      }
    }

    return res.json({ success: true, roomCode, requester });
  } catch (err) {
    console.error('[Rooms API] Error approving knock:', err);
    return res.status(500).json({ error: 'Failed to approve room entry' });
  }
});

// POST /api/rooms/reject - Host rejects a pending knock
router.post('/rooms/reject', async (req, res) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { roomCode, requester } = req.body || {};
    if (!roomCode || !requester) {
      return res.status(400).json({ error: 'Room code and requester username are required.' });
    }

    const result = await rejectKnock(String(roomCode).trim(), requester.trim(), user.username);
    if (result.error) {
      return res.status(403).json({ error: result.error });
    }

    const io = getIO();
    if (io) {
      for (const [, s] of io.sockets.sockets.entries()) {
        if (s.currentUser && s.currentUser.toLowerCase() === requester.trim().toLowerCase()) {
          s.emit('knock_rejected', {
            roomCode: String(roomCode).trim(),
            rejectedBy: user.username
          });
        }
      }
    }

    return res.json({ success: true, roomCode, requester });
  } catch (err) {
    console.error('[Rooms API] Error rejecting knock:', err);
    return res.status(500).json({ error: 'Failed to reject room entry' });
  }
});

// DELETE /api/rooms/:code - Host permanently drops the room and all its message records
router.delete('/rooms/:code', async (req, res) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const roomCode = String(req.params.code).trim();
    const room = await getRoomByCode(roomCode);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    // Permission check: Must be host of room or an admin
    if (room.hostUsername.toLowerCase() !== user.username.toLowerCase() && !user.isAdmin) {
      return res.status(403).json({ error: 'Only the room host can delete this room.' });
    }

    // Explicit database deletion of room, messages, subscriptions, and disk files
    await deleteRoom(roomCode);

    // Broadcast room_deleted via Socket.IO so active clients in the room are evicted
    broadcastRoomDeleted(roomCode);

    return res.json({
      success: true,
      message: `Room #${roomCode} has been permanently deleted.`
    });
  } catch (err) {
    console.error('[Rooms API] Error deleting room:', err);
    return res.status(500).json({ error: 'Failed to delete room' });
  }
});

module.exports = router;
