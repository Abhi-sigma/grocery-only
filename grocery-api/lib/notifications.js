// lib/notifications.js
// Notification utilities: Firebase Admin init, DB helpers, auth helpers

const jwt = require('jsonwebtoken');
let admin;

/**
 * Initialize Firebase Admin SDK for push notifications
 */
function initFirebase() {
  if (admin) return admin;
  
  try {
    // Lazy require to avoid hard dependency if not used
    admin = require('firebase-admin');
  } catch (e) {
    console.warn('[notifications] firebase-admin not installed. Run: npm i firebase-admin');
    return null;
  }

  if (admin.apps && admin.apps.length) return admin;

  const {
    FIREBASE_PROJECT_ID,
    FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY,
  } = process.env;

  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
    console.warn('[notifications] Missing Firebase env vars. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY');
    return admin;
  }

  const privateKey = FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');

  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: FIREBASE_PROJECT_ID,
        clientEmail: FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
    });
    console.log('[notifications] Firebase initialized');
  } catch (e) {
    // If already initialized or invalid creds
    if (!String(e.message || '').includes('already exists')) {
      console.warn('[notifications] Firebase init error:', e.message);
    }
  }
  
  return admin;
}

/**
 * Register or update device token for push notifications
 * @param {Object} knex - Knex instance
 * @param {Object} params - { userId, provider, token, platform }
 */
async function registerDeviceToken(knex, { userId, provider = 'fcm', token, platform = 'web' }) {
  if (!userId || !token) throw new Error('userId and token required');
  
  // Use upsert to handle duplicates atomically
  // PostgreSQL: INSERT ... ON CONFLICT ... DO UPDATE
  // SQLite: INSERT OR REPLACE (handled by knex)
  try {
    const existing = await knex('device_tokens').where({ provider, token }).first();
    if (existing) {
      await knex('device_tokens')
        .where({ id: existing.id })
        .update({ 
          user_id: userId, 
          platform, 
          last_seen_at: knex.fn.now() 
        });
      return existing.id;
    }
    
    const [result] = await knex('device_tokens')
      .insert({ 
        user_id: userId, 
        provider, 
        token, 
        platform,
        last_seen_at: knex.fn.now()
      })
      .returning('id');
    
    return result?.id || result;
  } catch (error) {
    // Handle race condition: if insert fails due to duplicate, try update
    if (error.message && error.message.includes('duplicate key')) {
      const existing = await knex('device_tokens').where({ provider, token }).first();
      if (existing) {
        await knex('device_tokens')
          .where({ id: existing.id })
          .update({ 
            user_id: userId, 
            platform, 
            last_seen_at: knex.fn.now() 
          });
        return existing.id;
      }
    }
    throw error;
  }
}

/**
 * Emit notification to users with optional push delivery
 * @param {Object} knex - Knex instance
 * @param {Object} params - { type, title, body, data, userIds, excludePushUserIds }
 */
async function emitNotification(knex, { 
  type, 
  title, 
  body, 
  data = {}, 
  userIds = [], 
  excludePushUserIds = [] 
}) {
  if (!Array.isArray(userIds) || userIds.length === 0) throw new Error('userIds required');

  // Insert one notification per user directly into the notifications table
  const now = new Date();
  const notifRows = userIds.map((uid) => ({
    user_id: uid,
    recipient_type: 'user',
    title: title || '',
    message: body || '',
    type: type || 'general',
    priority: 'normal',
    metadata: JSON.stringify(data || {}),
    send_push: true,
    send_email: false,
    send_sms: false,
    show_in_app: true,
    is_read: false,
    is_sent: false,
    is_delivered: false,
    created_at: now,
    updated_at: now,
  }));

  const insertedIds = await knex('notifications').insert(notifRows);

  // Send push via FCM if available
  const fcm = initFirebase();
  if (fcm && fcm.messaging) {
    let targetUserIds = Array.isArray(userIds) ? userIds.slice() : [];
    const excludeSet = new Set(Array.isArray(excludePushUserIds) ? excludePushUserIds : []);
    if (excludeSet.size) {
      targetUserIds = targetUserIds.filter((uid) => !excludeSet.has(uid));
    }

    if (targetUserIds.length) {
      const tokensRows = await knex('device_tokens')
        .whereIn('user_id', targetUserIds)
        .andWhere({ provider: 'fcm' });
      const tokens = tokensRows.map((r) => r.token).filter(Boolean);
      if (tokens.length) {
        const payload = {
          notification: { title, body },
          data: Object.fromEntries(Object.entries(data || {}).map(([k, v]) => [String(k), String(v)])),
        };
        try {
          await fcm.messaging().sendEachForMulticast({ tokens, ...payload });
          const sentAt = new Date();
          await knex('notifications')
            .whereIn('id', insertedIds)
            .update({ is_sent: true, sent_at: sentAt, is_delivered: true, delivered_at: sentAt, updated_at: sentAt });
        } catch (e) {
          console.warn('[notifications] FCM send error:', e.message);
        }
      }
    }
  }

  // Return the first inserted id for compatibility with callers
  return Array.isArray(insertedIds) ? insertedIds[0] : insertedIds;
}

/**
 * Verify system JWT for internal API calls
 * @param {string} token - JWT token
 */
function verifyServiceJwt(token) {
  const secret = process.env.SYSTEM_JWT_SECRET;
  if (!secret) return null;
  
  try {
    const payload = jwt.verify(token, secret);
    if (payload && payload.role === 'system') return payload;
    return null;
  } catch (_) {
    return null;
  }
}

/**
 * Extract authentication from request (user or system JWT)
 * @param {Object} req - HTTP request
 * @param {string} userJwtSecret - User JWT secret
 */
function extractAuth(req, userJwtSecret) {
  const auth = req.headers['authorization'] || req.headers['Authorization'];
  if (!auth || !auth.startsWith('Bearer ')) return { user: null, system: null };
  
  const token = auth.slice('Bearer '.length);

  // Try system JWT first
  const system = verifyServiceJwt(token);
  if (system) return { user: null, system };

  // Fallback to user JWT
  if (!userJwtSecret) return { user: null, system: null };
  
  try {
    const user = jwt.verify(token, userJwtSecret);
    return { user, system: null };
  } catch (_) {
    return { user: null, system: null };
  }
}

module.exports = {
  initFirebase,
  registerDeviceToken,
  emitNotification,
  extractAuth,
  verifyServiceJwt
};
