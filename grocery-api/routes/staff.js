const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');

// Staff Router - Supplier staff management
async function staffRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // POST /api/suppliers/:id/staff - Add staff member to supplier
    if (req.method === 'POST' && route.match(/^\/api\/suppliers\/\d+\/staff$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const supplier_id = Number(route.split('/')[3]);
      
      const raw = await getRequestBody(req);
      const { user_id, user_email, role, pin } = JSON.parse(raw || '{}');

      if ((!user_id && !user_email) || !role) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'user_id (or user_email) and role are required' }));
        return true;
      }

      // Check if requester is supplier admin
      if (!auth.isSupplierAdmin(supplier_id) && !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Only supplier admins can add staff' }));
        return true;
      }

      // Check if user exists
      let resolvedUserId = user_id;
      if (!resolvedUserId && user_email) {
        const byEmail = await knex('users').whereRaw('LOWER(email) = LOWER(?)', [user_email]).first();
        if (!byEmail) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'User not found' }));
          return true;
        }
        resolvedUserId = byEmail.id;
      }

      const user = await knex('users').where({ id: resolvedUserId }).first();
      if (!user) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'User not found' }));
        return true;
      }

      // Check if already staff
      const existing = await knex('supplier_staff')
        .where({ supplier_id, user_id: resolvedUserId })
        .first();

      if (existing) {
        res.writeHead(409, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'User is already staff for this supplier' }));
        return true;
      }

      const [staff] = await knex('supplier_staff').insert({
        supplier_id,
        user_id: resolvedUserId,
        role,
        pin: pin || null,
        is_active: true
      }).returning('*');

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(staff));
      return true;
    }

    // GET /api/suppliers/:id/staff - List supplier staff
    if (req.method === 'GET' && route.match(/^\/api\/suppliers\/\d+\/staff$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const supplierId = Number(route.split('/')[3]);

      // Check access
      if (!auth.canAccessSupplier(supplierId) && !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to view staff' }));
        return true;
      }

      const staff = await knex('supplier_staff')
        .join('users', 'supplier_staff.user_id', 'users.id')
        .where('supplier_staff.supplier_id', supplierId)
        .select(
          'supplier_staff.*',
          'users.email',
          'users.first_name',
          'users.last_name',
          'users.phone'
        )
        .orderBy('supplier_staff.created_at', 'desc');

      const staffResponse = (staff || []).map((s) => {
        const firstName = s.first_name || '';
        const lastName = s.last_name || '';
        const fullName = `${firstName} ${lastName}`.trim();

        return {
          ...s,
          user_email: s.email,
          user_name: fullName || s.email
        };
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: staffResponse }));
      return true;
    }

    // PUT /api/suppliers/staff/:id/role - Update staff role
    if (req.method === 'PUT' && route.match(/^\/api\/suppliers\/staff\/\d+\/role$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[4]);
      const staff = await knex('supplier_staff').where({ id }).first();

      if (!staff) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Staff member not found' }));
        return true;
      }

      // Check if requester is supplier admin
      if (!auth.isSupplierAdmin(staff.supplier_id) && !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Only supplier admins can update staff roles' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { role } = JSON.parse(raw || '{}');

      const validRoles = ['owner', 'manager', 'staff', 'viewer'];
      if (!validRoles.includes(role)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid role' }));
        return true;
      }

      const [updated] = await knex('supplier_staff')
        .where({ id })
        .update({ role })
        .returning('*');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return true;
    }

    // DELETE /api/suppliers/staff/:id - Remove staff member
    if (req.method === 'DELETE' && route.match(/^\/api\/suppliers\/staff\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[4]);
      const staff = await knex('supplier_staff').where({ id }).first();

      if (!staff) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Staff member not found' }));
        return true;
      }

      // Check if requester is supplier admin
      if (!auth.isSupplierAdmin(staff.supplier_id) && !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Only supplier admins can remove staff' }));
        return true;
      }

      await knex('supplier_staff').where({ id }).delete();

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Staff member removed successfully' }));
      return true;
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Staff Route');
    return true;
  }

  return false;
}

module.exports = { staffRouter };
