const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');
const { emitNotification } = require('../lib/notifications');
const {
  ensureStripeCustomerForUser,
  attachPaymentMethodIfNeeded,
  getCustomerPaymentMethods,
  createSetupIntent,
  createPaymentIntent,
  mapStripeStatus
} = require('../lib/stripeHelpers');

// Payments Router - Stripe payment processing for grocery orders
async function paymentsRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils, stripe, stripeCurrency } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // POST /api/payments/setup-intent - Create SetupIntent to save a card
    if (req.method === 'POST' && route === '/api/payments/setup-intent') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      if (!stripe) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Stripe is not configured on the server' }));
        return true;
      }

      try {
        const customerId = await ensureStripeCustomerForUser(stripe, knex, auth.userId);
        const setupIntent = await createSetupIntent(stripe, customerId);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ client_secret: setupIntent.client_secret }));
        return true;
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e?.message || 'Failed to create SetupIntent' }));
        return true;
      }
    }

    // GET /api/payments/methods - Get user's saved payment methods
    if (req.method === 'GET' && route === '/api/payments/methods') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      if (!stripe) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ payment_methods: [] }));
        return true;
      }

      try {
        const user = await knex('users').where({ id: auth.userId }).first();
        
        if (!user.stripe_customer_id) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ payment_methods: [] }));
          return true;
        }

        const methods = await getCustomerPaymentMethods(stripe, user.stripe_customer_id);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ payment_methods: methods }));
        return true;
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e?.message || 'Failed to retrieve payment methods' }));
        return true;
      }
    }

    // POST /api/payments/orders/:orderId/pay - Process payment for an order
    if (req.method === 'POST' && route.match(/^\/api\/payments\/orders\/\d+\/pay$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      if (!stripe) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Stripe is not configured on the server' }));
        return true;
      }

      const orderId = Number(route.split('/')[4]);
      
      const raw = await getRequestBody(req);
      const { payment_method_id } = JSON.parse(raw || '{}');

      if (!payment_method_id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'payment_method_id is required' }));
        return true;
      }

      // Get order
      const order = await knex('orders').where({ id: orderId }).first();
      if (!order) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Order not found' }));
        return true;
      }

      // Verify ownership
      if (order.user_id !== auth.userId) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to pay for this order' }));
        return true;
      }

      // Check if already paid
      if (order.status !== 'pending') {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Order is not in pending status' }));
        return true;
      }

      try {
        const customerId = await ensureStripeCustomerForUser(stripe, knex, auth.userId);
        await attachPaymentMethodIfNeeded(stripe, payment_method_id, customerId);

        // Create payment intent
        const paymentIntent = await createPaymentIntent(stripe, {
          amount: order.total,
          currency: stripeCurrency || 'aud',
          customerId,
          paymentMethodId: payment_method_id,
          orderId: order.id,
          supplierId: order.supplier_id
        });

        const paymentStatus = mapStripeStatus(paymentIntent.status);
        const orderStatus = paymentStatus === 'succeeded' ? 'confirmed' : 'pending';

        // Update order with payment info
        await knex('orders').where({ id: orderId }).update({
          status: orderStatus,
          updated_at: new Date()
        });

        // Record payment
        await knex('payments').insert({
          order_id: orderId,
          user_id: auth.userId,
          amount: order.total,
          currency: stripeCurrency || 'AUD',
          status: paymentStatus,
          stripe_payment_intent_id: paymentIntent.id,
          payment_method: 'card',
          metadata: JSON.stringify({
            payment_method_id,
            supplier_id: order.supplier_id
          })
        });

        // Send notification if payment succeeded
        if (paymentStatus === 'succeeded') {
          try {
            await emitNotification(knex, {
              type: 'order_confirmed',
              title: 'Order Confirmed',
              message: `Your order #${order.order_number} has been confirmed and is being prepared.`,
              data: { order_id: String(orderId), supplier_id: String(order.supplier_id) },
              userIds: [auth.userId]
            });
          } catch (e) {
            console.warn('[payments] Failed to send notification:', e.message);
          }
        }

        const updatedOrder = await knex('orders').where({ id: orderId }).first();
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          order: updatedOrder,
          payment_status: paymentStatus,
          payment_intent_id: paymentIntent.id
        }));
        return true;
      } catch (e) {
        console.error('[payments] Payment processing error:', e.message);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e?.message || 'Payment processing failed' }));
        return true;
      }
    }

    // GET /api/payments/orders/:orderId - Get payment info for an order
    if (req.method === 'GET' && route.match(/^\/api\/payments\/orders\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const orderId = Number(route.split('/')[4]);
      
      const payment = await knex('payments')
        .where({ order_id: orderId })
        .first();

      if (!payment) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payment not found' }));
        return true;
      }

      // Verify access
      const order = await knex('orders').where({ id: orderId }).first();
      if (!order || (order.user_id !== auth.userId && !auth.isAdmin)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized' }));
        return true;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ payment }));
      return true;
    }

    // POST /api/payments/orders/:orderId/refund - Refund an order (admin/supplier only)
    if (req.method === 'POST' && route.match(/^\/api\/payments\/orders\/\d+\/refund$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      if (!stripe) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Stripe is not configured on the server' }));
        return true;
      }

      const orderId = Number(route.split('/')[4]);
      
      const order = await knex('orders').where({ id: orderId }).first();
      if (!order) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Order not found' }));
        return true;
      }

      // Check authorization
      const canRefund = auth.isAdmin || 
                       (auth.effectiveRole === 'supplier_admin' && auth.effectiveSupplierId === order.supplier_id);
      
      if (!canRefund) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to refund this order' }));
        return true;
      }

      const payment = await knex('payments').where({ order_id: orderId }).first();
      if (!payment || !payment.stripe_payment_intent_id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'No payment found for this order' }));
        return true;
      }

      try {
        // Create refund in Stripe
        const refund = await stripe.refunds.create({
          payment_intent: payment.stripe_payment_intent_id
        });

        // Update payment and order status
        await knex('payments').where({ id: payment.id }).update({
          status: 'refunded',
          updated_at: new Date()
        });

        await knex('orders').where({ id: orderId }).update({
          status: 'refunded',
          updated_at: new Date()
        });

        // Notify customer
        try {
          await emitNotification(knex, {
            type: 'order_refunded',
            title: 'Order Refunded',
            message: `Your order #${order.order_number} has been refunded.`,
            data: { order_id: String(orderId), refund_id: refund.id },
            userIds: [order.user_id]
          });
        } catch (e) {
          console.warn('[payments] Failed to send refund notification:', e.message);
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          message: 'Refund processed successfully',
          refund_id: refund.id
        }));
        return true;
      } catch (e) {
        console.error('[payments] Refund error:', e.message);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e?.message || 'Refund processing failed' }));
        return true;
      }
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Payments Route');
    return true;
  }

  return false;
}

module.exports = { paymentsRouter };
