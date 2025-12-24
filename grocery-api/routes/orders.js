const { sendErrorResponse } = require('../utils/errorHandler');
const { getAuthContext } = require('../lib/authHelpers');
const { emitNotification } = require('../lib/notifications');
const { ensureStripeCustomerForUser, attachPaymentMethodIfNeeded } = require('../lib/stripeHelpers');

// Orders Router - Comprehensive order management with fulfillment system
async function ordersRouter(req, res, url, ctx) {
  const route = url.pathname.toLowerCase();
  const { knex, jwtSecret, utils, stripe, stripeCurrency } = ctx;
  const { getBearerToken, getRequestBody } = utils;

  try {
    // POST /api/orders - Create order from cart
    if (req.method === 'POST' && route === '/api/orders') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { 
        supplier_id, 
        delivery_address_id, 
        customer_notes,
        payment_method_id,
        fulfillment_type = 'delivery',
        requested_delivery_time
      } = JSON.parse(raw || '{}');

      if (!supplier_id || !delivery_address_id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'supplier_id and delivery_address_id are required' }));
        return true;
      }

      // Get cart items for this supplier
      const cartItems = await knex('cart_items')
        .join('products', 'cart_items.product_id', 'products.id')
        .where('cart_items.user_id', auth.userId)
        .where('products.supplier_id', supplier_id)
        .select('cart_items.*', 'products.base_price', 'products.name as product_name');

      if (cartItems.length === 0) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'No items in cart for this supplier' }));
        return true;
      }

      // Calculate totals
      const subtotal = cartItems.reduce((sum, item) => sum + (item.base_price * item.quantity), 0);
      
      // Get supplier delivery fee
      const supplier = await knex('suppliers').where({ id: supplier_id }).first();
      const delivery_fee = fulfillment_type === 'delivery' ? (supplier?.delivery_fee || 0) : 0;
      const tax = subtotal * 0.1; // 10% GST
      const total = subtotal + delivery_fee + tax;

      // Require payment method for orders > $0
      if (total > 0 && !payment_method_id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          error: 'payment_method_id is required for orders with total amount greater than $0',
          details: 'Please complete payment setup before creating the order',
          total_amount: total 
        }));
        return true;
      }

      // Generate order number
      const order_number = `GRO-${Date.now()}`;

      // Get delivery address text
      const address = await knex('addresses').where({ id: delivery_address_id }).first();
      const delivery_address_text = address ? 
        `${address.street_address}, ${address.suburb}, ${address.city} ${address.postcode}` : null;

      // Create order in transaction
      const order = await knex.transaction(async (trx) => {
        // Insert order
        const [newOrder] = await trx('orders').insert({
          order_number,
          user_id: auth.userId,
          supplier_id,
          delivery_address_id,
          subtotal,
          delivery_fee,
          tax,
          total,
          status: 'pending',
          customer_notes: customer_notes || null,
          payment_method_id: payment_method_id || null,
          payment_status: 'pending',
          order_source: 'web',
          fulfillment_type,
          delivery_address_text,
          requested_delivery_time: requested_delivery_time || null
        }).returning('*');

        // Insert order items with product snapshots
        for (const item of cartItems) {
          await trx('order_items').insert({
            order_id: newOrder.id,
            product_id: item.product_id,
            product_type: 'product',
            name: item.product_name,
            quantity: item.quantity,
            unit_price: item.base_price,
            total_price: item.base_price * item.quantity,
            product_snapshot: JSON.stringify({ name: item.product_name, price: item.base_price })
          });
        }

        // Clear cart items for this supplier
        await trx('cart_items')
          .whereIn('id', cartItems.map(i => i.id))
          .delete();

        return newOrder;
      });

      // Notify supplier admins of new order
      try {
        const supplierAdmins = await knex('users')
          .where({ supplier_id: supplier_id })
          .whereIn('role', ['supplier_admin', 'admin'])
          .select('id');
        
        if (supplierAdmins.length > 0) {
          await emitNotification(knex, {
            type: 'order_update',
            title: `New order #${order.order_number}`,
            body: `New order received. Total: $${total.toFixed(2)}`,
            data: { 
              order_id: String(order.id), 
              supplier_id: String(supplier_id),
              click_action: '/supplier/orders'
            },
            userIds: supplierAdmins.map(a => a.id)
          });
        }
      } catch (e) {
        console.warn('[orders] Failed to notify supplier admins:', e.message);
      }

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(order));
      return true;
    }

    // GET /api/orders - Get user's orders
    if (req.method === 'GET' && route === '/api/orders') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const orders = await knex('orders')
        .leftJoin('suppliers', 'orders.supplier_id', 'suppliers.id')
        .leftJoin('addresses', 'orders.delivery_address_id', 'addresses.id')
        .select(
          'orders.*',
          'suppliers.business_name as supplier_name',
          'suppliers.logo_url as supplier_logo',
          'addresses.street_address',
          'addresses.suburb',
          'addresses.city'
        )
        .where('orders.user_id', auth.userId)
        .orderBy('orders.created_at', 'desc');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: orders }));
      return true;
    }

    // GET /api/orders/:id - Get order details
    if (req.method === 'GET' && route.match(/^\/api\/orders\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      
      const order = await knex('orders')
        .leftJoin('suppliers', 'orders.supplier_id', 'suppliers.id')
        .leftJoin('addresses', 'orders.delivery_address_id', 'addresses.id')
        .select(
          'orders.*',
          'suppliers.business_name as supplier_name',
          'suppliers.phone as supplier_phone',
          'addresses.street_address',
          'addresses.suburb',
          'addresses.city',
          'addresses.postcode',
          'addresses.delivery_instructions'
        )
        .where('orders.id', id)
        .first();

      if (!order) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Order not found' }));
        return true;
      }

      // Check access
      const canAccess = order.user_id === auth.userId || 
                       auth.canAccessSupplier(order.supplier_id) ||
                       auth.isAdmin;

      if (!canAccess) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to view this order' }));
        return true;
      }

      // Get order items
      const items = await knex('order_items')
        .where('order_id', id)
        .select('*');

      order.items = items;

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(order));
      return true;
    }

    // PUT /api/orders/:id/status - Update order status (supplier only)
    if (req.method === 'PUT' && route.match(/^\/api\/orders\/\d+\/status$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const order = await knex('orders').where({ id }).first();

      if (!order) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Order not found' }));
        return true;
      }

      // Check supplier access
      if (!auth.canAccessSupplier(order.supplier_id) && !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to update this order' }));
        return true;
      }

      const raw = await getRequestBody(req);
      const { 
        status, 
        supplier_notes,
        invoice_url,
        refund_method,
        refund_amount,
        item_adjustments
      } = JSON.parse(raw || '{}');

      // Enhanced status workflow
      const validStatuses = [
        'pending', 'pending_accept', 'accepted', 'confirmed', 'preparing', 
        'ready_for_pickup', 'out_for_delivery', 'delivered', 'completed', 'cancelled'
      ];
      
      if (!validStatuses.includes(status)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid status' }));
        return true;
      }

      const updateData = { status };
      if (supplier_notes !== undefined) updateData.supplier_notes = supplier_notes;
      if (invoice_url) updateData.invoice_url = invoice_url;
      if (refund_method) updateData.refund_method = refund_method;
      if (refund_amount !== undefined) updateData.refund_amount = Number(refund_amount);
      if (item_adjustments) updateData.item_adjustments = JSON.stringify(item_adjustments);

      // Set timestamps based on status
      if (status === 'confirmed' && !order.confirmed_at) {
        updateData.confirmed_at = new Date();
      }
      if (status === 'preparing' && !order.prepared_at) {
        updateData.prepared_at = new Date();
      }
      if (status === 'ready_for_pickup' && !order.ready_at) {
        updateData.ready_at = new Date();
      }
      if (status === 'out_for_delivery' && !order.picked_up_at) {
        updateData.picked_up_at = new Date();
      }
      if (status === 'delivered' && !order.delivered_at) {
        updateData.delivered_at = new Date();
      }
      if (status === 'completed' && !order.completed_at) {
        updateData.completed_at = new Date();
      }
      if (status === 'cancelled' && !order.cancelled_at) {
        updateData.cancelled_at = new Date();
      }

      const [updated] = await knex('orders')
        .where({ id })
        .update(updateData)
        .returning('*');

      // Send notification to customer on status change
      try {
        let notificationTitle = `Order #${order.order_number} updated`;
        let notificationBody = `Your order status has been updated to ${status}`;
        
        if (status === 'accepted' || status === 'confirmed') {
          notificationBody = 'Your order has been accepted and is being prepared.';
        } else if (status === 'preparing') {
          notificationBody = 'Your order is being prepared.';
        } else if (status === 'ready_for_pickup') {
          notificationBody = 'Your order is ready for pickup!';
        } else if (status === 'out_for_delivery') {
          notificationBody = 'Your order is out for delivery.';
        } else if (status === 'delivered') {
          notificationBody = 'Your order has been delivered!';
        }

        await emitNotification(knex, {
          type: 'order_update',
          title: notificationTitle,
          body: notificationBody,
          data: { 
            order_id: String(order.id), 
            supplier_id: String(order.supplier_id),
            click_action: '/my-orders'
          },
          userIds: [order.user_id]
        });
      } catch (e) {
        console.warn('[orders] Failed to send notification:', e.message);
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return true;
    }

    // POST /api/orders/:id/accept - Accept order and process payment
    if (req.method === 'POST' && route.match(/^\/api\/orders\/\d+\/accept$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const order = await knex('orders').where({ id }).first();

      if (!order) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Order not found' }));
        return true;
      }

      // Check supplier access
      if (!auth.canAccessSupplier(order.supplier_id) && !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to accept this order' }));
        return true;
      }

      // Check if Stripe is configured
      if (!stripe) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payment processing is not configured' }));
        return true;
      }

      // Handle $0 orders (promotional/free orders)
      const orderTotal = Number(order.total);
      if (orderTotal === 0 || order.total == null) {
        await knex('orders').where({ id }).update({
          status: 'confirmed',
          payment_status: 'not_required',
          confirmed_at: new Date()
        });

        const updated = await knex('orders').where({ id }).first();

        // Notify customer
        try {
          await emitNotification(knex, {
            type: 'order_update',
            title: `Order #${order.order_number} accepted`,
            body: 'Your order has been accepted and is being prepared.',
            data: { 
              order_id: String(id), 
              supplier_id: String(order.supplier_id),
              click_action: '/my-orders'
            },
            userIds: [order.user_id]
          });
        } catch (e) {
          console.warn('[orders] Failed to send notification:', e.message);
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(updated));
        return true;
      }

      // Require payment method
      if (!order.payment_method_id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          error: 'payment_method_id is required',
          details: 'Customer must complete payment setup first',
          order_total: order.total
        }));
        return true;
      }

      try {
        // Ensure Stripe customer and attach payment method
        const customerId = await ensureStripeCustomerForUser(stripe, knex, order.user_id);
        await attachPaymentMethodIfNeeded(stripe, order.payment_method_id, customerId);

        // Create and confirm payment intent
        const amount = Math.round(Number(order.total) * 100); // Convert to cents
        const paymentIntent = await stripe.paymentIntents.create({
          amount,
          currency: stripeCurrency || 'aud',
          payment_method: order.payment_method_id,
          customer: customerId,
          payment_method_types: ['card'],
          confirm: true,
          automatic_payment_methods: { enabled: false },
          description: `Grocery Order #${order.order_number}`,
          metadata: { 
            order_id: String(id), 
            supplier_id: String(order.supplier_id) 
          }
        });

        // Map Stripe status to our payment status
        const mapStatus = (s) => {
          if (s === 'succeeded') return 'succeeded';
          if (s === 'requires_capture') return 'processing';
          if (s === 'processing' || s === 'requires_action' || s === 'requires_confirmation') return 'processing';
          if (s === 'canceled') return 'failed';
          return 'failed';
        };

        const payment_status = mapStatus(paymentIntent.status);
        const order_status = payment_status === 'succeeded' ? 'confirmed' : 'pending';

        // Update order with payment info
        await knex('orders').where({ id }).update({
          payment_intent_id: paymentIntent.id,
          payment_status,
          status: order_status,
          confirmed_at: payment_status === 'succeeded' ? new Date() : null
        });

        const updated = await knex('orders').where({ id }).first();

        // Notify customer of acceptance
        if (payment_status === 'succeeded') {
          try {
            await emitNotification(knex, {
              type: 'order_update',
              title: `Order #${order.order_number} accepted`,
              body: 'Your order has been accepted and is being prepared.',
              data: { 
                order_id: String(id), 
                supplier_id: String(order.supplier_id),
                click_action: '/my-orders'
              },
              userIds: [order.user_id]
            });
          } catch (e) {
            console.warn('[orders] Failed to send notification:', e.message);
          }
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(updated));
        return true;
      } catch (error) {
        console.error('[orders] Payment processing failed:', error);
        
        // Update order status to failed
        await knex('orders').where({ id }).update({
          payment_status: 'failed',
          status: 'cancelled'
        });

        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          error: 'Payment processing failed',
          details: error.message 
        }));
        return true;
      }
    }

    // POST /api/orders/:id/complete - Customer marks order as completed
    if (req.method === 'POST' && route.match(/^\/api\/orders\/\d+\/complete$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const id = Number(route.split('/')[3]);
      const order = await knex('orders').where({ id }).first();

      if (!order) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Order not found' }));
        return true;
      }

      // Only order owner can complete
      if (order.user_id !== auth.userId) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'You can only complete your own orders' }));
        return true;
      }

      // Update to completed
      await knex('orders').where({ id }).update({
        status: 'completed',
        completed_at: new Date()
      });

      const updated = await knex('orders').where({ id }).first();

      // Notify supplier
      try {
        // Get supplier's primary admin user
        const supplier = await knex('suppliers')
          .where({ id: order.supplier_id })
          .first();
        
        const supplierAdmins = supplier && supplier.primary_admin_user_id 
          ? [{ id: supplier.primary_admin_user_id }]
          : [];
        
        if (supplierAdmins.length > 0) {
          await emitNotification(knex, {
            type: 'order_update',
            title: `Order #${order.order_number} completed`,
            body: 'Customer has marked the order as completed.',
            data: { 
              order_id: String(id), 
              supplier_id: String(order.supplier_id)
            },
            userIds: supplierAdmins.map(a => a.id)
          });
        }
      } catch (e) {
        console.warn('[orders] Failed to notify supplier:', e.message);
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return true;
    }

    // GET /api/supplier/orders - Get authenticated supplier's orders
    if (req.method === 'GET' && route === '/api/supplier/orders') {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      // Admin can see all orders, suppliers see their own
      let supplierId = null;
      
      if (!auth.isAdmin) {
        supplierId = auth.effectiveSupplierId;
        if (!supplierId) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Must be associated with a supplier' }));
          return true;
        }
      }

      const urlParams = new URLSearchParams(url.search);
      const status = urlParams.get('status');
      const limit = urlParams.get('limit');

      let query = knex('orders')
        .leftJoin('users', 'orders.user_id', 'users.id')
        .leftJoin('addresses', 'orders.delivery_address_id', 'addresses.id')
        .select(
          'orders.*',
          'users.first_name',
          'users.last_name',
          'users.phone as customer_phone',
          'addresses.street_address',
          'addresses.suburb'
        );

      // Filter by supplier if not admin
      if (supplierId) {
        query = query.where('orders.supplier_id', supplierId);
      }

      if (status) {
        query = query.where('orders.status', status);
      }

      query = query.orderBy('orders.created_at', 'desc');

      if (limit) {
        query = query.limit(Number(limit));
      }

      const orders = await query;

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ orders }));
      return true;
    }

    // GET /api/orders/supplier/:supplierId - Get supplier's orders
    if (req.method === 'GET' && route.match(/^\/api\/orders\/supplier\/\d+$/)) {
      const auth = getAuthContext(req, jwtSecret);
      
      if (!auth.isAuthenticated) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return true;
      }

      const supplierId = Number(route.split('/')[4]);

      // Check supplier access
      if (!auth.canAccessSupplier(supplierId) && !auth.isAdmin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not authorized to view these orders' }));
        return true;
      }

      const urlParams = new URLSearchParams(url.search);
      const status = urlParams.get('status');

      let query = knex('orders')
        .leftJoin('users', 'orders.user_id', 'users.id')
        .leftJoin('addresses', 'orders.delivery_address_id', 'addresses.id')
        .select(
          'orders.*',
          'users.first_name',
          'users.last_name',
          'users.phone as customer_phone',
          'addresses.street_address',
          'addresses.suburb'
        )
        .where('orders.supplier_id', supplierId);

      if (status) {
        query = query.where('orders.status', status);
      }

      const orders = await query.orderBy('orders.created_at', 'desc');

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data: orders }));
      return true;
    }

  } catch (error) {
    sendErrorResponse(res, error, 'Orders Route');
    return true;
  }

  return false;
}

module.exports = { ordersRouter };
