const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');

// Drivers Router - Delivery driver management
async function driversRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // POST /api/drivers/register - Register as driver
    if (req.method === 'POST' && route === '/api/drivers/register') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      // Check if already a driver
      const existing = await knex('drivers').where({ user_id: auth.userId }).first();
      if (existing) {
        res.writeHead(409, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Already registered as driver' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const {
        license_number,
        license_expiry,
        vehicle_type,
        vehicle_make,
        vehicle_model,
        vehicle_color,
        vehicle_plate
      } = JSON.parse(raw || '{}');

      if (!license_number || !vehicle_type) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'license_number and vehicle_type are required' }));
        return true;
      }

      const [driver] = await knex('drivers').insert({
        user_id: auth.userId,
        license_number,
        license_expiry: license_expiry || null,
        vehicle_type,
        vehicle_make: vehicle_make || null,
        vehicle_model: vehicle_model || null,
        vehicle_color: vehicle_color || null,
        vehicle_plate: vehicle_plate || null,
        status: 'pending',
        is_available: false,
        rating: 5.0,
        total_deliveries: 0,
        total_earnings: 0
      }).returning('*');

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(driver));
      return true;
    }

    // GET /api/drivers/me - Get my driver profile
    if (req.method === 'GET' && route === '/api/drivers/me') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const driver = await knex('drivers')
        .join('users', 'drivers.user_id', 'users.id')
        .select(
          'drivers.*',
          'users.first_name',
          'users.last_name',
          'users.email',
          'users.phone'
        )
        .where('drivers.user_id', auth.userId)
        .first();

      if (!driver) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Driver profile not found' }));
        return true;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(driver));
      return true;
    }

    // PUT /api/drivers/availability - Set availability
    if (req.method === 'PUT' && route === '/api/drivers/availability') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const driver = await knex('drivers').where({ user_id: auth.userId }).first();
      if (!driver) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Driver profile not found' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { is_available } = JSON.parse(raw || '{}');

      await knex('drivers')
        .where({ id: driver.id })
        .update({ is_available: !!is_available });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Availability updated', is_available: !!is_available }));
      return true;
    }

    // GET /api/deliveries/available - Get available deliveries for driver
    if (req.method === 'GET' && route === '/api/deliveries/available') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const driver = await knex('drivers').where({ user_id: auth.userId }).first();
      if (!driver) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Driver profile not found' }));
        return true;
      }

      const deliveries = await knex('deliveries')
        .join('orders', 'deliveries.order_id', 'orders.id')
        .join('suppliers', 'deliveries.supplier_id', 'suppliers.id')
        .select(
          'deliveries.*',
          'orders.order_number',
          'orders.total',
          'suppliers.business_name as supplier_name'
        )
        .where('deliveries.status', 'pending')
        .orderBy('deliveries.created_at', 'desc');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: deliveries }));
      return true;
    }

    // POST /api/deliveries/:id/accept - Accept delivery
    if (req.method === 'POST' && route.match(/^\/api\/deliveries\/\d+\/accept$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const driver = await knex('drivers').where({ user_id: auth.userId }).first();
      if (!driver) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Driver profile not found' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const delivery = await knex('deliveries').where({ id }).first();

      if (!delivery) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Delivery not found' }));
        return true;
      }

      if (delivery.status !== 'pending') {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Delivery already assigned' }));
        return true;
      }

      const [updated] = await knex('deliveries')
        .where({ id })
        .update({
          driver_id: driver.id,
          status: 'accepted',
          accepted_at: new Date()
        })
        .returning('*');

      // Update order status
      await knex('orders')
        .where({ id: delivery.order_id })
        .update({ status: 'out_for_delivery' });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return true;
    }

    // PUT /api/deliveries/:id/status - Update delivery status
    if (req.method === 'PUT' && route.match(/^\/api\/deliveries\/\d+\/status$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const driver = await knex('drivers').where({ user_id: auth.userId }).first();
      if (!driver) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Driver profile not found' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const delivery = await knex('deliveries').where({ id }).first();

      if (!delivery) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Delivery not found' }));
        return true;
      }

      if (delivery.driver_id !== driver.id) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not your delivery' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { status } = JSON.parse(raw || '{}');

      const validStatuses = ['accepted', 'picked_up', 'in_transit', 'delivered', 'failed'];
      if (!validStatuses.includes(status)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid status' }));
        return true;
      }

      const updateData = { status };
      if (status === 'picked_up') updateData.picked_up_at = new Date();
      if (status === 'delivered') {
        updateData.delivered_at = new Date();
        // Update driver stats
        await knex('drivers')
          .where({ id: driver.id })
          .increment('total_deliveries', 1)
          .increment('total_earnings', delivery.driver_earnings || 0);
      }

      const [updated] = await knex('deliveries')
        .where({ id })
        .update(updateData)
        .returning('*');

      // Update order status
      if (status === 'delivered') {
        await knex('orders')
          .where({ id: delivery.order_id })
          .update({ status: 'delivered', delivered_at: new Date() });
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return true;
    }

    // GET /api/drivers/deliveries - Get my deliveries
    if (req.method === 'GET' && route === '/api/drivers/deliveries') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const driver = await knex('drivers').where({ user_id: auth.userId }).first();
      if (!driver) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Driver profile not found' }));
        return true;
      }

      const deliveries = await knex('deliveries')
        .join('orders', 'deliveries.order_id', 'orders.id')
        .join('suppliers', 'deliveries.supplier_id', 'suppliers.id')
        .select(
          'deliveries.*',
          'orders.order_number',
          'orders.total',
          'suppliers.business_name as supplier_name'
        )
        .where('deliveries.driver_id', driver.id)
        .orderBy('deliveries.created_at', 'desc');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: deliveries }));
      return true;
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Drivers Route');
    return true;
  }

  return false;
}

module.exports = { driversRouter };
