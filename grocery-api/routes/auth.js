const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { sendErrorResponse } = require('../utils/errorHandler');

// Helper functions for auth
function pickUserPublic(user) {
  return {
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    phone: user.phone,
    role: user.role,
    is_admin: user.is_admin,
    is_active: user.is_active,
    email_verified: user.email_verified,
    supplier_id: user.supplier_id,
    profile_image_url: user.profile_image_url
  };
}

function createToken(user, jwtSecret) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role || 'customer',
      is_admin: !!user.is_admin,
      supplier_id: user.supplier_id
    },
    jwtSecret,
    { expiresIn: '7d' }
  );
}

// Router for auth endpoints
async function authRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils } = ctx;
  const { getRequestBody, getBearerToken } = utils;

  try {
    // POST /api/auth/register
    if (req.method === 'POST' && route === '/api/auth/register') {
      const body = await getRequestBody(req);
      const { email, password, first_name, last_name, phone } = JSON.parse(body || '{}');
      
      if (!email || !password) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'email and password are required' }));
        return true;
      }
      
      const existing = await knex('users').where({ email }).first();
      if (existing) {
        res.writeHead(409, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Email already registered' }));
        return true;
      }
      
      const password_hash = await bcrypt.hash(password, 10);
      const safeFirstName = (first_name && String(first_name).trim()) || (email && email.split('@')[0]) || 'User';
      const safeLastName = (last_name && String(last_name).trim()) || '';
      
      const [result] = await knex('users').insert({ 
        email, 
        password_hash, 
        first_name: safeFirstName, 
        last_name: safeLastName, 
        phone, 
        is_admin: false,
        role: 'customer'
      }).returning('*');
      
      const user = result;
      const token = createToken(user, jwtSecret);
      
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user: pickUserPublic(user), token }));
      return true;
    }

    // POST /api/auth/login
    if (req.method === 'POST' && route === '/api/auth/login') {
      const raw = await getRequestBody(req);
      const { email, password } = JSON.parse(raw || '{}');
      
      if (!email || !password) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'email and password are required' }));
        return true;
      }
      
      const user = await knex('users').where({ email }).first();
      
      if (!user) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid credentials' }));
        return true;
      }
      
      const ok = await bcrypt.compare(password, user.password_hash);
      
      if (!ok) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid credentials' }));
        return true;
      }
      
      // Check if user is primary admin of any suppliers
      const supplier = await knex('suppliers').where({ primary_admin_user_id: user.id }).first();
      if (supplier) {
        user.supplier_id = supplier.id;
      }
      
      // If not primary admin, check if user is in supplier_staff table
      if (!user.supplier_id && user.role === 'supplier_admin') {
        const staffRecord = await knex('supplier_staff')
          .where({ user_id: user.id })
          .first();
        
        if (staffRecord) {
          user.supplier_id = staffRecord.supplier_id;
        }
      }
      
      const token = createToken(user, jwtSecret);
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user: pickUserPublic(user), token }));
      return true;
    }

    // POST /api/auth/impersonate-supplier
    if (req.method === 'POST' && route === '/api/auth/impersonate-supplier') {
      const token = getBearerToken(req);
      if (!token) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Missing Authorization header' }));
        return true;
      }
      
      let payload;
      try { 
        payload = jwt.verify(token, jwtSecret); 
      } catch (err) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid token' }));
        return true;
      }
      
      const raw = await getRequestBody(req);
      const { supplier_id } = JSON.parse(raw || '{}');
      
      if (!supplier_id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'supplier_id is required' }));
        return true;
      }
      
      const staff = await knex('supplier_staff')
        .where({ supplier_id: Number(supplier_id), user_id: payload.sub })
        .first();
      
      if (!staff) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not staff for this supplier' }));
        return true;
      }
      
      const staff_role = String(staff.role || '').toLowerCase();
      
      if (!['owner','manager','staff','viewer'].includes(staff_role)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid staff role' }));
        return true;
      }
      
      // Create impersonation token
      const impersonation = { type: 'supplier', supplier_id: Number(supplier_id), staff_role };
      const impersonationPayload = {
        sub: payload.sub,
        email: payload.email,
        is_admin: !!payload.is_admin,
        role: payload.role || 'customer',
        staff_impersonation: impersonation,
      };
      
      const impersonationToken = jwt.sign(impersonationPayload, jwtSecret, { expiresIn: '1h' });
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ token: impersonationToken, staff_role }));
      return true;
    }

    // GET /api/auth/profile or /api/auth/me
    if (req.method === 'GET' && (route === '/api/auth/profile' || route === '/api/auth/me')) {
      const token = getBearerToken(req);
      if (!token) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Missing Authorization header' }));
        return true;
      }
      
      let payload;
      try {
        payload = jwt.verify(token, jwtSecret);
      } catch (_) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid token' }));
        return true;
      }
      
      const user = await knex('users').where({ id: payload.sub }).first();
      if (!user) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'User not found' }));
        return true;
      }
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user: pickUserPublic(user) }));
      return true;
    }
    
  } catch (error) {
    sendErrorResponse(res, error, 'Auth Route');
    return true;
  }

  return false;
}

module.exports = { authRouter };
