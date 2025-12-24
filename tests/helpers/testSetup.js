/**
 * Test Setup Helper
 * Provides utilities for testing the Grocery API
 */

const http = require('http');
const url = require('url');
require('dotenv').config({ path: '.env.test' });

// Use test database
const knex = require('knex')({
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'grocery_test',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres'
  }
});

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

// Stripe configuration
const Stripe = require('stripe');
const stripe = process.env.STRIPE_SECRET_KEY ? Stripe(process.env.STRIPE_SECRET_KEY) : null;
const stripeCurrency = process.env.STRIPE_CURRENCY || 'aud';

// Helper functions
function getBearerToken(req) {
  const auth = req.headers.authorization || req.headers.Authorization;
  return auth && auth.startsWith('Bearer ') ? auth.slice(7) : null;
}

async function getRequestBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => resolve(body));
  });
}

// Context object
const ctx = {
  knex,
  jwtSecret: JWT_SECRET,
  stripe,
  stripeCurrency,
  utils: {
    getBearerToken,
    getRequestBody
  }
};

// Import routes
const { authRouter } = require('../../grocery-api/routes/auth');
const { usersRouter } = require('../../grocery-api/routes/users');
const { productsRouter } = require('../../grocery-api/routes/products');
const { ordersRouter } = require('../../grocery-api/routes/orders');
const { staffRouter } = require('../../grocery-api/routes/staff');
const { suppliersRouter } = require('../../grocery-api/routes/suppliers');
const { cartRouter } = require('../../grocery-api/routes/cart');
const { categoriesRouter } = require('../../grocery-api/routes/categories');
const { driversRouter } = require('../../grocery-api/routes/drivers');
const { chatRouter } = require('../../grocery-api/routes/chat');
const { notificationsRouter } = require('../../grocery-api/routes/notifications');

// Simple error handler for test server
function sendErrorResponse(res, error, context = 'Server') {
  console.error(`[${context} ERROR]:`, error);
  res.writeHead(500, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: error.message || 'Internal server error' }));
}

// Create test server
function createTestServer() {
  return http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname.toLowerCase();

    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    try {
      // Health check
      if (pathname === '/health' || pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok' }));
        return;
      }

      // Route to appropriate handler
      if (await authRouter(req, res, parsedUrl, ctx)) return;
      if (await usersRouter(req, res, parsedUrl, ctx)) return;
      if (await productsRouter(req, res, parsedUrl, ctx)) return;
      if (await ordersRouter(req, res, parsedUrl, ctx)) return;
      if (await staffRouter(req, res, parsedUrl, ctx)) return;
      if (await suppliersRouter(req, res, parsedUrl, ctx)) return;
      if (await cartRouter(req, res, parsedUrl, ctx)) return;
      if (await categoriesRouter(req, res, parsedUrl, ctx)) return;
      if (await driversRouter(req, res, parsedUrl, ctx)) return;
      if (await chatRouter(req, res, parsedUrl, ctx)) return;
      if (await notificationsRouter(req, res, parsedUrl, ctx)) return;

      // 404
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));

    } catch (error) {
      console.error('[TEST SERVER ERROR]:', error);
      sendErrorResponse(res, error, 'TestServer');
    }
  });
}

// Database helpers
async function cleanDatabase() {
  // Clean tables in reverse order of dependencies
  await knex('cart_items').del();
  await knex('order_items').del();
  await knex('orders').del();
  await knex('products').del();
  await knex('supplier_staff').del();
  await knex('suppliers').del();
  await knex('categories').del();
  await knex('addresses').del();
  await knex('users').del();
}

async function createSuperAdmin() {
  const bcrypt = require('bcrypt');
  
  // Check if admin already exists
  const existing = await knex('users').where({ email: 'admin@test.com' }).first();
  if (existing) {
    return existing;
  }
  
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const [user] = await knex('users').insert({
    email: 'admin@test.com',
    password_hash: hashedPassword,
    first_name: 'Super',
    last_name: 'Admin',
    phone: '0400000000',
    role: 'superadmin',
    is_active: true,
    email_verified: true,
    is_admin: true
  }).returning('*');

  return user;
}

async function createCategory(name = 'Test Category') {
  const [category] = await knex('categories').insert({
    name,
    description: `${name} description`,
    is_active: true
  }).returning('*');

  return category;
}

module.exports = {
  createTestServer,
  knex,
  ctx,
  cleanDatabase,
  createSuperAdmin,
  createCategory
};
