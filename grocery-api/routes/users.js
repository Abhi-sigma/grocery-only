const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');
const bcrypt = require('bcrypt');

// Users Router - User management (Admin only)
async function usersRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // GET /api/users - List all users with search and pagination (Admin only)
    if (req.method === 'GET' && route === '/api/users') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated || !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      // Pagination parameters
      const page = parseInt(url.query.page) || 1;
      const limit = parseInt(url.query.limit) || 20;
      const offset = (page - 1) * limit;

      // Search parameters
      const search = url.query.search || '';
      const role = url.query.role || '';
      const status = url.query.status || '';

      // Build base query for filtering
      let baseQuery = knex('users');

      // Apply search filter
      if (search) {
        baseQuery = baseQuery.where(function() {
          this.where('email', 'ilike', `%${search}%`)
            .orWhere('first_name', 'ilike', `%${search}%`)
            .orWhere('last_name', 'ilike', `%${search}%`)
            .orWhere('phone', 'ilike', `%${search}%`);
        });
      }

      // Apply role filter
      if (role) {
        baseQuery = baseQuery.where('role', role);
      }

      // Apply status filter
      if (status === 'active') {
        baseQuery = baseQuery.where('is_active', true);
      } else if (status === 'inactive') {
        baseQuery = baseQuery.where('is_active', false);
      }

      // Get total count for pagination
      const [{ count }] = await baseQuery.clone().count('* as count');
      const total = parseInt(count);

      // Get users with pagination
      const users = await baseQuery
        .select(
          'id',
          'email',
          'first_name',
          'last_name',
          'phone',
          'role',
          'is_active',
          'is_admin',
          'email_verified',
          'profile_image_url',
          'created_at'
        )
        .orderBy('created_at', 'desc')
        .limit(limit)
        .offset(offset);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasMore: offset + users.length < total
        }
      }));
      return true;
    }

    // GET /api/users/:id - Get user details (Admin only)
    if (req.method === 'GET' && route.match(/^\/api\/users\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated || !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      
      const user = await knex('users')
        .select(
          'id',
          'email',
          'first_name',
          'last_name',
          'phone',
          'role',
          'is_active',
          'is_admin',
          'email_verified',
          'profile_image_url',
          'created_at'
        )
        .where({ id })
        .first();

      if (!user) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'User not found' }));
        return true;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user }));
      return true;
    }

    // POST /api/users - Create new user (Admin only)
    if (req.method === 'POST' && route === '/api/users') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated || !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const data = JSON.parse(raw || '{}');

      const { email, password, first_name, last_name, phone, role } = data;

      if (!email || !password || !first_name || !last_name) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Email, password, first_name, and last_name are required' }));
        return true;
      }

      // Check if email already exists
      const existing = await knex('users').where({ email }).first();
      if (existing) {
        res.writeHead(409, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Email already exists' }));
        return true;
      }

      // Hash password
      const password_hash = await bcrypt.hash(password, 10);

      // Create user
      const [user] = await knex('users').insert({
        email,
        password_hash,
        first_name,
        last_name,
        phone: phone || null,
        role: role || 'customer',
        is_active: true,
        email_verified: false
      }).returning([
        'id',
        'email',
        'first_name',
        'last_name',
        'phone',
        'role',
        'is_active',
        'is_admin',
        'email_verified'
      ]);

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user }));
      return true;
    }

    // PUT /api/users/:id - Update user (Admin only)
    if (req.method === 'PUT' && route.match(/^\/api\/users\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated || !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const raw = await getRequestBody(req);
      const data = JSON.parse(raw || '{}');

      // Check if user exists
      const existing = await knex('users').where({ id }).first();
      if (!existing) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'User not found' }));
        return true;
      }

      // Build update object
      const updateData = {};
      if (data.first_name !== undefined) updateData.first_name = data.first_name;
      if (data.last_name !== undefined) updateData.last_name = data.last_name;
      if (data.phone !== undefined) updateData.phone = data.phone;
      if (data.role !== undefined) updateData.role = data.role;
      if (data.is_active !== undefined) updateData.is_active = data.is_active;

      // Update password if provided
      if (data.password) {
        updateData.password_hash = await bcrypt.hash(data.password, 10);
      }

      const [user] = await knex('users')
        .where({ id })
        .update(updateData)
        .returning([
          'id',
          'email',
          'first_name',
          'last_name',
          'phone',
          'role',
          'is_active',
          'is_admin',
          'email_verified'
        ]);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user }));
      return true;
    }

    // DELETE /api/users/:id - Delete user (Admin only)
    if (req.method === 'DELETE' && route.match(/^\/api\/users\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated || !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);

      // Check if user exists
      const existing = await knex('users').where({ id }).first();
      if (!existing) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'User not found' }));
        return true;
      }

      // Soft delete by setting is_active to false
      await knex('users').where({ id }).update({ is_active: false });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'User deleted successfully' }));
      return true;
    }

    // POST /api/users/assign-supplier - Assign user to supplier (Admin only)
    if (req.method === 'POST' && route === '/api/users/assign-supplier') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated || !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Admin access required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const data = JSON.parse(raw || '{}');

      const { user_id, supplier_id, role } = data;

      if (!user_id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'user_id is required' }));
        return true;
      }

      // Check if user exists
      const user = await knex('users').where({ id: user_id }).first();
      if (!user) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'User not found' }));
        return true;
      }

      if (supplier_id) {
        // Assigning user to a supplier
        const supplier = await knex('suppliers').where({ id: supplier_id }).first();
        if (!supplier) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Supplier not found' }));
          return true;
        }
        
        // Only allow assignment to active suppliers
        if (supplier.status !== 'active') {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Can only assign users to active suppliers' }));
          return true;
        }

        // Check if assignment already exists
        const existing = await knex('supplier_staff')
          .where({ supplier_id, user_id })
          .first();

        if (existing) {
          // Update existing assignment
          await knex('supplier_staff')
            .where({ supplier_id, user_id })
            .update({
              role: role || 'staff',
              is_active: true
            });
        } else {
          // Create new assignment
          await knex('supplier_staff').insert({
            supplier_id,
            user_id,
            role: role || 'staff',
            is_active: true
          });
        }

        // Update user role to supplier_admin if needed
        if (user.role !== 'supplier_admin') {
          await knex('users')
            .where({ id: user_id })
            .update({ role: 'supplier_admin' });
        }
      } else {
        // Removing supplier assignment - delete from supplier_staff
        await knex('supplier_staff')
          .where({ user_id })
          .delete();
      }

      // Get updated user
      const updatedUser = await knex('users')
        .select(
          'id',
          'email',
          'first_name',
          'last_name',
          'phone',
          'role',
          'is_active'
        )
        .where({ id: user_id })
        .first();

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user: updatedUser }));
      return true;
    }

    return false;
  } catch (error) {
    console.error('[Users Route Error]:', error);
    sendErrorResponse(res, error, 'UsersRoute');
    return true;
  }
}

module.exports = { usersRouter };
