# 📦 Fixtures Usage Guide

## What Are Fixtures?

Fixtures are **helper functions** that generate consistent test data. They are **NOT tested themselves** - they are **USED BY tests**.

Think of them as:
- 🏭 **Factories** that create test data
- 🔧 **Tools** that tests use
- 📋 **Templates** for common test scenarios

---

## ❌ Don't Test Fixtures

```javascript
// ❌ BAD: Testing the fixtures themselves
describe('Fixtures', () => {
  it('should create user fixture', () => {
    const user = userFixtures.customer();
    expect(user).toHaveProperty('email');
  });
});
```

**Why not?** Fixtures are just data generators. Testing them is like testing a hammer instead of building something with it.

---

## ✅ Use Fixtures in Tests

```javascript
// ✅ GOOD: Using fixtures to test actual functionality
describe('User Registration', () => {
  it('should register new user', async () => {
    // Use fixture to create test data
    const userData = userFixtures.customer({
      email: 'newuser@test.com'
    });
    
    // Test the actual API
    const response = await request(app)
      .post('/api/auth/register')
      .send(userData);
    
    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe('newuser@test.com');
  });
});
```

---

## 📚 Fixture Types in Our Project

### 1. **Direct Fixtures** (`helpers/fixtures.js`)
Simple data generators - return plain objects.

```javascript
const { userFixtures, productFixtures } = require('../helpers/fixtures');

// Generate user data
const customer = userFixtures.customer();
const admin = userFixtures.admin();

// Generate product data
const product = productFixtures.grocery(supplierId);
```

### 2. **Test Helpers** (`helpers/testHelpers.js`)
Complex scenarios - create data in database and return it.

```javascript
const { createTestUser, createTestOrder } = require('../helpers/testHelpers');

// Creates user in DB and returns user + token
const { user, token } = await createTestUser('customer');

// Creates complete order scenario in DB
const { order, customer, supplier, items } = await createTestOrder();
```

---

## 🎯 Real-World Examples

### Example 1: Testing Order Creation

```javascript
const { createTestUser } = require('../helpers/testHelpers');
const { productFixtures } = require('../helpers/fixtures');

describe('POST /api/orders', () => {
  it('should create order with items', async () => {
    // Setup: Create test user
    const { user, token } = await createTestUser('customer');
    
    // Setup: Create test products (fixtures)
    const product1 = productFixtures.grocery(1, { price: 10.00 });
    const product2 = productFixtures.grocery(1, { price: 15.00 });
    
    // Act: Create order
    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [
          { product_id: product1.id, quantity: 2 },
          { product_id: product2.id, quantity: 1 }
        ]
      });
    
    // Assert: Verify order created correctly
    expect(response.status).toBe(201);
    expect(response.body.total).toBe(35.00); // 10*2 + 15*1
  });
});
```

### Example 2: Testing Order Fulfillment

```javascript
const { createTestOrder } = require('../helpers/testHelpers');

describe('Order Fulfillment', () => {
  it('should accept order and charge customer', async () => {
    // Setup: Create complete order scenario
    const { order, supplierToken } = await createTestOrder({
      orderOverrides: {
        payment_method_id: 'pm_test_123',
        total: 50.00
      }
    });
    
    // Act: Accept order
    const response = await request(app)
      .post(`/api/orders/${order.id}/accept`)
      .set('Authorization', `Bearer ${supplierToken}`);
    
    // Assert: Order accepted and payment processed
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('confirmed');
    expect(response.body.payment_status).toBe('succeeded');
  });
});
```

### Example 3: Testing with Multiple Scenarios

