const Database = require('better-sqlite3');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'chat.db'));

// Enable WAL mode for high concurrency
db.pragma('journal_mode = WAL');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE COLLATE NOCASE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    is_admin INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    room TEXT NOT NULL,
    sender TEXT NOT NULL,
    text TEXT,
    type TEXT NOT NULL DEFAULT 'text',
    file_url TEXT,
    file_name TEXT,
    file_size INTEGER,
    file_type TEXT,
    timestamp INTEGER NOT NULL,
    status TEXT DEFAULT 'sent',
    is_deleted INTEGER DEFAULT 0,
    deleted_by TEXT,
    is_starred INTEGER DEFAULT 0,
    starred_by TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_messages_room_timestamp
  ON messages(room, timestamp ASC);
`);

// Migrations
try {
  db.exec(`ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0`);
} catch (e) { /* column already exists */ }
try {
  db.exec(`ALTER TABLE messages ADD COLUMN is_deleted INTEGER DEFAULT 0`);
} catch (e) { /* column already exists */ }
try {
  db.exec(`ALTER TABLE messages ADD COLUMN deleted_by TEXT`);
} catch (e) { /* column already exists */ }
try {
  db.exec(`ALTER TABLE messages ADD COLUMN is_starred INTEGER DEFAULT 0`);
} catch (e) { /* column already exists */ }
try {
  db.exec(`ALTER TABLE messages ADD COLUMN starred_by TEXT`);
} catch (e) { /* column already exists */ }

// ─── AUTH ───────────────────────────────────────────

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function createUser(username, password) {
  const id = crypto.randomUUID();
  const salt = crypto.randomBytes(16).toString('hex');
  const password_hash = hashPassword(password, salt);
  const created_at = Date.now();

  try {
    db.prepare(`INSERT INTO users (id, username, password_hash, salt, is_admin, created_at) VALUES (?, ?, ?, ?, 0, ?)`)
      .run(id, username, password_hash, salt, created_at);
    return { id, username, isAdmin: false };
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return null; // username taken
    }
    throw err;
  }
}

function verifyUser(username, password) {
  const row = db.prepare(`SELECT * FROM users WHERE username = ?`).get(username);
  if (!row) return null;

  const hash = hashPassword(password, row.salt);
  if (hash === row.password_hash) {
    return {
      id: row.id,
      username: row.username,
      isAdmin: row.is_admin === 1
    };
  }
  return null;
}

function getUserByUsername(username) {
  const row = db.prepare(`SELECT id, username, is_admin, created_at FROM users WHERE username = ?`).get(username);
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    isAdmin: row.is_admin === 1,
    createdAt: row.created_at
  };
}

function setUserAdmin(username, isAdmin = true) {
  return db.prepare(`UPDATE users SET is_admin = ? WHERE username = ? COLLATE NOCASE`)
    .run(isAdmin ? 1 : 0, username).changes > 0;
}

// ─── MESSAGES ───────────────────────────────────────

const stmtInsert = db.prepare(`
  INSERT INTO messages (id, room, sender, text, type, file_url, file_name, file_size, file_type, timestamp, status, is_deleted, is_starred, starred_by)
  VALUES (@id, @room, @sender, @text, @type, @file_url, @file_name, @file_size, @file_type, @timestamp, @status, @is_deleted, @is_starred, @starred_by)
`);

const stmtGetMessages = db.prepare(`
  SELECT * FROM messages
  WHERE room = ?
  ORDER BY timestamp ASC
  LIMIT 500
`);

const stmtMarkRead = db.prepare(`
  UPDATE messages
  SET status = 'read'
  WHERE room = ? AND sender != ? AND status != 'read'
`);

const stmtSoftDelete = db.prepare(`
  UPDATE messages
  SET is_deleted = 1, deleted_by = ?
  WHERE id = ?
`);

const stmtToggleStar = db.prepare(`
  UPDATE messages
  SET is_starred = ?, starred_by = ?
  WHERE id = ?
`);

const stmtGetMessage = db.prepare(`
  SELECT * FROM messages WHERE id = ?
