const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');
const { registerDeviceToken, emitNotification } = require('../lib/notifications');

// Notifications Router - Push, email, SMS notifications
async function notificationsRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // GET /api/notifications - Get user's notifications
    if (req.method === 'GET' && route === '/api/notifications') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const urlParams = new URLSearchParams(url.search);
      const unreadOnly = urlParams.get('unread') === 'true';

      let query = knex('notifications')
        .where('user_id', auth.userId)
        .orderBy('created_at', 'desc')
        .limit(50);

      if (unreadOnly) {
        query = query.where('is_read', false);
      }

      const notifications = await query;

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(notifications));
      return true;
    }

    // PUT /api/notifications/:id/read - Mark notification as read
    if (req.method === 'PUT' && route.match(/^\/api\/notifications\/\d+\/read$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);

      // Check if notification exists and belongs to user
      const notification = await knex('notifications')
        .where({ id })
        .first();

      if (!notification) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Notification not found' }));
        return true;
      }

      if (notification.user_id !== auth.userId) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden' }));
        return true;
      }

      const [updated] = await knex('notifications')
        .where({ id })
        .update({ is_read: true, read_at: new Date() })
        .returning('*');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return true;
    }

    // POST /api/notifications/read-all - Mark all as read
    if ((req.method === 'POST' || req.method === 'PUT') && route === '/api/notifications/read-all') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const updated = await knex('notifications')
        .where({ user_id: auth.userId, is_read: false })
        .update({ is_read: true, read_at: new Date() });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ updated }));
      return true;
    }

    // GET /api/notifications/unread-count - Get count of unread notifications
    if (req.method === 'GET' && route === '/api/notifications/unread-count') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const result = await knex('notifications')
        .where({ user_id: auth.userId, is_read: false })
        .count('* as count')
        .first();

      const count = parseInt(result.count) || 0;

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ count }));
      return true;
    }

    // GET /api/notifications/preferences - Get notification preferences
    if (req.method === 'GET' && route === '/api/notifications/preferences') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      let prefs = await knex('notification_preferences')
        .where({ user_id: auth.userId })
        .first();

      // Create default preferences if not exists
      if (!prefs) {
        [prefs] = await knex('notification_preferences').insert({
          user_id: auth.userId,
          push_enabled: true,
          email_enabled: true,
          sms_enabled: false,
          order_updates: true,
          delivery_updates: true,
          chat_messages: true,
          promotions: true
        }).returning('*');
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(prefs));
      return true;
    }

    // PUT /api/notifications/preferences - Update notification preferences
    if (req.method === 'PUT' && route === '/api/notifications/preferences') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const updates = JSON.parse(raw || '{}');

      const updateData = {};
      if (updates.push_enabled !== undefined) updateData.push_enabled = updates.push_enabled;
      if (updates.email_enabled !== undefined) updateData.email_enabled = updates.email_enabled;
      if (updates.sms_enabled !== undefined) updateData.sms_enabled = updates.sms_enabled;
      if (updates.order_updates !== undefined) updateData.order_updates = updates.order_updates;
      if (updates.delivery_updates !== undefined) updateData.delivery_updates = updates.delivery_updates;
      if (updates.chat_messages !== undefined) updateData.chat_messages = updates.chat_messages;
      if (updates.promotions !== undefined) updateData.promotions = updates.promotions;
      if (updates.fcm_token !== undefined) updateData.fcm_token = updates.fcm_token;

      // Upsert preferences
      const existing = await knex('notification_preferences')
        .where({ user_id: auth.userId })
        .first();

      let prefs;
      if (existing) {
        [prefs] = await knex('notification_preferences')
          .where({ user_id: auth.userId })
          .update(updateData)
          .returning('*');
      } else {
        [prefs] = await knex('notification_preferences')
          .insert({ user_id: auth.userId, ...updateData })
          .returning('*');
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(prefs));
      return true;
    }

    // POST /api/notifications/register-token - Register FCM device token
    if (req.method === 'POST' && route === '/api/notifications/register-token') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { token, platform } = JSON.parse(raw || '{}');

      if (!token) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'token is required' }));
        return true;
      }

      try {
        await registerDeviceToken(knex, {
          userId: auth.userId,
          provider: 'fcm',
          token,
          platform: platform || 'web'
        });

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'Device token registered successfully' }));
        return true;
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e?.message || 'Failed to register device token' }));
        return true;
      }
    }

    // POST /api/notifications/send - Send notification (internal/admin)
    if (req.method === 'POST' && route === '/api/notifications/send') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { user_ids, type, title, message, data } = JSON.parse(raw || '{}');

      if (!user_ids || !Array.isArray(user_ids) || user_ids.length === 0) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'user_ids array is required' }));
        return true;
      }

      if (!title || !message) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'title and message are required' }));
        return true;
      }

      try {
        const notificationId = await emitNotification(knex, {
          type: type || 'general',
          title,
          message,
          data: data || {},
          userIds: user_ids
        });

        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          message: 'Notification sent successfully',
          notification_id: notificationId
        }));
        return true;
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e?.message || 'Failed to send notification' }));
        return true;
      }
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Notifications Route');
    return true;
  }

  return false;
}

module.exports = { notificationsRouter };
