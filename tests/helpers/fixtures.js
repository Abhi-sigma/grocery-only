/**
 * Test Fixtures
 * Reusable test data factories
 */

const bcrypt = require('bcrypt');

/**
 * Generate unique email for testing
 */
function uniqueEmail(prefix = 'test') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}@example.com`;
}

/**
 * User fixtures
 */
const userFixtures = {
  customer: (overrides = {}) => ({
    email: uniqueEmail('customer'),
    password_hash: bcrypt.hashSync('password123', 10),
    first_name: 'Test',
    last_name: 'Customer',
    phone: '0400000000',
    role: 'customer',
    is_active: true,
    ...overrides
  }),

  supplier: (overrides = {}) => ({
    email: uniqueEmail('supplier'),
    password_hash: bcrypt.hashSync('password123', 10),
    first_name: 'Test',
    last_name: 'Supplier',
    phone: '0400000001',
    role: 'supplier_admin',
    is_active: true,
    ...overrides
  }),

  admin: (overrides = {}) => ({
    email: uniqueEmail('admin'),
    password_hash: bcrypt.hashSync('password123', 10),
    first_name: 'Test',
    last_name: 'Admin',
    phone: '0400000002',
    role: 'admin',
    is_active: true,
    ...overrides
  })
};

/**
 * Supplier fixtures
 */
const supplierFixtures = {
  grocery: (userId, overrides = {}) => ({
    business_name: `Test Grocery ${Date.now()}`,
    slug: `test-grocery-${Date.now()}`,
    email: uniqueEmail('grocery'),
    phone: '0400111111',
    abn: '12345678901',
    delivery_fee: 5.00,
    minimum_order: 20.00,
    status: 'active',
    primary_admin_user_id: userId,
    ...overrides
  }),

  food: (userId, overrides = {}) => ({
    business_name: `Test Restaurant ${Date.now()}`,
    slug: `test-restaurant-${Date.now()}`,
    email: uniqueEmail('restaurant'),
    phone: '0400111112',
    abn: '12345678902',
    delivery_fee: 3.00,
    minimum_order: 15.00,
    status: 'active',
    primary_admin_user_id: userId,
    ...overrides
  })
};

/**
 * Product fixtures
 */
const productFixtures = {
  basic: (supplierId, overrides = {}) => ({
    supplier_id: supplierId,
    name: `Test Product ${Date.now()}`,
    description: 'Test product description',
    base_price: 10.00,
    stock_quantity: 100,
    is_available: true,
    ...overrides
  }),

  outOfStock: (supplierId, overrides = {}) => ({
    supplier_id: supplierId,
    name: `Out of Stock Product ${Date.now()}`,
    description: 'This product is out of stock',
    base_price: 15.00,
    stock_quantity: 0,
    is_available: false,
    ...overrides
  })
};

/**
 * Address fixtures
 */
const addressFixtures = {
  residential: (userId, overrides = {}) => ({
    user_id: userId,
    street_address: '123 Test Street',
    suburb: 'Testville',
    city: 'Sydney',
    state: 'NSW',
    postcode: '2000',
    country: 'Australia',
    is_default: true,
    ...overrides
  })
};

/**
 * Order fixtures
 */
const orderFixtures = {
  pending: (userId, supplierId, addressId, overrides = {}) => ({
    order_number: `GRO-${Date.now()}`,
    user_id: userId,
    supplier_id: supplierId,
    delivery_address_id: addressId,
    status: 'pending',
    subtotal: 50.00,
    delivery_fee: 5.00,
    tax: 5.50,
    total: 60.50,
    payment_status: 'pending',
    order_source: 'web',
    fulfillment_type: 'delivery',
    ...overrides
  }),

  confirmed: (userId, supplierId, addressId, overrides = {}) => ({
    ...orderFixtures.pending(userId, supplierId, addressId),
    status: 'confirmed',
    payment_status: 'succeeded',
    payment_method_id: 'pm_test_123',
    payment_intent_id: 'pi_test_123',
    confirmed_at: new Date(),
    ...overrides
  }),

  withPayment: (userId, supplierId, addressId, overrides = {}) => ({
    ...orderFixtures.pending(userId, supplierId, addressId),
    payment_method_id: 'pm_test_123',
    ...overrides
  })
};

/**
 * Order item fixtures
 */
const orderItemFixtures = {
  basic: (orderId, productId, overrides = {}) => ({
    order_id: orderId,
    product_id: productId,
    product_type: 'product',
    product_name: 'Test Product',
    name: 'Test Product',
    quantity: 2,
    unit_price: 10.00,
    total_price: 20.00,
    ...overrides
  })
};

/**
 * Cart item fixtures
 */
const cartItemFixtures = {
  basic: (userId, productId, overrides = {}) => ({
    user_id: userId,
    product_id: productId,
    quantity: 1,
    ...overrides
  })
};

module.exports = {
  uniqueEmail,
  userFixtures,
  supplierFixtures,
  productFixtures,
  addressFixtures,
  orderFixtures,
  orderItemFixtures,
  cartItemFixtures
};