`);

function saveMessage(msg) {
  const record = {
    id: msg.id,
    room: msg.room,
    sender: msg.sender,
    text: msg.text || '',
    type: msg.type || 'text',
    file_url: msg.fileUrl || null,
    file_name: msg.fileName || null,
    file_size: msg.fileSize || null,
    file_type: msg.fileType || null,
    timestamp: msg.timestamp || Date.now(),
    status: msg.status || 'sent',
    is_deleted: 0,
    is_starred: 0,
    starred_by: null
  };
  stmtInsert.run(record);
  return record;
}

function getMessages(room) {
  const rows = stmtGetMessages.all(room);
  return rows.map(r => ({
    id: r.id,
    room: r.room,
    sender: r.sender,
    text: r.text,
    type: r.type,
    fileUrl: r.file_url,
    fileName: r.file_name,
    fileSize: r.file_size,
    fileType: r.file_type,
    timestamp: r.timestamp,
    status: r.status,
    isDeleted: r.is_deleted === 1,
    deletedBy: r.deleted_by,
    isStarred: r.is_starred === 1,
    starredBy: r.starred_by
  }));
}

function markMessagesAsRead(room, readerName) {
  const info = stmtMarkRead.run(room, readerName);
  return info.changes;
}

function softDeleteMessage(id, deletedBy) {
  return stmtSoftDelete.run(deletedBy, id).changes > 0;
}

function toggleStarMessage(id, starredBy, starred) {
  return stmtToggleStar.run(starred ? 1 : 0, starred ? starredBy : null, id).changes > 0;
}

function getMessage(id) {
  const r = stmtGetMessage.get(id);
  if (!r) return null;
  return {
    id: r.id,
    room: r.room,
    sender: r.sender,
    text: r.text,
    type: r.type,
    fileUrl: r.file_url,
    fileName: r.file_name,
    fileSize: r.file_size,
    fileType: r.file_type,
    timestamp: r.timestamp,
    status: r.status,
    isDeleted: r.is_deleted === 1,
    deletedBy: r.deleted_by,
    isStarred: r.is_starred === 1,
    starredBy: r.starred_by
  };
}

// ─── ADMIN QUERIES ──────────────────────────────────

function getAllRooms() {
  const rows = db.prepare(`
    SELECT 
      room,
      COUNT(*) as message_count,
      COUNT(CASE WHEN is_deleted = 0 AND file_url IS NOT NULL THEN 1 END) as file_count,
      COUNT(DISTINCT sender) as user_count,
      MAX(timestamp) as last_active
    FROM messages
    GROUP BY room
    ORDER BY last_active DESC
  `).all();

  return rows.map(r => ({
    room: r.room,
    messageCount: r.message_count,
    fileCount: r.file_count,
    userCount: r.user_count,
    lastActive: r.last_active
  }));
}

function getAllUsers() {
  const rows = db.prepare(`
    SELECT 
      u.id,
      u.username,
      u.is_admin,
      u.created_at,
      (SELECT COUNT(*) FROM messages WHERE sender = u.username COLLATE NOCASE) as message_count
    FROM users u
    ORDER BY u.created_at DESC
  `).all();

  return rows.map(r => ({
    id: r.id,
    username: r.username,
    isAdmin: r.is_admin === 1,
    createdAt: r.created_at,
    messageCount: r.message_count
  }));
}

function getSystemStats() {
  const stats = db.prepare(`
    SELECT 
      (SELECT COUNT(DISTINCT room) FROM messages) as total_rooms,
      (SELECT COUNT(*) FROM users) as total_users,
      (SELECT COUNT(*) FROM messages) as total_messages,
      (SELECT COUNT(*) FROM messages WHERE file_url IS NOT NULL AND is_deleted = 0) as total_files
  `).get();

  return {
    totalRooms: stats.total_rooms || 0,
    totalUsers: stats.total_users || 0,
    totalMessages: stats.total_messages || 0,
    totalFiles: stats.total_files || 0
  };
}

function deleteRoom(room) {
  return db.prepare(`DELETE FROM messages WHERE room = ?`).run(room).changes;
}

module.exports = {
  createUser,
  verifyUser,
  getUserByUsername,
  setUserAdmin,
  saveMessage,
  getMessages,
  markMessagesAsRead,
  softDeleteMessage,
  toggleStarMessage,
  getMessage,
  getAllRooms,
  getAllUsers,
  getSystemStats,
  deleteRoom
};
