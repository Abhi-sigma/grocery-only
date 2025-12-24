/**
 * Grocery Delivery Platform - Initial Schema
 * 21 tables for complete grocery delivery system
 */

exports.up = async function(knex) {
  // 1. USERS - All users (customers, suppliers, drivers, admins)
  await knex.schema.createTable('users', table => {
    table.increments('id').primary();
    table.string('email', 255).unique().notNullable();
    table.string('password_hash', 255).notNullable();
    table.string('first_name', 100);
    table.string('last_name', 100);
    table.string('phone', 20);
    table.boolean('phone_verified').defaultTo(false);
    table.boolean('email_verified').defaultTo(false);
    table.boolean('is_active').defaultTo(true);
    table.boolean('is_admin').defaultTo(false);
    table.enum('role', ['customer', 'supplier_admin', 'driver', 'admin', 'superuser']).defaultTo('customer');
    table.string('profile_image_url', 500);
    table.timestamps(true, true);
    
    table.index('email');
    table.index('role');
  });

  // 2. ADDRESSES - Delivery addresses
  await knex.schema.createTable('addresses', table => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.string('label', 50); // 'Home', 'Work', etc.
    table.string('street_address', 255).notNullable();
    table.string('suburb', 100);
    table.string('city', 100);
    table.string('state', 50);
    table.string('postcode', 20);
    table.string('country', 100).defaultTo('Australia');
    table.decimal('latitude', 10, 7);
    table.decimal('longitude', 10, 7);
    table.text('delivery_instructions');
    table.boolean('is_default').defaultTo(false);
    table.timestamps(true, true);
    
    table.index('user_id');
  });

  // 3. USER_SESSIONS - Session tracking (optional, for advanced features)
  await knex.schema.createTable('user_sessions', table => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.string('token_hash', 255).notNullable();
    table.string('device_info', 255);
    table.string('ip_address', 45);
    table.timestamp('expires_at');
    table.timestamps(true, true);
    
    table.index('user_id');
    table.index('token_hash');
  });

  // 4. SUPPLIERS - Grocery stores/vendors
  await knex.schema.createTable('suppliers', table => {
    table.increments('id').primary();
    table.integer('primary_admin_user_id').unsigned().references('id').inTable('users');
    table.string('business_name', 255).notNullable();
    table.string('slug', 255).unique();
    table.text('description');
    table.string('logo_url', 500);
    table.string('cover_image_url', 500);
    table.string('phone', 20);
    table.string('email', 255);
    table.string('abn', 50);
    
    // Address
    table.string('street_address', 255);
    table.string('suburb', 100);
    table.string('city', 100);
    table.string('state', 50);
    table.string('postcode', 20);
    table.decimal('latitude', 10, 7);
    table.decimal('longitude', 10, 7);
    
    // Business details
    table.enum('status', ['pending', 'active', 'suspended', 'inactive']).defaultTo('pending');
    table.boolean('is_featured').defaultTo(false);
    table.decimal('delivery_fee', 10, 2).defaultTo(0);
    table.integer('delivery_time_minutes').defaultTo(60); // Estimated prep time
    table.decimal('minimum_order', 10, 2).defaultTo(0);
    
    // Operating hours (JSON)
    table.json('operating_hours');
    
    table.timestamps(true, true);
    
    table.index('status');
    table.index('is_featured');
    table.index('slug');
  });

  // 5. SUPPLIER_STAFF - Staff members for suppliers
  await knex.schema.createTable('supplier_staff', table => {
    table.increments('id').primary();
    table.integer('supplier_id').unsigned().references('id').inTable('suppliers').onDelete('CASCADE');
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.enum('role', ['owner', 'manager', 'staff', 'viewer']).defaultTo('staff');
    table.string('pin', 10); // Optional PIN for quick login
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);
    
    table.unique(['supplier_id', 'user_id']);
    table.index('supplier_id');
    table.index('user_id');
  });

  // 6. CATEGORIES - Product categories
  await knex.schema.createTable('categories', table => {
    table.increments('id').primary();
    table.string('name', 100).notNullable();
    table.string('slug', 100).unique();
    table.text('description');
    table.string('icon', 100); // Icon name or emoji
    table.string('image_url', 500);
    table.integer('parent_id').unsigned().references('id').inTable('categories');
    table.integer('sort_order').defaultTo(0);
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);
    
    table.index('slug');
    table.index('parent_id');
  });

  // 7. PRODUCTS - Grocery items
  await knex.schema.createTable('products', table => {
    table.increments('id').primary();
    table.integer('supplier_id').unsigned().references('id').inTable('suppliers').onDelete('CASCADE');
    table.integer('category_id').unsigned().references('id').inTable('categories');
    table.string('name', 255).notNullable();
    table.string('slug', 255);
    table.text('description');
    table.decimal('base_price', 10, 2).notNullable();
    table.string('unit', 50); // 'kg', 'L', 'each', 'pack', etc.
    table.decimal('unit_size', 10, 2).defaultTo(1); // e.g., 500g, 1L
    table.string('sku', 100);
    table.string('barcode', 100);
    
    // Images (JSON array)
    table.json('images');
    
    // Stock
    table.integer('stock_quantity').defaultTo(0);
    table.boolean('track_stock').defaultTo(true);
    table.boolean('is_available').defaultTo(true);
    table.boolean('is_active').defaultTo(true);
    
    // Additional info
    table.json('properties'); // Flexible JSON for brand, origin, organic, etc.
    table.integer('sort_order').defaultTo(0);
    
    table.timestamps(true, true);
    
    table.index('supplier_id');
    table.index('category_id');
    table.index(['is_active', 'is_available']);
  });

  // 8. CART_ITEMS - Shopping cart
  await knex.schema.createTable('cart_items', table => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.integer('product_id').unsigned().references('id').inTable('products').onDelete('CASCADE');
    table.integer('quantity').notNullable().defaultTo(1);
    table.decimal('price_at_add', 10, 2); // Price when added to cart
    table.timestamps(true, true);
    
    table.unique(['user_id', 'product_id']);
    table.index('user_id');
  });

  // 9. ORDERS - Order header with fulfillment system
  await knex.schema.createTable('orders', table => {
    table.increments('id').primary();
    table.string('order_number', 50).unique().notNullable();
    table.integer('user_id').unsigned().references('id').inTable('users');
    table.integer('supplier_id').unsigned().references('id').inTable('suppliers');
    table.integer('delivery_address_id').unsigned().references('id').inTable('addresses');
    
    // Order details
    table.decimal('subtotal', 10, 2).notNullable();
    table.decimal('delivery_fee', 10, 2).defaultTo(0);
    table.decimal('tax', 10, 2).defaultTo(0);
    table.decimal('total', 10, 2).notNullable();
    
    // Fulfillment tracking
    table.string('order_source', 20).defaultTo('web'); // 'web', 'mobile', 'api'
    table.string('fulfillment_type', 20).defaultTo('delivery'); // 'delivery', 'pickup'
    table.text('delivery_address_text').nullable(); // Snapshot of delivery address
    table.timestamp('requested_delivery_time').nullable();
    
    // Payment tracking
    table.string('payment_method_id', 100).nullable();
    table.string('payment_intent_id', 100).nullable();
    table.string('payment_status', 30).defaultTo('pending'); // 'pending', 'processing', 'succeeded', 'failed', 'refunded'
    
    // Invoice and adjustments
    table.string('invoice_url', 500).nullable();
    table.string('refund_method', 20).nullable(); // 'absorb', 'refund', 'store_credit'
    table.decimal('refund_amount', 10, 2).defaultTo(0);
    table.text('item_adjustments').nullable(); // JSON string of item changes
    
    // Status
    table.enum('status', [
      'pending',
      'pending_accept',
      'accepted',
      'confirmed',
      'preparing',
      'ready_for_pickup',
      'out_for_delivery',
      'delivered',
      'completed',
      'cancelled',
      'refunded',
      'failed'
    ]).defaultTo('pending');
    
    // Notes
    table.text('customer_notes');
    table.text('supplier_notes');
    
    // Timestamps
    table.timestamp('confirmed_at');
    table.timestamp('prepared_at').nullable();
    table.timestamp('ready_at');
    table.timestamp('picked_up_at').nullable();
    table.timestamp('delivered_at');
    table.timestamp('completed_at').nullable();
    table.timestamp('cancelled_at');
    table.timestamps(true, true);
    
    table.index('user_id');
    table.index('supplier_id');
    table.index('status');
    table.index('order_number');
    table.index('payment_intent_id');
    table.index(['supplier_id', 'status']);
    table.index(['user_id', 'status']);
  });

  // 10. ORDER_ITEMS - Order line items with fulfillment tracking
  await knex.schema.createTable('order_items', table => {
    table.increments('id').primary();
    table.integer('order_id').unsigned().references('id').inTable('orders').onDelete('CASCADE');
    table.integer('product_id').unsigned().references('id').inTable('products');
    table.string('product_type', 20).defaultTo('product'); // 'product', 'meal', 'custom'
    table.string('product_name', 255).notNullable(); // Snapshot
    table.string('name', 255).nullable(); // Alternative name field for compatibility
    table.string('image_url', 500).nullable(); // Snapshot of product image
    table.integer('quantity').notNullable();
    table.decimal('unit_price', 10, 2).notNullable();
    table.decimal('total_price', 10, 2).notNullable();
    table.json('product_snapshot'); // Full product details at time of order
    table.text('customizations').nullable(); // JSON string of customizations
    table.text('special_instructions').nullable();
    table.timestamps(true, true);
    
    table.index('order_id');
    table.index(['order_id', 'product_id']);
  });

  // 11. PAYMENTS - Stripe transactions
  await knex.schema.createTable('payments', table => {
    table.increments('id').primary();
    table.integer('order_id').unsigned().references('id').inTable('orders');
    table.integer('user_id').unsigned().references('id').inTable('users');
    table.decimal('amount', 10, 2).notNullable();
    table.string('currency', 3).defaultTo('AUD');
    table.enum('status', ['pending', 'processing', 'succeeded', 'failed', 'refunded']).defaultTo('pending');
    table.string('stripe_payment_intent_id', 255);
    table.string('stripe_charge_id', 255);
    table.string('payment_method', 100);
    table.text('error_message');
    table.json('metadata');
    table.timestamps(true, true);
    
    table.index('order_id');
    table.index('user_id');
    table.index('status');
  });

  // 12. DRIVERS - Driver profiles
  await knex.schema.createTable('drivers', table => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().unique().references('id').inTable('users').onDelete('CASCADE');
    table.string('license_number', 100);
    table.date('license_expiry');
    table.string('vehicle_type', 100);
    table.string('vehicle_make', 100);
    table.string('vehicle_model', 100);
    table.string('vehicle_color', 50);
    table.string('vehicle_plate', 50);
    table.enum('status', ['pending', 'approved', 'suspended', 'inactive']).defaultTo('pending');
    table.boolean('is_available').defaultTo(false);
    table.decimal('rating', 3, 2).defaultTo(5.0);
    table.integer('total_deliveries').defaultTo(0);
    table.decimal('total_earnings', 10, 2).defaultTo(0);
    table.timestamps(true, true);
    
    table.index('user_id');
    table.index('status');
    table.index('is_available');
  });

  // 13. DRIVER_AVAILABILITY - Shifts and zones
  await knex.schema.createTable('driver_availability', table => {
    table.increments('id').primary();
    table.integer('driver_id').unsigned().references('id').inTable('drivers').onDelete('CASCADE');
    table.date('date').notNullable();
    table.time('start_time');
    table.time('end_time');
    table.json('delivery_zones'); // Array of suburbs/postcodes
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);
    
    table.index('driver_id');
    table.index('date');
  });

  // 14. DELIVERIES - Delivery assignments
  await knex.schema.createTable('deliveries', table => {
    table.increments('id').primary();
    table.integer('order_id').unsigned().unique().references('id').inTable('orders');
    table.integer('driver_id').unsigned().references('id').inTable('drivers');
    table.integer('supplier_id').unsigned().references('id').inTable('suppliers');
    
    // Pickup details
    table.string('pickup_address', 500);
    table.decimal('pickup_latitude', 10, 7);
    table.decimal('pickup_longitude', 10, 7);
    
    // Delivery details
    table.string('delivery_address', 500);
    table.decimal('delivery_latitude', 10, 7);
    table.decimal('delivery_longitude', 10, 7);
    table.text('delivery_instructions');
    
    // Status
    table.enum('status', [
      'pending',
      'assigned',
      'accepted',
      'picked_up',
      'in_transit',
      'delivered',
      'failed',
      'cancelled'
    ]).defaultTo('pending');
    
    // Earnings
    table.decimal('delivery_fee', 10, 2);
    table.decimal('driver_earnings', 10, 2);
    
    // Timestamps
    table.timestamp('assigned_at');
    table.timestamp('accepted_at');
    table.timestamp('picked_up_at');
    table.timestamp('delivered_at');
    table.timestamps(true, true);
    
    table.index('order_id');
    table.index('driver_id');
    table.index('status');
  });

  // 15. DELIVERY_TRACKING - Real-time tracking
  await knex.schema.createTable('delivery_tracking', table => {
    table.increments('id').primary();
    table.integer('delivery_id').unsigned().references('id').inTable('deliveries').onDelete('CASCADE');
    table.decimal('latitude', 10, 7).notNullable();
    table.decimal('longitude', 10, 7).notNullable();
    table.integer('speed'); // km/h
    table.integer('heading'); // degrees
    table.timestamp('tracked_at').defaultTo(knex.fn.now());
    
    table.index('delivery_id');
    table.index('tracked_at');
  });

  // 16. CHAT_ROOMS - Conversation rooms
  await knex.schema.createTable('chat_rooms', table => {
    table.increments('id').primary();
    table.integer('order_id').unsigned().references('id').inTable('orders');
    table.string('room_type', 50); // 'order', 'support', etc.
    table.boolean('is_active').defaultTo(true);
    table.timestamp('last_message_at');
    table.timestamps(true, true);
    
    table.index('order_id');
  });

  // 17. CHAT_MESSAGES - Messages
  await knex.schema.createTable('chat_messages', table => {
    table.increments('id').primary();
    table.integer('room_id').unsigned().references('id').inTable('chat_rooms').onDelete('CASCADE');
    table.integer('user_id').unsigned().references('id').inTable('users');
    table.text('message').notNullable();
    table.json('attachments'); // URLs to images, etc.
    table.boolean('is_read').defaultTo(false);
    table.timestamp('read_at');
    table.timestamps(true, true);
    
    table.index('room_id');
    table.index('user_id');
  });

  // 18. CHAT_PARTICIPANTS - Room membership
  await knex.schema.createTable('chat_participants', table => {
    table.increments('id').primary();
    table.integer('room_id').unsigned().references('id').inTable('chat_rooms').onDelete('CASCADE');
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.enum('role', ['customer', 'supplier', 'driver', 'admin']).defaultTo('customer');
    table.timestamp('last_read_at');
    table.timestamps(true, true);
    
    table.unique(['room_id', 'user_id']);
    table.index('room_id');
    table.index('user_id');
  });

  // 19. NOTIFICATIONS - All notifications
  await knex.schema.createTable('notifications', table => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.string('type', 100).notNullable(); // 'order_confirmed', 'driver_assigned', etc.
    table.string('title', 255).notNullable();
    table.text('message').notNullable();
    table.json('data'); // Additional data (order_id, etc.)
    table.boolean('is_read').defaultTo(false);
    table.timestamp('read_at');
    table.enum('channel', ['push', 'email', 'sms', 'in_app']).defaultTo('in_app');
    table.timestamps(true, true);
    
    table.index('user_id');
    table.index(['user_id', 'is_read']);
  });

  // 20. NOTIFICATION_PREFERENCES - User settings
  await knex.schema.createTable('notification_preferences', table => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().unique().references('id').inTable('users').onDelete('CASCADE');
    table.boolean('push_enabled').defaultTo(true);
    table.boolean('email_enabled').defaultTo(true);
    table.boolean('sms_enabled').defaultTo(false);
    table.boolean('order_updates').defaultTo(true);
    table.boolean('delivery_updates').defaultTo(true);
    table.boolean('chat_messages').defaultTo(true);
    table.boolean('promotions').defaultTo(true);
    table.string('fcm_token', 500); // Firebase Cloud Messaging token
    table.timestamps(true, true);
    
    table.index('user_id');
  });

  console.log('✅ Created 20 core tables for grocery delivery platform');
};

exports.down = async function(knex) {
  // Drop in reverse order to handle foreign keys
  await knex.schema.dropTableIfExists('notification_preferences');
  await knex.schema.dropTableIfExists('notifications');
  await knex.schema.dropTableIfExists('chat_participants');
  await knex.schema.dropTableIfExists('chat_messages');
  await knex.schema.dropTableIfExists('chat_rooms');
  await knex.schema.dropTableIfExists('delivery_tracking');
  await knex.schema.dropTableIfExists('deliveries');
  await knex.schema.dropTableIfExists('driver_availability');
  await knex.schema.dropTableIfExists('drivers');
  await knex.schema.dropTableIfExists('payments');
  await knex.schema.dropTableIfExists('order_items');
  await knex.schema.dropTableIfExists('orders');
  await knex.schema.dropTableIfExists('cart_items');
  await knex.schema.dropTableIfExists('products');
  await knex.schema.dropTableIfExists('categories');
  await knex.schema.dropTableIfExists('supplier_staff');
  await knex.schema.dropTableIfExists('suppliers');
  await knex.schema.dropTableIfExists('user_sessions');
  await knex.schema.dropTableIfExists('addresses');
  await knex.schema.dropTableIfExists('users');
  
  console.log('✅ Dropped all tables');
};
