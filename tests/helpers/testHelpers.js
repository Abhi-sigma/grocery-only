/**
 * Test Helpers
 * Common utilities for tests
 */

const jwt = require('jsonwebtoken');
const { getTestDb } = require('./testDatabase');
const fixtures = require('./fixtures');

/**
 * Create a test user and return with token
 */
async function createTestUser(type = 'customer', overrides = {}) {
  const db = getTestDb();
  const userData = fixtures.userFixtures[type](overrides);
  
  const [user] = await db('users').insert(userData).returning('*');
  
  const token = jwt.sign(
    { 
      sub: user.id, 
      email: user.email, 
      role: user.role,
      supplier_id: user.supplier_id 
    },
    process.env.JWT_SECRET || 'test-secret',
    { expiresIn: '1h' }
  );

  return { user, token };
}

/**
 * Create a test supplier with admin user
 */
async function createTestSupplier(overrides = {}) {
  const db = getTestDb();
  
  // Create admin user first
  const { user } = await createTestUser('supplier');
  
  // Create supplier with user as primary admin
  const supplierData = fixtures.supplierFixtures.grocery(user.id, overrides);
  const [supplier] = await db('suppliers').insert(supplierData).returning('*');
  
  // Create token with supplier_id
  const token = jwt.sign(
    { 
      sub: user.id, 
      email: user.email, 
      role: user.role,
      supplier_id: supplier.id
    },
    process.env.JWT_SECRET || 'test-secret',
    { expiresIn: '1h' }
  );

  return { supplier, user, token };
}

/**
 * Create a complete test order setup
 */
async function createTestOrder(options = {}) {
  const db = getTestDb();
  
  // Create customer
  const { user: customer, token: customerToken } = await createTestUser('customer');
  
  // Create supplier
  const { supplier, token: supplierToken } = await createTestSupplier();
  
  // Create address
  const [address] = await db('addresses')
    .insert(fixtures.addressFixtures.residential(customer.id))
    .returning('*');
  
  // Create products
  const [product1] = await db('products')
    .insert(fixtures.productFixtures.basic(supplier.id, { name: 'Product 1', base_price: 10.00 }))
    .returning('*');
  
  const [product2] = await db('products')
    .insert(fixtures.productFixtures.basic(supplier.id, { name: 'Product 2', base_price: 15.00 }))
    .returning('*');
  
  // Create order
  const orderData = options.orderData || fixtures.orderFixtures.pending(
    customer.id,
    supplier.id,
    address.id,
    options.orderOverrides || {}
  );
  
  const [order] = await db('orders').insert(orderData).returning('*');
  
  // Create order items
  await db('order_items').insert([
    fixtures.orderItemFixtures.basic(order.id, product1.id, {
      product_name: product1.name,
      name: product1.name,
      unit_price: product1.base_price,
      quantity: 2,
      total_price: product1.base_price * 2
    }),
    fixtures.orderItemFixtures.basic(order.id, product2.id, {
      product_name: product2.name,
      name: product2.name,
      unit_price: product2.base_price,
      quantity: 1,
      total_price: product2.base_price
    })
  ]);
  
  // Get order with items
  const orderWithItems = await db('orders').where({ id: order.id }).first();
  const items = await db('order_items').where({ order_id: order.id });
  orderWithItems.items = items;
  
  return {
    order: orderWithItems,
    customer,
    customerToken,
    supplier,
    supplierToken,
    address,
    products: [product1, product2]
  };
}

/**
 * Create test cart items
 */
async function createTestCart(userId, supplierId, productCount = 2) {
  const db = getTestDb();
  
  const products = [];
  for (let i = 0; i < productCount; i++) {
    const [product] = await db('products')
      .insert(fixtures.productFixtures.basic(supplierId, {
        name: `Cart Product ${i + 1}`,
        base_price: 10.00 + i * 5
      }))
      .returning('*');
    products.push(product);
    
    await db('cart_items').insert(
      fixtures.cartItemFixtures.basic(userId, product.id, { quantity: i + 1 })
    );
  }
  
  return products;
}

/**
 * Mock Stripe for testing
 */
function mockStripe() {
  return {
    customers: {
      create: jest.fn().mockResolvedValue({ id: 'cus_test_123' }),
      list: jest.fn().mockResolvedValue({ data: [] })
    },
    paymentMethods: {
      retrieve: jest.fn().mockResolvedValue({
        id: 'pm_test_123',
        customer: null
      }),
      attach: jest.fn().mockResolvedValue({ id: 'pm_test_123' })
    },
    paymentIntents: {
      create: jest.fn().mockResolvedValue({
        id: 'pi_test_123',
        status: 'succeeded',
        amount: 5000,
        currency: 'aud'
      }),
      cancel: jest.fn().mockResolvedValue({ id: 'pi_test_123', status: 'canceled' })
    },
    setupIntents: {
      create: jest.fn().mockResolvedValue({
        id: 'seti_test_123',
        client_secret: 'seti_test_123_secret'
      })
    }
  };
}

/**
 * Mock Firebase for testing
 */
function mockFirebase() {
  return {
    messaging: jest.fn().mockReturnValue({
      send: jest.fn().mockResolvedValue('message_id_123')
    })
  };
}

/**
 * Wait for async operations
 */
function wait(ms = 100) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Assert response structure
 */
function assertOrderStructure(order) {
  expect(order).toMatchObject({
    id: expect.any(Number),
    order_number: expect.stringMatching(/^GRO-\d+$/),
    user_id: expect.any(Number),
    supplier_id: expect.any(Number),
    status: expect.stringMatching(/^(pending|confirmed|preparing|ready_for_pickup|out_for_delivery|delivered|completed|cancelled)$/),
    total: expect.any(Number),
    created_at: expect.any(String)
  });
}

module.exports = {
  createTestUser,
  createTestSupplier,
  createTestOrder,
  createTestCart,
  mockStripe,
  mockFirebase,
  wait,
  assertOrderStructure
};
