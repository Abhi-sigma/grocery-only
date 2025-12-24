const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');

// Chat Router - Order-based messaging
async function chatRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // GET /api/chat/rooms - Get user's chat rooms
    if (req.method === 'GET' && route === '/api/chat/rooms') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const rooms = await knex('chat_rooms')
        .join('chat_participants', 'chat_rooms.id', 'chat_participants.room_id')
        .leftJoin('orders', 'chat_rooms.order_id', 'orders.id')
        .select(
          'chat_rooms.*',
          'orders.order_number'
        )
        .where('chat_participants.user_id', auth.userId)
        .where('chat_rooms.is_active', true)
        .orderBy('chat_rooms.last_message_at', 'desc');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: rooms }));
      return true;
    }

    // GET /api/chat/rooms/:id/messages - Get messages in room
    if (req.method === 'GET' && route.match(/^\/api\/chat\/rooms\/\d+\/messages$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const roomId = Number(route.split('/')[4]);

      // Check if user is participant
      const participant = await knex('chat_participants')
        .where({ room_id: roomId, user_id: auth.userId })
        .first();

      if (!participant) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not a participant in this room' }));
        return true;
      }

      const messages = await knex('chat_messages')
        .join('users', 'chat_messages.user_id', 'users.id')
        .select(
          'chat_messages.*',
          'users.first_name',
          'users.last_name'
        )
        .where('chat_messages.room_id', roomId)
        .orderBy('chat_messages.created_at', 'asc');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: messages }));
      return true;
    }

    // POST /api/chat/rooms/:id/messages - Send message
    if (req.method === 'POST' && route.match(/^\/api\/chat\/rooms\/\d+\/messages$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const roomId = Number(route.split('/')[4]);

      // Check if user is participant
      const participant = await knex('chat_participants')
        .where({ room_id: roomId, user_id: auth.userId })
        .first();

      if (!participant) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not a participant in this room' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { message, attachments } = JSON.parse(raw || '{}');

      if (!message) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'message is required' }));
        return true;
      }

      const [chatMessage] = await knex('chat_messages').insert({
        room_id: roomId,
        user_id: auth.userId,
        message,
        attachments: attachments ? JSON.stringify(attachments) : null,
        is_read: false
      }).returning('*');

      // Update room last_message_at
      await knex('chat_rooms')
        .where({ id: roomId })
        .update({ last_message_at: new Date() });

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(chatMessage));
      return true;
    }

    // POST /api/chat/rooms - Create chat room for order
    if (req.method === 'POST' && route === '/api/chat/rooms') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { order_id } = JSON.parse(raw || '{}');

      if (!order_id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'order_id is required' }));
        return true;
      }

      // Check if room already exists for this order
      const existing = await knex('chat_rooms')
        .where({ order_id })
        .first();

      if (existing) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(existing));
        return true;
      }

      // Get order details
      const order = await knex('orders').where({ id: order_id }).first();
      if (!order) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Order not found' }));
        return true;
      }

      // Create room
      const [room] = await knex('chat_rooms').insert({
        order_id,
        room_type: 'order',
        is_active: true
      }).returning('*');

      // Add participants (customer and supplier)
      await knex('chat_participants').insert([
        { room_id: room.id, user_id: order.user_id, role: 'customer' },
        // Supplier primary admin will be added when they join
      ]);

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(room));
      return true;
    }

    // PUT /api/chat/messages/:id/read - Mark message as read
    if (req.method === 'PUT' && route.match(/^\/api\/chat\/messages\/\d+\/read$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);

      await knex('chat_messages')
        .where({ id })
        .update({ is_read: true, read_at: new Date() });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Message marked as read' }));
      return true;
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Chat Route');
    return true;
  }

  return false;
}

module.exports = { chatRouter };
