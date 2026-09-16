const Database = require('better-sqlite3');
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
    status TEXT DEFAULT 'sent'
  );

  CREATE INDEX IF NOT EXISTS idx_messages_room_timestamp 
  ON messages(room, timestamp ASC);
`);

const stmtInsert = db.prepare(`
  INSERT INTO messages (id, room, sender, text, type, file_url, file_name, file_size, file_type, timestamp, status)
  VALUES (@id, @room, @sender, @text, @type, @file_url, @file_name, @file_size, @file_type, @timestamp, @status)
`);

const stmtGetMessages = db.prepare(`
  SELECT * FROM messages
  WHERE room = ?
  ORDER BY timestamp ASC
  LIMIT 200
`);

const stmtMarkRead = db.prepare(`
  UPDATE messages
  SET status = 'read'
  WHERE room = ? AND sender != ? AND status != 'read'
`);

const stmtDeleteMessage = db.prepare(`
  DELETE FROM messages
  WHERE id = ?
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
    status: r.status
  }));
}

function markMessagesAsRead(room, readerName) {
  const info = stmtMarkRead.run(room, readerName);
  return info.changes;
}

function deleteMessage(id) {
  return stmtDeleteMessage.run(id).changes > 0;
}

module.exports = {
  saveMessage,
  getMessages,
  markMessagesAsRead,
  deleteMessage
};