```javascript
const { orderFixtures } = require('../helpers/fixtures');

describe('Order Status Updates', () => {
  const scenarios = [
    { from: 'pending', to: 'confirmed', shouldSucceed: true },
    { from: 'confirmed', to: 'preparing', shouldSucceed: true },
    { from: 'completed', to: 'pending', shouldSucceed: false }
  ];
  
  scenarios.forEach(({ from, to, shouldSucceed }) => {
    it(`should ${shouldSucceed ? 'allow' : 'reject'} ${from} → ${to}`, async () => {
      // Use fixture to create order with specific status
      const order = await createOrderInDB(
        orderFixtures.pending(1, 1, 1, { status: from })
      );
      
      const response = await updateOrderStatus(order.id, to);
      
      if (shouldSucceed) {
        expect(response.status).toBe(200);
      } else {
        expect(response.status).toBe(400);
      }
    });
  });
});
```

---

## 🔧 Available Fixtures

### User Fixtures
```javascript
userFixtures.customer(overrides)
userFixtures.supplierAdmin(overrides)
userFixtures.admin(overrides)
userFixtures.driver(overrides)
```

### Supplier Fixtures
```javascript
supplierFixtures.grocery(userId, overrides)
supplierFixtures.food(userId, overrides)
supplierFixtures.cleaning(userId, overrides)
```

### Product Fixtures
```javascript
productFixtures.grocery(supplierId, overrides)
productFixtures.meal(supplierId, overrides)
productFixtures.service(supplierId, overrides)
```

### Order Fixtures
```javascript
orderFixtures.pending(userId, supplierId, addressId, overrides)
orderFixtures.confirmed(userId, supplierId, addressId, overrides)
orderFixtures.completed(userId, supplierId, addressId, overrides)
```

### Order Item Fixtures
```javascript
orderItemFixtures.standard(orderId, productId, overrides)
```

### Address Fixtures
```javascript
addressFixtures.home(userId, overrides)
addressFixtures.work(userId, overrides)
```

### Cart Item Fixtures
```javascript
cartItemFixtures.standard(userId, productId, overrides)
```

---

## 🎨 Best Practices

### 1. **Use Overrides for Specific Cases**
```javascript
// Default values
const user = userFixtures.customer();

// Override specific fields
const premiumUser = userFixtures.customer({
  email: 'premium@test.com',
  first_name: 'Premium'
});
```

### 2. **Combine Fixtures for Complex Scenarios**
```javascript
const customer = userFixtures.customer();
const supplier = supplierFixtures.grocery(1);
const product = productFixtures.grocery(supplier.id);
const address = addressFixtures.home(customer.id);
const order = orderFixtures.pending(
  customer.id, 
  supplier.id, 
  address.id
);
```

### 3. **Use Test Helpers for DB Operations**
```javascript
// Instead of manually inserting fixtures
const user = userFixtures.customer();
await knex('users').insert(user);

// Use test helper (does it all)
const { user, token } = await createTestUser('customer');
```

### 4. **Keep Fixtures Simple**
```javascript
// ✅ GOOD: Simple, predictable
const user = userFixtures.customer();

// ❌ BAD: Too much logic in fixture
const user = userFixtures.customerWithComplexBusinessLogic();
```

---

## 📊 When to Use What

| Scenario | Use This |
|----------|----------|
| Need plain data object | Direct fixtures (`fixtures.js`) |
| Need data in database | Test helpers (`testHelpers.js`) |
| Need authentication token | `createTestUser()` |
| Need complete order scenario | `createTestOrder()` |
| Need to test edge cases | Fixtures with overrides |
| Need multiple similar tests | Fixtures in loop/forEach |

---

## 🎯 Summary

**Fixtures are:**
- ✅ Data generators
- ✅ Used BY tests
- ✅ Reusable and consistent
- ✅ Customizable with overrides

**Fixtures are NOT:**
- ❌ Tested themselves
- ❌ Business logic
- ❌ The thing being tested
- ❌ Complex algorithms

**Remember:**
> "Don't test your tools, use them to test your code!"

---

## 📚 See Also

- `helpers/fixtures.js` - All fixture definitions
- `helpers/testHelpers.js` - Complex test scenarios
- `helpers/testDatabase.js` - Database management
- `integration/orderFulfillment.test.js` - Real usage examples

---

**Status**: ✅ **FIXTURES ARE TOOLS, NOT TESTS!**
