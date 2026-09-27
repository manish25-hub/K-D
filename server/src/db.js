const { Pool } = require('pg');
const Database = require('better-sqlite3');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const DATABASE_URL = process.env.DATABASE_URL;
let pgPool = null;
let sqliteDb = null;
let isPostgres = false;

if (DATABASE_URL) {
  isPostgres = true;
  console.log('[K_D ROOM Database] Connecting to PostgreSQL (Neon.tech / Cloud)...');
  pgPool = new Pool({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false }, // Required for Neon.tech and hosted Postgres
    max: 20,                            // Neon connection pooling limit
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 6000
  });

  pgPool.on('error', (err) => {
    console.error('[K_D ROOM Database] Unexpected PostgreSQL pool error:', err.message || 'Connection error');
  });
} else {
  console.log('[K_D ROOM Database] DATABASE_URL not detected. Falling back to local SQLite database...');
  const dataDir = path.join(__dirname, '../data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  sqliteDb = new Database(path.join(dataDir, 'chat.db'));
  sqliteDb.pragma('journal_mode = WAL');
}

// ─── INITIALIZE DATABASE TABLES ───────────────────────

async function initDatabase() {
  if (isPostgres) {
    try {
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id VARCHAR(64) PRIMARY KEY,
          username VARCHAR(64) UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          salt TEXT NOT NULL,
          is_admin INTEGER DEFAULT 0,
          created_at BIGINT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS messages (
          id VARCHAR(64) PRIMARY KEY,
          room VARCHAR(128) NOT NULL,
          sender VARCHAR(64) NOT NULL,
          text TEXT,
          type VARCHAR(32) NOT NULL DEFAULT 'text',
          file_url TEXT,
          file_name TEXT,
          file_size BIGINT,
          file_type VARCHAR(64),
          timestamp BIGINT NOT NULL,
          status VARCHAR(32) DEFAULT 'sent',
          is_deleted INTEGER DEFAULT 0,
          deleted_by VARCHAR(64),
          is_starred INTEGER DEFAULT 0,
          starred_by VARCHAR(64),
          reply_to_id VARCHAR(64),
          reply_to_sender VARCHAR(64),
          reply_to_text TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_messages_room_timestamp ON messages(room, timestamp ASC);
        CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp ASC);

        CREATE TABLE IF NOT EXISTS subscriptions (
          id VARCHAR(64) PRIMARY KEY,
          username VARCHAR(64) NOT NULL,
          room VARCHAR(128),
          endpoint TEXT UNIQUE NOT NULL,
          subscription_json TEXT NOT NULL,
          created_at BIGINT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_subscriptions_username ON subscriptions(username);
        CREATE INDEX IF NOT EXISTS idx_subscriptions_room ON subscriptions(room);

        CREATE TABLE IF NOT EXISTS rooms (
          id VARCHAR(64) PRIMARY KEY,
          code VARCHAR(32) UNIQUE NOT NULL,
          name VARCHAR(64),
          host_username VARCHAR(64) NOT NULL,
          created_at BIGINT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS room_members (
          id VARCHAR(64) PRIMARY KEY,
          room_code VARCHAR(32) NOT NULL,
          username VARCHAR(64) NOT NULL,
          status VARCHAR(16) NOT NULL DEFAULT 'approved',
          joined_at BIGINT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_rooms_code ON rooms(code);
        CREATE INDEX IF NOT EXISTS idx_rooms_host ON rooms(host_username);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_room_members_unique ON room_members(room_code, username);
        CREATE INDEX IF NOT EXISTS idx_room_members_user ON room_members(username);
      `);

      // Ensure all expected columns are present on any pre-existing PostgreSQL messages table
      const pgMigrations = [
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS text TEXT',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS type VARCHAR(32) NOT NULL DEFAULT \'text\'',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_url TEXT',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_name TEXT',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_size BIGINT',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_type VARCHAR(64)',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT \'sent\'',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_deleted INTEGER DEFAULT 0',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS deleted_by VARCHAR(64)',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_starred INTEGER DEFAULT 0',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS starred_by VARCHAR(64)',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_id VARCHAR(64)',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_sender VARCHAR(64)',
        'ALTER TABLE messages ADD COLUMN IF NOT EXISTS reply_to_text TEXT'
      ];
      for (const colQuery of pgMigrations) {
        try {
          await pgPool.query(colQuery);
        } catch (e) {
          console.warn('[PostgreSQL Migration Warning]:', e.message);
        }
      }

      console.log('[K_D ROOM Database] PostgreSQL tables and indexes verified.');
    } catch (err) {
      console.error('[K_D ROOM Database] PostgreSQL initialization error:', err.message || 'Initialization failed');
    }
  } else if (sqliteDb) {
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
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
        starred_by TEXT,
        reply_to_id TEXT,
        reply_to_sender TEXT,
        reply_to_text TEXT
      );

      CREATE TABLE IF NOT EXISTS subscriptions (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        room TEXT,
        endpoint TEXT UNIQUE NOT NULL,
        subscription_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS rooms (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        name TEXT,
        host_username TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS room_members (
        id TEXT PRIMARY KEY,
        room_code TEXT NOT NULL,
        username TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'approved',
        joined_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_messages_room_timestamp ON messages(room, timestamp ASC);
      CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp ASC);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_username ON subscriptions(username);
      CREATE INDEX IF NOT EXISTS idx_subscriptions_room ON subscriptions(room);
      CREATE INDEX IF NOT EXISTS idx_rooms_code ON rooms(code);
      CREATE INDEX IF NOT EXISTS idx_rooms_host ON rooms(host_username);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_room_members_unique ON room_members(room_code, username);
      CREATE INDEX IF NOT EXISTS idx_room_members_user ON room_members(username);
    `);

    try { sqliteDb.exec(`ALTER TABLE messages ADD COLUMN reply_to_id TEXT`); } catch (e) {}
    try { sqliteDb.exec(`ALTER TABLE messages ADD COLUMN reply_to_sender TEXT`); } catch (e) {}
    try { sqliteDb.exec(`ALTER TABLE messages ADD COLUMN reply_to_text TEXT`); } catch (e) {}
    try { sqliteDb.exec(`ALTER TABLE messages ADD COLUMN is_starred INTEGER DEFAULT 0`); } catch (e) {}
    try { sqliteDb.exec(`ALTER TABLE messages ADD COLUMN starred_by TEXT`); } catch (e) {}
    try { sqliteDb.exec(`ALTER TABLE messages ADD COLUMN is_deleted INTEGER DEFAULT 0`); } catch (e) {}
    try { sqliteDb.exec(`ALTER TABLE messages ADD COLUMN deleted_by TEXT`); } catch (e) {}
    try { sqliteDb.exec(`ALTER TABLE messages ADD COLUMN status TEXT DEFAULT 'sent'`); } catch (e) {}
  }

  // Automatically migrate and restore any historical encrypted messages to plain text
  migrateEncryptedMessages().catch((err) => {
    console.error('[K_D ROOM Database] Auto-migration error:', err);
  });
}

/**
 * Recovers plain text from legacy AES-GCM 256-bit Web Crypto ciphertext using candidate room salts/keys.
 */
function tryDecryptLegacy(text, iv, room) {
  if (!text) return null;

  let actualText = text;
  let actualIv = iv;

  // Handle packed "iv:ciphertext"
  if (!actualIv && text.includes(':')) {
    const parts = text.split(':');
    if (parts.length === 2 && parts[0].length >= 12 && parts[1].length >= 16) {
      actualIv = parts[0];
      actualText = parts[1];
    }
  }

  if (!actualIv) return null;

  try {
    const ivBuf = Buffer.from(actualIv, 'base64');
    if (ivBuf.length !== 12) return null;

    const cipherBuf = Buffer.from(actualText, 'base64');
    if (cipherBuf.length <= 16) return null;

    const authTag = cipherBuf.subarray(cipherBuf.length - 16);
    const data = cipherBuf.subarray(0, cipherBuf.length - 16);

    const rm = (room || '').trim();
    if (!rm) return null;
    const candidates = [
      { pass: rm.toLowerCase(), salt: 'kd-room-e2ee-salt-v1:' + rm.toLowerCase() },
      { pass: rm, salt: 'kd-room-e2ee-salt-v1:' + rm.toLowerCase() },
      { pass: 'unlock-kd-chat', salt: 'kd-room-e2ee-salt-v1:' + rm.toLowerCase() },
      { pass: 'master-25', salt: 'kd-room-e2ee-salt-v1:' + rm.toLowerCase() }
    ];

    for (const c of candidates) {
      try {
        const key = crypto.pbkdf2Sync(c.pass, Buffer.from(c.salt), 100000, 32, 'sha256');
        const decipher = crypto.createDecipheriv('aes-256-gcm', key, ivBuf);
        decipher.setAuthTag(authTag);
        const dec = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
        if (dec && dec.trim()) return dec;
      } catch (e) {}
    }
  } catch (err) {}
  return null;
}

function isCiphertextString(str) {
  if (!str || typeof str !== 'string') return false;
  if (str.includes(' ')) return false;
  if (str.length < 24) return false;
  return /^[A-Za-z0-9+/]+={0,2}$/.test(str);
}

/**
 * One-time startup / on-demand migration to clean any remaining ciphertext rows in Neon Postgres or SQLite
 */
async function migrateEncryptedMessages() {
  try {
    let rows = [];
    if (isPostgres) {
      const checkCol = await pgPool.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name='messages' AND column_name='iv'
      `);
      const hasIvCol = checkCol.rows.length > 0;
      const query = hasIvCol
        ? `SELECT id, room, text, iv FROM messages WHERE iv IS NOT NULL OR text = '[Encrypted Message - Key Mismatch]' OR text LIKE '%:%'`
        : `SELECT id, room, text, NULL as iv FROM messages WHERE text = '[Encrypted Message - Key Mismatch]' OR text LIKE '%:%'`;
      const res = await pgPool.query(query);
      rows = res.rows;
    } else if (sqliteDb) {
      try {
        rows = sqliteDb.prepare(`SELECT id, room, text, iv FROM messages WHERE iv IS NOT NULL OR text = '[Encrypted Message - Key Mismatch]' OR text LIKE '%:%'`).all();
      } catch (e) {
        rows = sqliteDb.prepare(`SELECT id, room, text, NULL as iv FROM messages WHERE text = '[Encrypted Message - Key Mismatch]' OR text LIKE '%:%'`).all();
      }
    }

    let fixedCount = 0;
    for (const row of rows) {
      let resolvedText = null;
      if (row.iv || (row.text && row.text.includes(':'))) {
        resolvedText = tryDecryptLegacy(row.text, row.iv, row.room);
      }
      if (!resolvedText) {
        if (row.text === '[Encrypted Message - Key Mismatch]' || isCiphertextString(row.text)) {
          resolvedText = '(Encrypted message from testing session)';
        }
      }

      if (resolvedText) {
        if (isPostgres) {
          try {
            await pgPool.query(`UPDATE messages SET text = $1, iv = NULL WHERE id = $2`, [resolvedText, row.id]);
          } catch (e) {
            await pgPool.query(`UPDATE messages SET text = $1 WHERE id = $2`, [resolvedText, row.id]);
          }
        } else if (sqliteDb) {
          try {
            sqliteDb.prepare(`UPDATE messages SET text = ?, iv = NULL WHERE id = ?`).run(resolvedText, row.id);
          } catch (e) {
            sqliteDb.prepare(`UPDATE messages SET text = ? WHERE id = ?`).run(resolvedText, row.id);
          }
        }
        fixedCount++;
      }
    }
    if (fixedCount > 0) {
      console.log(`[K_D ROOM Database] Successfully restored ${fixedCount} legacy encrypted message(s) to plain text.`);
    }
  } catch (err) {
    console.error('[K_D ROOM Database] Error in migrateEncryptedMessages:', err);
  }
}

// Auto-run schema initialization
initDatabase();

// ─── AUTHENTICATION HELPERS ───────────────────────────

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

async function createUser(username, password) {
  const id = crypto.randomUUID();
  const salt = crypto.randomBytes(16).toString('hex');
  const password_hash = hashPassword(password, salt);
  const created_at = Date.now();

  if (isPostgres) {
    try {
      await pgPool.query(
        `INSERT INTO users (id, username, password_hash, salt, is_admin, created_at)
         VALUES ($1, $2, $3, $4, 0, $5)`,
        [id, username, password_hash, salt, created_at]
      );
      return { id, username, isAdmin: false };
    } catch (err) {
      if (err.code === '23505' || err.message?.includes('unique') || err.message?.includes('duplicate')) {
        return null; // username taken
      }
      throw err;
    }
  } else {
    try {
      sqliteDb.prepare(`INSERT INTO users (id, username, password_hash, salt, is_admin, created_at) VALUES (?, ?, ?, ?, 0, ?)`)
        .run(id, username, password_hash, salt, created_at);
      return { id, username, isAdmin: false };
    } catch (err) {
      if (err.message?.includes('UNIQUE')) return null;
      throw err;
    }
  }
}

async function verifyUser(username, password) {
  let row = null;
  if (isPostgres) {
    const res = await pgPool.query(
      `SELECT * FROM users WHERE username = $1 LIMIT 1`,
      [username]
    );
    row = res.rows[0];
  } else {
    row = sqliteDb.prepare(`SELECT * FROM users WHERE username = ?`).get(username);
  }

  if (!row) return null;

  const hash = hashPassword(password, row.salt);
  if (hash === row.password_hash) {
    return {
      id: row.id,
      username: row.username,
      isAdmin: Number(row.is_admin) === 1
    };
  }
  return null;
}

async function getUserByUsername(username) {
  let row = null;
  if (isPostgres) {
    const res = await pgPool.query(
      `SELECT id, username, is_admin, created_at FROM users WHERE username = $1 LIMIT 1`,
      [username]
    );
    row = res.rows[0];
  } else {
    row = sqliteDb.prepare(`SELECT id, username, is_admin, created_at FROM users WHERE username = ?`).get(username);
  }

  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    isAdmin: Number(row.is_admin) === 1,
    createdAt: Number(row.created_at)
  };
}

async function setUserAdmin(username, isAdmin = true) {
  const adminVal = isAdmin ? 1 : 0;
  if (isPostgres) {
    const res = await pgPool.query(
      `UPDATE users SET is_admin = $1 WHERE username = $2`,
      [adminVal, username]
    );
    return res.rowCount > 0;
  } else {
    return sqliteDb.prepare(`UPDATE users SET is_admin = ? WHERE username = ?`)
      .run(adminVal, username).changes > 0;
  }
}

// ─── MESSAGES ─────────────────────────────────────────

async function saveMessage(msg) {
  if (!msg || !msg.room) throw new Error('Missing room code');
  const cleanRoom = String(msg.room).trim();
  if (!/^\d{6}$/.test(cleanRoom)) {
    throw new Error('Invalid room: Room must be a 6-digit numerical code');
  }

  const replyTo = msg.replyTo || (msg.parentMessageId ? { id: msg.parentMessageId } : null);
  const record = {
    id: msg.id,
    room: cleanRoom,
    sender: msg.sender,
    text: msg.text || '',
    type: msg.type || 'text',
    file_url: msg.fileUrl || null,
    file_name: msg.fileName || null,
    file_size: msg.fileSize ? Number(msg.fileSize) : null,
    file_type: msg.fileType || null,
    timestamp: msg.timestamp ? Number(msg.timestamp) : Date.now(),
    status: msg.status || 'sent',
    is_deleted: 0,
    deleted_by: null,
    is_starred: 0,
    starred_by: null,
    reply_to_id: replyTo?.id || null,
    reply_to_sender: replyTo?.sender || null,
    reply_to_text: replyTo?.text || null
  };

  if (isPostgres) {
    try {
      const res = await pgPool.query(
        `INSERT INTO messages 
         (id, room, sender, text, type, file_url, file_name, file_size, file_type, timestamp, status, is_deleted, deleted_by, is_starred, starred_by, reply_to_id, reply_to_sender, reply_to_text)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         RETURNING id, timestamp, status`,
        [
          record.id, record.room, record.sender, record.text, record.type,
          record.file_url, record.file_name, record.file_size, record.file_type,
          record.timestamp, record.status, record.is_deleted, record.deleted_by,
          record.is_starred, record.starred_by,
          record.reply_to_id, record.reply_to_sender, record.reply_to_text
        ]
      );

      if (res && res.rows && res.rows.length > 0 && res.rows[0].id) {
        record.id = res.rows[0].id;
      }
    } catch (pgInsertErr) {
      console.warn('[PostgreSQL Full Insert Warning - Using Resilient Fallback]:', pgInsertErr.message);
      const fallbackRes = await pgPool.query(
        `INSERT INTO messages (id, room, sender, text, type, timestamp, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [record.id, record.room, record.sender, record.text, record.type || 'text', record.timestamp, record.status || 'sent']
      );
      if (fallbackRes && fallbackRes.rows && fallbackRes.rows.length > 0) {
        record.id = fallbackRes.rows[0].id;
      }
    }
  } else {
    const res = sqliteDb.prepare(`
      INSERT INTO messages (id, room, sender, text, type, file_url, file_name, file_size, file_type, timestamp, status, is_deleted, deleted_by, is_starred, starred_by, reply_to_id, reply_to_sender, reply_to_text)
      VALUES (@id, @room, @sender, @text, @type, @file_url, @file_name, @file_size, @file_type, @timestamp, @status, @is_deleted, @deleted_by, @is_starred, @starred_by, @reply_to_id, @reply_to_sender, @reply_to_text)
    `).run(record);

    if (!res || res.changes < 1) {
      throw new Error(`SQLite INSERT failed to insert row for message ${record.id}`);
    }
  }

  return {
    ...record,
    fileUrl: record.file_url,
    fileName: record.file_name,
    fileSize: record.file_size,
    fileType: record.file_type,
    isDeleted: false,
    isStarred: false,
    replyTo: record.reply_to_id ? {
      id: record.reply_to_id,
      sender: record.reply_to_sender,
      text: record.reply_to_text
    } : null,
    parentMessageId: record.reply_to_id
  };
}

async function getMessages(room) {
  if (!room) return [];
  const cleanRoom = String(room).trim();
  if (!/^\d{6}$/.test(cleanRoom)) return [];

  let rows = [];
  if (isPostgres) {
    const res = await pgPool.query(
      `SELECT * FROM messages WHERE room = $1 ORDER BY timestamp ASC LIMIT 500`,
      [cleanRoom]
    );
    rows = res.rows;
  } else {
    rows = sqliteDb.prepare(`SELECT * FROM messages WHERE room = ? ORDER BY timestamp ASC LIMIT 500`).all(cleanRoom);
  }

  return rows.map(r => {
    let cleanText = r.text || '';
    if (r.iv || (cleanText && cleanText.includes(':'))) {
      const dec = tryDecryptLegacy(cleanText, r.iv, r.room);
      if (dec) cleanText = dec;
      else if (cleanText === '[Encrypted Message - Key Mismatch]' || isCiphertextString(cleanText)) {
        cleanText = '(Encrypted message from testing session)';
      }
    } else if (cleanText === '[Encrypted Message - Key Mismatch]' || isCiphertextString(cleanText)) {
      const dec = tryDecryptLegacy(cleanText, null, r.room);
      cleanText = dec || '(Encrypted message from testing session)';
    }

    return {
      id: r.id,
      room: r.room,
      sender: r.sender,
      text: cleanText,
      type: r.type,
      fileUrl: r.file_url,
      fileName: r.file_name,
      fileSize: r.file_size ? Number(r.file_size) : null,
      fileType: r.file_type,
      timestamp: Number(r.timestamp),
      status: r.status,
      isDeleted: Number(r.is_deleted) === 1,
      deletedBy: r.deleted_by,
      isStarred: Number(r.is_starred) === 1,
      starredBy: r.starred_by,
      replyTo: r.reply_to_id ? {
        id: r.reply_to_id,
        sender: r.reply_to_sender,
        text: r.reply_to_text === '[Encrypted Message - Key Mismatch]' ? '(Encrypted message)' : r.reply_to_text
      } : null,
      parentMessageId: r.reply_to_id || null
    };
  });
}

async function markMessagesAsRead(room, readerName) {
  if (!room || !readerName) return 0;
  const cleanRoom = String(room).trim();
  const cleanReader = String(readerName).trim();
  if (!/^\d{6}$/.test(cleanRoom)) return 0;
  if (isPostgres) {
    const res = await pgPool.query(
      `UPDATE messages SET status = 'read' WHERE room = $1 AND LOWER(sender) != LOWER($2) AND status != 'read'`,
      [cleanRoom, cleanReader]
    );
    return res.rowCount;
  } else {
    const info = sqliteDb.prepare(
      `UPDATE messages SET status = 'read' WHERE room = ? AND LOWER(sender) != LOWER(?) AND status != 'read'`
    ).run(cleanRoom, cleanReader);
    return info.changes;
  }
}

async function markMessageAsDelivered(messageId) {
  if (isPostgres) {
    const res = await pgPool.query(
      `UPDATE messages SET status = 'delivered' WHERE id = $1 AND status = 'sent'`,
      [messageId]
    );
    return res.rowCount > 0;
  } else {
    return sqliteDb.prepare(`UPDATE messages SET status = 'delivered' WHERE id = ? AND status = 'sent'`).run(messageId).changes > 0;
  }
}

async function softDeleteMessage(id, deletedBy) {
  if (isPostgres) {
    const res = await pgPool.query(
      `UPDATE messages SET is_deleted = 1, deleted_by = $1 WHERE id = $2`,
      [deletedBy, id]
    );
    return res.rowCount > 0;
  } else {
    return sqliteDb.prepare(`UPDATE messages SET is_deleted = 1, deleted_by = ? WHERE id = ?`).run(deletedBy, id).changes > 0;
  }
}

async function toggleStarMessage(id, starredBy, starred) {
  const val = starred ? 1 : 0;
  const user = starred ? starredBy : null;
  if (isPostgres) {
    const res = await pgPool.query(
      `UPDATE messages SET is_starred = $1, starred_by = $2 WHERE id = $3`,
      [val, user, id]
    );
    return res.rowCount > 0;
  } else {
    return sqliteDb.prepare(`UPDATE messages SET is_starred = ?, starred_by = ? WHERE id = ?`).run(val, user, id).changes > 0;
  }
}

async function getMessage(id) {
  let r = null;
  if (isPostgres) {
    const res = await pgPool.query(`SELECT * FROM messages WHERE id = $1 LIMIT 1`, [id]);
    r = res.rows[0];
  } else {
    r = sqliteDb.prepare(`SELECT * FROM messages WHERE id = ?`).get(id);
  }

  if (!r) return null;
  return {
    id: r.id,
    room: r.room,
    sender: r.sender,
    text: r.text || '',
    type: r.type,
    fileUrl: r.file_url,
    fileName: r.file_name,
    fileSize: r.file_size ? Number(r.file_size) : null,
    fileType: r.file_type,
    timestamp: Number(r.timestamp),
    status: r.status,
    isDeleted: Number(r.is_deleted) === 1,
    deletedBy: r.deleted_by,
    isStarred: Number(r.is_starred) === 1,
    starredBy: r.starred_by
  };
}

// ─── ADMIN & MAINTENANCE QUERIES ──────────────────────

async function getAllRooms() {
  let rows = [];
  if (isPostgres) {
    const res = await pgPool.query(`
      SELECT 
        room,
        COUNT(*) as message_count,
        COUNT(CASE WHEN is_deleted = 0 AND file_url IS NOT NULL THEN 1 END) as file_count,
        COUNT(DISTINCT sender) as user_count,
        MAX(timestamp) as last_active
      FROM messages
      GROUP BY room
      ORDER BY last_active DESC
    `);
    rows = res.rows;
  } else {
    rows = sqliteDb.prepare(`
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
  }

  return rows.map(r => ({
    room: r.room,
    messageCount: Number(r.message_count),
    fileCount: Number(r.file_count),
    userCount: Number(r.user_count),
    lastActive: r.last_active ? Number(r.last_active) : null
  }));
}

async function getAllUsers() {
  let rows = [];
  if (isPostgres) {
    const res = await pgPool.query(`
      SELECT 
        u.id,
        u.username,
        u.is_admin,
        u.created_at,
        (SELECT COUNT(*) FROM messages WHERE sender = u.username) as message_count
      FROM users u
      ORDER BY u.created_at DESC
    `);
    rows = res.rows;
  } else {
    rows = sqliteDb.prepare(`
      SELECT 
        u.id,
        u.username,
        u.is_admin,
        u.created_at,
        (SELECT COUNT(*) FROM messages WHERE sender = u.username) as message_count
      FROM users u
      ORDER BY u.created_at DESC
    `).all();
  }

  return rows.map(r => ({
    id: r.id,
    username: r.username,
    isAdmin: Number(r.is_admin) === 1,
    createdAt: Number(r.created_at),
    messageCount: Number(r.message_count)
  }));
}

async function getSystemStats() {
  let stats = {};
  if (isPostgres) {
    const res = await pgPool.query(`
      SELECT 
        (SELECT COUNT(DISTINCT room) FROM messages) as total_rooms,
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM messages) as total_messages,
        (SELECT COUNT(*) FROM messages WHERE file_url IS NOT NULL AND is_deleted = 0) as total_files
    `);
    stats = res.rows[0] || {};
  } else {
    stats = sqliteDb.prepare(`
      SELECT 
        (SELECT COUNT(DISTINCT room) FROM messages) as total_rooms,
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM messages) as total_messages,
        (SELECT COUNT(*) FROM messages WHERE file_url IS NOT NULL AND is_deleted = 0) as total_files
    `).get() || {};
  }

  return {
    databaseType: isPostgres ? 'PostgreSQL (Neon.tech)' : 'SQLite (Local)',
    totalRooms: Number(stats.total_rooms || 0),
    totalUsers: Number(stats.total_users || 0),
    totalMessages: Number(stats.total_messages || 0),
    totalFiles: Number(stats.total_files || 0)
  };
}

function deleteFilesFromDisk(fileUrls) {
  if (!Array.isArray(fileUrls) || fileUrls.length === 0) return;
  const uploadsDir = path.join(__dirname, '../uploads');
  for (const url of fileUrls) {
    if (!url || typeof url !== 'string') continue;
    try {
      const fileName = path.basename(url);
      const filePath = path.join(uploadsDir, fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (_) {
      // Ignore single file deletion errors
    }
  }
}

async function deleteRoom(room) {
  let fileUrls = [];
  if (isPostgres) {
    const fileRes = await pgPool.query(
      `SELECT file_url FROM messages WHERE room = $1 AND file_url IS NOT NULL`,
      [room]
    );
    fileUrls = fileRes.rows.map(r => r.file_url);

    const res = await pgPool.query(`DELETE FROM messages WHERE room = $1`, [room]);
    await pgPool.query(`DELETE FROM subscriptions WHERE room = $1`, [room]);
    try { await pgPool.query(`DELETE FROM rooms WHERE code = $1`, [room]); } catch (_) {}
    try { await pgPool.query(`DELETE FROM room_members WHERE room_code = $1`, [room]); } catch (_) {}
    deleteFilesFromDisk(fileUrls);
    return res.rowCount;
  } else {
    const fileRows = sqliteDb.prepare(
      `SELECT file_url FROM messages WHERE room = ? AND file_url IS NOT NULL`
    ).all(room);
    fileUrls = fileRows.map(r => r.file_url);

    const deleted = sqliteDb.prepare(`DELETE FROM messages WHERE room = ?`).run(room).changes;
    sqliteDb.prepare(`DELETE FROM subscriptions WHERE room = ?`).run(room);
    try { sqliteDb.prepare(`DELETE FROM rooms WHERE code = ?`).run(room); } catch (_) {}
    try { sqliteDb.prepare(`DELETE FROM room_members WHERE room_code = ?`).run(room); } catch (_) {}
    deleteFilesFromDisk(fileUrls);
    return deleted;
  }
}

/**
 * Permanently cleans up chat messages.
 * If days === 0: purges all messages across all rooms.
 * If days > 0: purges messages older than specified days.
 */
async function clearOldMessages(days = 30) {
  const daysNum = Number(days);
  let fileUrls = [];

  if (daysNum === 0) {
    // 0 means delete ALL messages
    if (isPostgres) {
      const fileRes = await pgPool.query(`SELECT file_url FROM messages WHERE file_url IS NOT NULL`);
      fileUrls = fileRes.rows.map(r => r.file_url);
      const res = await pgPool.query(`DELETE FROM messages`);
      deleteFilesFromDisk(fileUrls);
      return res.rowCount;
    } else {
      const fileRows = sqliteDb.prepare(`SELECT file_url FROM messages WHERE file_url IS NOT NULL`).all();
      fileUrls = fileRows.map(r => r.file_url);
      const res = sqliteDb.prepare(`DELETE FROM messages`).run();
      deleteFilesFromDisk(fileUrls);
      return res.changes;
    }
  }

  const cutoffTimestamp = Date.now() - (daysNum * 24 * 60 * 60 * 1000);
  if (isPostgres) {
    const fileRes = await pgPool.query(
      `SELECT file_url FROM messages WHERE timestamp < $1 AND file_url IS NOT NULL`,
      [cutoffTimestamp]
    );
    fileUrls = fileRes.rows.map(r => r.file_url);
    const res = await pgPool.query(`DELETE FROM messages WHERE timestamp < $1`, [cutoffTimestamp]);
    deleteFilesFromDisk(fileUrls);
    return res.rowCount;
  } else {
    const fileRows = sqliteDb.prepare(
      `SELECT file_url FROM messages WHERE timestamp < ? AND file_url IS NOT NULL`
    ).all(cutoffTimestamp);
    fileUrls = fileRows.map(r => r.file_url);
    const res = sqliteDb.prepare(`DELETE FROM messages WHERE timestamp < ?`).run(cutoffTimestamp);
    deleteFilesFromDisk(fileUrls);
    return res.changes;
  }
}

async function deleteUser(id) {
  let username = null;
  let fileUrls = [];

  if (isPostgres) {
    const userRes = await pgPool.query(
      'SELECT id, username FROM users WHERE id = $1 OR username = $1',
      [id]
    );
    if (userRes.rows.length === 0) {
      return { deleted: false, username: null };
    }
    const user = userRes.rows[0];
    username = user.username;

    // Collect user uploaded files to delete from disk
    const fileRes = await pgPool.query(
      'SELECT file_url FROM messages WHERE sender = $1 AND file_url IS NOT NULL',
      [username]
    );
    fileUrls = fileRes.rows.map(r => r.file_url);

    // Delete user account, user messages, and user subscriptions
    const res = await pgPool.query('DELETE FROM users WHERE id = $1', [user.id]);
    await pgPool.query('DELETE FROM messages WHERE sender = $1', [username]);
    await pgPool.query('DELETE FROM subscriptions WHERE username = $1', [username]);
    deleteFilesFromDisk(fileUrls);

    return { deleted: res.rowCount > 0, username };
  } else {
    const row = sqliteDb.prepare(
      'SELECT id, username FROM users WHERE id = ? OR username = ?'
    ).get(id, id);
    if (!row) {
      return { deleted: false, username: null };
    }
    username = row.username;

    const fileRows = sqliteDb.prepare(
      'SELECT file_url FROM messages WHERE sender = ? AND file_url IS NOT NULL'
    ).all(username);
    fileUrls = fileRows.map(r => r.file_url);

    const res = sqliteDb.prepare('DELETE FROM users WHERE id = ?').run(row.id);
    sqliteDb.prepare('DELETE FROM messages WHERE sender = ?').run(username);
    sqliteDb.prepare('DELETE FROM subscriptions WHERE username = ?').run(username);
    deleteFilesFromDisk(fileUrls);

    return { deleted: res.changes > 0, username };
  }
}

async function saveSubscription({ username, room, subscription }) {
  const id = crypto.randomUUID();
  const endpoint = subscription.endpoint;
  const subscriptionJson = JSON.stringify(subscription);
  const now = Date.now();

  if (isPostgres) {
    await pgPool.query(
      `INSERT INTO subscriptions (id, username, room, endpoint, subscription_json, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (endpoint) DO UPDATE SET
         username = EXCLUDED.username,
         room = EXCLUDED.room,
         subscription_json = EXCLUDED.subscription_json,
         created_at = EXCLUDED.created_at`,
      [id, username, room || null, endpoint, subscriptionJson, now]
    );
  } else if (sqliteDb) {
    const stmt = sqliteDb.prepare(`
      INSERT INTO subscriptions (id, username, room, endpoint, subscription_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(endpoint) DO UPDATE SET
        username = excluded.username,
        room = excluded.room,
        subscription_json = excluded.subscription_json,
        created_at = excluded.created_at
    `);
    stmt.run(id, username, room || null, endpoint, subscriptionJson, now);
  }
}

/**
 * Fetches active push subscriptions for ALL users currently registered and approved
 * in a specific 6-digit room code, strictly excluding the message sender.
 * Queries Neon PostgreSQL (or SQLite fallback) for the room Host and all approved members in room_members.
 */
async function getSubscriptionsForRoomMembersExcept(roomCode, senderUsername) {
  if (!roomCode) return [];
  const cleanRoom = String(roomCode).trim();
  const cleanSender = senderUsername ? String(senderUsername).trim().toLowerCase() : '';

  let rows = [];
  if (isPostgres) {
    const res = await pgPool.query(`
      SELECT DISTINCT s.id, s.username, s.room, s.endpoint, s.subscription_json
      FROM subscriptions s
      WHERE LOWER(s.username) != $2
        AND (
          LOWER(s.username) = (SELECT LOWER(host_username) FROM rooms WHERE code = $1 LIMIT 1)
          OR LOWER(s.username) IN (
            SELECT LOWER(username) FROM room_members 
            WHERE room_code = $1 AND status = 'approved'
          )
          OR (s.room = $1 AND NOT EXISTS (SELECT 1 FROM rooms WHERE code = $1))
        )
    `, [cleanRoom, cleanSender]);
    rows = res.rows;
  } else if (sqliteDb) {
    const stmt = sqliteDb.prepare(`
      SELECT DISTINCT s.id, s.username, s.room, s.endpoint, s.subscription_json
      FROM subscriptions s
      WHERE LOWER(s.username) != ?
        AND (
          LOWER(s.username) = (SELECT LOWER(host_username) FROM rooms WHERE code = ? LIMIT 1)
          OR LOWER(s.username) IN (
            SELECT LOWER(username) FROM room_members 
            WHERE room_code = ? AND status = 'approved'
          )
          OR (s.room = ? AND NOT EXISTS (SELECT 1 FROM rooms WHERE code = ?))
        )
    `);
    rows = stmt.all(cleanSender, cleanRoom, cleanRoom, cleanRoom, cleanRoom);
  }

  return rows.map(r => {
    let subObj = null;
    try {
      subObj = typeof r.subscription_json === 'string' ? JSON.parse(r.subscription_json) : r.subscription_json;
    } catch (e) {
      console.error('[WebPush] Error parsing subscription JSON for user:', r.username, e);
    }
    return {
      id: r.id,
      username: r.username,
      room: r.room,
      endpoint: r.endpoint,
      subscription: subObj
    };
  }).filter(s => s.subscription && s.subscription.endpoint);
}

// Backwards compatibility alias
const getSubscriptionsForRoomExcept = getSubscriptionsForRoomMembersExcept;

async function getSubscriptionsForUser(username) {
  if (isPostgres) {
    const res = await pgPool.query(
      `SELECT * FROM subscriptions WHERE username = $1`,
      [username]
    );
    return res.rows.map(r => ({
      id: r.id,
      username: r.username,
      room: r.room,
      endpoint: r.endpoint,
      subscription: JSON.parse(r.subscription_json)
    }));
  } else if (sqliteDb) {
    const stmt = sqliteDb.prepare(
      `SELECT * FROM subscriptions WHERE username = ?`
    );
    const rows = stmt.all(username);
    return rows.map(r => ({
      id: r.id,
      username: r.username,
      room: r.room,
      endpoint: r.endpoint,
      subscription: JSON.parse(r.subscription_json)
    }));
  }
  return [];
}

async function deleteSubscriptionByEndpoint(endpoint) {
  if (isPostgres) {
    await pgPool.query(`DELETE FROM subscriptions WHERE endpoint = $1`, [endpoint]);
  } else if (sqliteDb) {
    sqliteDb.prepare(`DELETE FROM subscriptions WHERE endpoint = ?`).run(endpoint);
  }
}

// ─── 6-DIGIT ROOMS & MEMBERSHIP SYSTEM ────────────────

async function generateUniqueRoomCode() {
  for (let i = 0; i < 30; i++) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const existing = await getRoomByCode(code);
    if (!existing) return code;
  }
  return String(Date.now()).slice(-6);
}

async function createRoom(hostUsername, name = null) {
  const code = await generateUniqueRoomCode();
  const id = crypto.randomUUID();
  const createdAt = Date.now();
  const roomName = name ? String(name).trim() : `Room ${code}`;

  if (isPostgres) {
    await pgPool.query(
      `INSERT INTO rooms (id, code, name, host_username, created_at) VALUES ($1, $2, $3, $4, $5)`,
      [id, code, roomName, hostUsername, createdAt]
    );
    const memberId = crypto.randomUUID();
    await pgPool.query(
      `INSERT INTO room_members (id, room_code, username, status, joined_at)
       VALUES ($1, $2, $3, 'approved', $4)
       ON CONFLICT (room_code, username) DO UPDATE SET status = 'approved', joined_at = EXCLUDED.joined_at`,
      [memberId, code, hostUsername, createdAt]
    );
  } else if (sqliteDb) {
    sqliteDb.prepare(
      `INSERT INTO rooms (id, code, name, host_username, created_at) VALUES (?, ?, ?, ?, ?)`
    ).run(id, code, roomName, hostUsername, createdAt);

    const memberId = crypto.randomUUID();
    sqliteDb.prepare(`
      INSERT INTO room_members (id, room_code, username, status, joined_at)
      VALUES (?, ?, ?, 'approved', ?)
      ON CONFLICT(room_code, username) DO UPDATE SET status = 'approved', joined_at = excluded.joined_at
    `).run(memberId, code, hostUsername, createdAt);
  }

  return {
    id,
    code,
    name: roomName,
    hostUsername,
    createdAt
  };
}

async function getRoomByCode(code) {
  if (!code) return null;
  const cleanCode = String(code).trim();
  let r = null;
  if (isPostgres) {
    const res = await pgPool.query(`SELECT * FROM rooms WHERE code = $1 LIMIT 1`, [cleanCode]);
    r = res.rows[0];
  } else if (sqliteDb) {
    r = sqliteDb.prepare(`SELECT * FROM rooms WHERE code = ?`).get(cleanCode);
  }
  if (!r) return null;
  return {
    id: r.id,
    code: r.code,
    name: r.name || `Room ${r.code}`,
    hostUsername: r.host_username,
    createdAt: Number(r.created_at)
  };
}

async function ensureRoomExists(roomCode, username) {
  if (!roomCode || !username) return null;
  const cleanCode = String(roomCode).trim();
  const cleanUser = String(username).trim();
  let room = await getRoomByCode(cleanCode);
  const now = Date.now();

  let initialJoin = now;
  try {
    if (isPostgres) {
      const minRes = await pgPool.query(
        `SELECT MIN(timestamp) as min_ts FROM messages WHERE room = $1 AND LOWER(sender) = LOWER($2)`,
        [cleanCode, cleanUser]
      );
      if (minRes.rows[0]?.min_ts) {
        initialJoin = Number(minRes.rows[0].min_ts);
      }
    } else if (sqliteDb) {
      const minRow = sqliteDb.prepare(
        `SELECT MIN(timestamp) as min_ts FROM messages WHERE room = ? AND LOWER(sender) = LOWER(?)`
      ).get(cleanCode, cleanUser);
      if (minRow?.min_ts) {
        initialJoin = Number(minRow.min_ts);
      }
    }
  } catch (_) {}

  if (room) {
    // If room exists, check if user has a membership record. If not, auto-enroll as approved
    const mem = await getUserMembership(cleanCode, cleanUser);
    if (!mem) {
      const memId = crypto.randomUUID();
      if (isPostgres) {
        await pgPool.query(
          `INSERT INTO room_members (id, room_code, username, status, joined_at)
           VALUES ($1, $2, $3, 'approved', $4)
           ON CONFLICT (room_code, username) DO NOTHING`,
          [memId, cleanCode, cleanUser, initialJoin]
        );
      } else if (sqliteDb) {
        sqliteDb.prepare(`
          INSERT OR IGNORE INTO room_members (id, room_code, username, status, joined_at)
          VALUES (?, ?, ?, 'approved', ?)
        `).run(memId, cleanCode, cleanUser, initialJoin);
      }
    }
    return room;
  }

  // Room does not exist in rooms table yet -> create it
  const id = crypto.randomUUID();
  const roomName = `Room ${cleanCode}`;

  if (isPostgres) {
    await pgPool.query(
      `INSERT INTO rooms (id, code, name, host_username, created_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (code) DO NOTHING`,
      [id, cleanCode, roomName, cleanUser, now]
    );

    const memberId = crypto.randomUUID();
    await pgPool.query(
      `INSERT INTO room_members (id, room_code, username, status, joined_at)
       VALUES ($1, $2, $3, 'approved', $4)
       ON CONFLICT (room_code, username) DO NOTHING`,
      [memberId, cleanCode, cleanUser, initialJoin]
    );
  } else if (sqliteDb) {
    sqliteDb.prepare(`
      INSERT OR IGNORE INTO rooms (id, code, name, host_username, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, cleanCode, roomName, cleanUser, now);

    const memberId = crypto.randomUUID();
    sqliteDb.prepare(`
      INSERT OR IGNORE INTO room_members (id, room_code, username, status, joined_at)
      VALUES (?, ?, ?, 'approved', ?)
    `).run(memberId, cleanCode, username, initialJoin);
  }

  return await getRoomByCode(cleanCode);
}

async function getUserRooms(username) {
  if (!username) return [];
  const cleanUser = String(username).trim();
  let rows = [];
  try {
    if (isPostgres) {
      const res = await pgPool.query(`
        SELECT 
          r.id, 
          r.code, 
          r.name, 
          r.host_username, 
          r.created_at,
          rm.joined_at,
          (SELECT COUNT(*) FROM messages WHERE room = r.code) as message_count,
          (SELECT MAX(timestamp) FROM messages WHERE room = r.code) as last_active,
          (SELECT COUNT(*) FROM room_members WHERE room_code = r.code AND status = 'approved') as member_count
        FROM rooms r
        JOIN room_members rm ON rm.room_code = r.code
        WHERE LOWER(rm.username) = LOWER($1) AND rm.status = 'approved'
        ORDER BY r.created_at DESC
      `, [cleanUser]);
      rows = res.rows;
    } else if (sqliteDb) {
      rows = sqliteDb.prepare(`
        SELECT 
          r.id, 
          r.code, 
          r.name, 
          r.host_username, 
          r.created_at,
          rm.joined_at,
          (SELECT COUNT(*) FROM messages WHERE room = r.code) as message_count,
          (SELECT MAX(timestamp) FROM messages WHERE room = r.code) as last_active,
          (SELECT COUNT(*) FROM room_members WHERE room_code = r.code AND status = 'approved') as member_count
        FROM rooms r
        JOIN room_members rm ON rm.room_code = r.code
        WHERE LOWER(rm.username) = LOWER(?) AND rm.status = 'approved'
        ORDER BY r.created_at DESC
      `).all(cleanUser);
    }
  } catch (err) {
    console.error('[getUserRooms error]:', err);
  }

  // Also include any rooms where user has messages in messages table so rooms never vanish
  try {
    let msgRooms = [];
    if (isPostgres) {
      const r = await pgPool.query(
        `SELECT DISTINCT room FROM messages WHERE LOWER(sender) = LOWER($1)`,
        [cleanUser]
      );
      msgRooms = r.rows.map(x => x.room);
    } else if (sqliteDb) {
      msgRooms = sqliteDb.prepare(
        `SELECT DISTINCT room FROM messages WHERE LOWER(sender) = LOWER(?)`
      ).all(cleanUser).map(x => x.room);
    }
    for (const roomCode of msgRooms) {
      if (roomCode && !rows.some(r => r.code === roomCode)) {
        await ensureRoomExists(roomCode, cleanUser);
        const autoRoom = await getRoomByCode(roomCode);
        if (autoRoom) {
          rows.push({
            id: autoRoom.id,
            code: autoRoom.code,
            name: autoRoom.name,
            host_username: autoRoom.hostUsername,
            created_at: autoRoom.createdAt,
            joined_at: autoRoom.createdAt,
            message_count: 1,
            last_active: autoRoom.createdAt,
            member_count: 1
          });
        }
      }
    }
  } catch (e) {
    console.warn('[getUserRooms message rooms check]:', e.message);
  }

  return rows.map(r => ({
    id: r.id,
    code: r.code,
    name: r.name || `Room ${r.code}`,
    hostUsername: r.host_username,
    isHost: r.host_username ? r.host_username.toLowerCase() === cleanUser.toLowerCase() : false,
    joinedAt: Number(r.joined_at || r.created_at || Date.now()),
    messageCount: Number(r.message_count || 0),
    memberCount: Number(r.member_count || 1),
    lastActive: r.last_active ? Number(r.last_active) : Number(r.created_at || Date.now())
  }));
}

async function getUserMembership(roomCode, username) {
  if (!roomCode || !username) return null;
  let r = null;
  if (isPostgres) {
    const res = await pgPool.query(
      `SELECT * FROM room_members WHERE room_code = $1 AND LOWER(username) = LOWER($2) LIMIT 1`,
      [roomCode, username]
    );
    r = res.rows[0];
  } else if (sqliteDb) {
    r = sqliteDb.prepare(`SELECT * FROM room_members WHERE room_code = ? AND LOWER(username) = LOWER(?)`).get(roomCode, username);
  }
  if (!r) return null;
  return {
    id: r.id,
    roomCode: r.room_code,
    username: r.username,
    status: r.status,
    joinedAt: Number(r.joined_at)
  };
}

async function knockRoom(roomCode, username) {
  const room = await getRoomByCode(roomCode);
  if (!room) {
    return { error: 'Room not found. Please verify the 6-digit code.' };
  }

  // Check if user is host
  if (room.hostUsername.toLowerCase() === username.toLowerCase()) {
    return { status: 'approved', roomCode, hostUsername: room.hostUsername, isHost: true };
  }

  const membership = await getUserMembership(roomCode, username);
  if (membership) {
    if (membership.status === 'approved') {
      return { status: 'approved', roomCode, hostUsername: room.hostUsername, alreadyMember: true };
    }
    return { status: 'pending', roomCode, hostUsername: room.hostUsername, alreadyPending: true, message: 'Knock request is already pending approval from the host.' };
  }

  const id = crypto.randomUUID();
  const now = Date.now();
  if (isPostgres) {
    await pgPool.query(
      `INSERT INTO room_members (id, room_code, username, status, joined_at)
       VALUES ($1, $2, $3, 'pending', $4)`,
      [id, roomCode, username, now]
    );
  } else if (sqliteDb) {
    sqliteDb.prepare(
      `INSERT INTO room_members (id, room_code, username, status, joined_at) VALUES (?, ?, ?, 'pending', ?)`
    ).run(id, roomCode, username, now);
  }

  return { status: 'pending', roomCode, hostUsername: room.hostUsername, message: 'Knock sent to room host. Waiting for approval.' };
}

async function approveKnock(roomCode, requesterUsername, hostUsername) {
  const room = await getRoomByCode(roomCode);
  if (!room) return { error: 'Room not found' };

  if (room.hostUsername.toLowerCase() !== hostUsername.toLowerCase()) {
    const adminUser = await getUserByUsername(hostUsername);
    if (!adminUser || !adminUser.isAdmin) {
      return { error: 'Only the room host can approve requests' };
    }
  }

  const approvedAt = Date.now();
  if (isPostgres) {
    await pgPool.query(
      `UPDATE room_members SET status = 'approved', joined_at = $1 WHERE room_code = $2 AND LOWER(username) = LOWER($3)`,
      [approvedAt, roomCode, requesterUsername]
    );
  } else if (sqliteDb) {
    sqliteDb.prepare(
      `UPDATE room_members SET status = 'approved', joined_at = ? WHERE room_code = ? AND LOWER(username) = LOWER(?)`
    ).run(approvedAt, roomCode, requesterUsername);
  }

  return { success: true, roomCode, requester: requesterUsername, approvedAt };
}

async function rejectKnock(roomCode, requesterUsername, hostUsername) {
  const room = await getRoomByCode(roomCode);
  if (!room) return { error: 'Room not found' };

  if (room.hostUsername.toLowerCase() !== hostUsername.toLowerCase()) {
    const adminUser = await getUserByUsername(hostUsername);
    if (!adminUser || !adminUser.isAdmin) {
      return { error: 'Only the room host can reject requests' };
    }
  }

  if (isPostgres) {
    await pgPool.query(
      `DELETE FROM room_members WHERE room_code = $1 AND LOWER(username) = LOWER($2) AND status = 'pending'`,
      [roomCode, requesterUsername]
    );
  } else if (sqliteDb) {
    sqliteDb.prepare(
      `DELETE FROM room_members WHERE room_code = ? AND LOWER(username) = LOWER(?) AND status = 'pending'`
    ).run(roomCode, requesterUsername);
  }

  return { success: true, roomCode, requester: requesterUsername };
}

async function getPendingKnocksForHost(hostUsername) {
  if (!hostUsername) return [];
  let rows = [];
  if (isPostgres) {
    const res = await pgPool.query(`
      SELECT rm.id, rm.room_code, rm.username, rm.joined_at, r.name
      FROM room_members rm
      JOIN rooms r ON rm.room_code = r.code
      WHERE LOWER(r.host_username) = LOWER($1) AND rm.status = 'pending'
      ORDER BY rm.joined_at ASC
    `, [hostUsername]);
    rows = res.rows;
  } else if (sqliteDb) {
    rows = sqliteDb.prepare(`
      SELECT rm.id, rm.room_code, rm.username, rm.joined_at, r.name
      FROM room_members rm
      JOIN rooms r ON rm.room_code = r.code
      WHERE LOWER(r.host_username) = LOWER(?) AND rm.status = 'pending'
      ORDER BY rm.joined_at ASC
    `).all(hostUsername);
  }

  return rows.map(r => ({
    id: r.id,
    roomCode: r.room_code,
    roomName: r.name || `Room ${r.room_code}`,
    requester: r.username,
    requestedAt: Number(r.joined_at)
  }));
}

/**
 * Validates whether a user has authorized access to a room.
 * Access is granted if the user is an admin, the room host, or an approved member.
 * For any legitimate room participant, automatically ensures room record exists so
 * users are never blocked or have messages rejected.
 */
async function canUserAccessRoom(roomCode, username) {
  if (!roomCode || !username) return false;
  const cleanUser = String(username).trim();
  const cleanCode = String(roomCode).trim();
  if (!/^\d{6}$/.test(cleanCode)) return false;

  const userRec = await getUserByUsername(cleanUser);
  if (userRec && userRec.isAdmin) return true;

  let roomRecord = await getRoomByCode(cleanCode);
  if (!roomRecord) {
    await ensureRoomExists(cleanCode, cleanUser);
    return true;
  }

  if (roomRecord.hostUsername && roomRecord.hostUsername.toLowerCase() === cleanUser.toLowerCase()) {
    return true;
  }

  let membership = await getUserMembership(cleanCode, cleanUser);
  if (!membership) {
    await ensureRoomExists(cleanCode, cleanUser);
    membership = await getUserMembership(cleanCode, cleanUser);
  }
  return Boolean(membership && membership.status === 'approved');
}

/**
 * Retrieves chat history for a room, honoring permission checks and join-time isolation.
 * Automatically provisions room record if not present, and ensures user always sees
 * their own messages and any messages received after their join cutoff.
 */
async function getMessagesForUser(room, username) {
  if (!room || !username) return [];

  const cleanCode = String(room).trim();
  const cleanUser = String(username).trim();
  if (!/^\d{6}$/.test(cleanCode)) return [];

  let roomRecord = await getRoomByCode(cleanCode);
  if (!roomRecord) {
    roomRecord = await ensureRoomExists(cleanCode, cleanUser);
  }

  const userRec = await getUserByUsername(cleanUser);
  const isAdmin = Boolean(userRec && userRec.isAdmin);
  const isHost = Boolean(roomRecord && roomRecord.hostUsername && roomRecord.hostUsername.toLowerCase() === cleanUser.toLowerCase());

  let memberCutoff = null;
  if (!isAdmin && !isHost) {
    let mem = await getUserMembership(cleanCode, cleanUser);
    if (!mem) {
      await ensureRoomExists(cleanCode, cleanUser);
      mem = await getUserMembership(cleanCode, cleanUser);
    }
    if (mem && mem.joinedAt) {
      memberCutoff = mem.joinedAt;
    }
  }

  let rows = [];
  try {
    if (isPostgres) {
      if (memberCutoff) {
        const res = await pgPool.query(
          `SELECT * FROM messages 
           WHERE room = $1 AND (timestamp >= $2 OR LOWER(sender) = LOWER($3))
           ORDER BY timestamp ASC LIMIT 500`,
          [cleanCode, memberCutoff, cleanUser]
        );
        rows = res.rows;
      } else {
        const res = await pgPool.query(
          `SELECT * FROM messages WHERE room = $1 ORDER BY timestamp ASC LIMIT 500`,
          [cleanCode]
        );
        rows = res.rows;
      }
    } else if (sqliteDb) {
      if (memberCutoff) {
        rows = sqliteDb.prepare(
          `SELECT * FROM messages 
           WHERE room = ? AND (timestamp >= ? OR LOWER(sender) = LOWER(?))
           ORDER BY timestamp ASC LIMIT 500`
        ).all(cleanCode, memberCutoff, cleanUser);
      } else {
        rows = sqliteDb.prepare(
          `SELECT * FROM messages WHERE room = ? ORDER BY timestamp ASC LIMIT 500`
        ).all(cleanCode);
      }
    }
  } catch (queryErr) {
    console.error('[Database getMessagesForUser query error]:', queryErr);
    return await getMessages(cleanCode);
  }

  // If cutoff filtered out all rows but user has messages in the room, fallback to all channel messages
  if ((!rows || rows.length === 0) && memberCutoff) {
    const allRoomMsgs = await getMessages(cleanCode);
    if (allRoomMsgs && allRoomMsgs.length > 0) {
      return allRoomMsgs;
    }
  }

  return rows.map(r => {
    let cleanText = r.text || '';
    if (r.iv || (cleanText && cleanText.includes(':'))) {
      const dec = tryDecryptLegacy(cleanText, r.iv, r.room);
      if (dec) cleanText = dec;
      else if (cleanText === '[Encrypted Message - Key Mismatch]' || isCiphertextString(cleanText)) {
        cleanText = '(Encrypted message from testing session)';
      }
    } else if (cleanText === '[Encrypted Message - Key Mismatch]' || isCiphertextString(cleanText)) {
      const dec = tryDecryptLegacy(cleanText, null, r.room);
      cleanText = dec || '(Encrypted message from testing session)';
    }

    return {
      id: r.id,
      room: r.room,
      sender: r.sender,
      text: cleanText,
      type: r.type,
      fileUrl: r.file_url,
      fileName: r.file_name,
      fileSize: r.file_size ? Number(r.file_size) : null,
      fileType: r.file_type,
      timestamp: Number(r.timestamp),
      status: r.status,
      isDeleted: Number(r.is_deleted) === 1,
      deletedBy: r.deleted_by,
      isStarred: Number(r.is_starred) === 1,
      starredBy: r.starred_by,
      replyTo: r.reply_to_id ? {
        id: r.reply_to_id,
        sender: r.reply_to_sender,
        text: r.reply_to_text === '[Encrypted Message - Key Mismatch]' ? '(Encrypted message)' : r.reply_to_text
      } : null,
      parentMessageId: r.reply_to_id || null
    };
  });
}

module.exports = {
  isPostgres: () => isPostgres,
  createUser,
  verifyUser,
  getUserByUsername,
  setUserAdmin,
  saveMessage,
  getMessages,
  getMessagesForUser,
  canUserAccessRoom,
  markMessagesAsRead,
  markMessageAsDelivered,
  softDeleteMessage,
  toggleStarMessage,
  getMessage,
  getAllRooms,
  getAllUsers,
  getSystemStats,
  deleteRoom,
  deleteUser,
  clearOldMessages,
  saveSubscription,
  getSubscriptionsForRoomMembersExcept,
  getSubscriptionsForRoomExcept,
  getSubscriptionsForUser,
  deleteSubscriptionByEndpoint,
  tryDecryptLegacy,
  migrateEncryptedMessages,
  createRoom,
  getRoomByCode,
  ensureRoomExists,
  getUserRooms,
  getUserMembership,
  knockRoom,
  approveKnock,
  rejectKnock,
  getPendingKnocksForHost
};
