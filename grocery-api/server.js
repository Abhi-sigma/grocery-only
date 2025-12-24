const http = require('http');
const url = require('url');

// Load environment-specific .env file
const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
require('dotenv').config({ path: envFile });

// Database
const knex = require('knex')(require('./knexfile')[process.env.NODE_ENV || 'development']);

// Configuration
const PORT = process.env.PORT || 3007;
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret-key';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:3008').split(',');

// Stripe configuration
let stripe = null;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_CURRENCY = process.env.STRIPE_CURRENCY || 'aud';

if (STRIPE_SECRET_KEY) {
  try {
    stripe = require('stripe')(STRIPE_SECRET_KEY);
    console.log('✅ Stripe initialized');
  } catch (e) {
    console.warn('⚠️  Stripe SDK not installed. Run: npm install stripe');
  }
} else {
  console.warn('⚠️  STRIPE_SECRET_KEY not configured. Payment features disabled.');
}

// Utilities
const { sendErrorResponse } = require('./utils/errorHandler');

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

// Context object passed to all routes
const ctx = {
  knex,
  jwtSecret: JWT_SECRET,
  stripe,
  stripeCurrency: STRIPE_CURRENCY,
  utils: {
    getBearerToken,
    getRequestBody
  }
};

// Import routes
const { authRouter } = require('./routes/auth');
const { productsRouter } = require('./routes/products');
const { ordersRouter } = require('./routes/orders');
const { staffRouter } = require('./routes/staff');
const { suppliersRouter } = require('./routes/suppliers');
const { cartRouter } = require('./routes/cart');
const { categoriesRouter } = require('./routes/categories');
const { driversRouter } = require('./routes/drivers');
const { chatRouter } = require('./routes/chat');
const { notificationsRouter } = require('./routes/notifications');
const { usersRouter } = require('./routes/users');
const { paymentsRouter } = require('./routes/payments');
const { supplierSettingsRouter } = require('./routes/supplierSettings');

// Create HTTP server
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname.toLowerCase();

  // CORS headers
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    // Health check
    if (pathname === '/health' || pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'ok',
        service: 'grocery-api',
        version: '1.0.0',
        timestamp: new Date().toISOString()
      }));
      return;
    }

    // Route to appropriate handler
    if (await authRouter(req, res, parsedUrl, ctx)) return;
    if (await usersRouter(req, res, parsedUrl, ctx)) return;
    if (await productsRouter(req, res, parsedUrl, ctx)) return;
    if (await ordersRouter(req, res, parsedUrl, ctx)) return;
    if (await paymentsRouter(req, res, parsedUrl, ctx)) return;
    if (await staffRouter(req, res, parsedUrl, ctx)) return;
    if (await supplierSettingsRouter(req, res, parsedUrl, ctx)) return;
    if (await suppliersRouter(req, res, parsedUrl, ctx)) return;
    if (await cartRouter(req, res, parsedUrl, ctx)) return;
    if (await categoriesRouter(req, res, parsedUrl, ctx)) return;
    if (await driversRouter(req, res, parsedUrl, ctx)) return;
    if (await chatRouter(req, res, parsedUrl, ctx)) return;
    if (await notificationsRouter(req, res, parsedUrl, ctx)) return;

    // 404 Not Found
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));

  } catch (error) {
    console.error('[SERVER ERROR]:', error);
    sendErrorResponse(res, error, 'Server');
  }
});

// Start server
server.listen(PORT, () => {
  console.log('');
  console.log('🚀 Grocery Delivery API');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`📡 Server running on http://localhost:${PORT}`);
  console.log(`🗄️  Database: ${process.env.DB_NAME || 'grocery_db'}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');
  console.log('📋 Available endpoints:');
  console.log('  GET  /health - Health check');
  console.log('  POST /api/auth/register - Register user');
  console.log('  POST /api/auth/login - Login');
  console.log('  (More routes coming...)');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    knex.destroy();
  });
});
