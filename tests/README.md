# Grocery Tests

Centralized testing for the Grocery Delivery Platform.

## 📁 Structure

```
tests/
├── unit/              # Unit tests (fast, isolated)
├── integration/       # Integration tests (API, DB)
├── e2e/              # End-to-end tests (Playwright)
├── helpers/          # Shared test utilities
├── setup/            # Jest setup files
├── coverage/         # Coverage reports
├── jest.config.js    # Jest configuration
└── package.json      # Test dependencies & scripts
```

## 🚀 Quick Start

### Setup
```bash
cd tests
npm install
npm run migrate  # Run database migrations
```

### Run Tests
```bash
# All unit & integration tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# E2E tests
npm run test:e2e

# All tests (unit + integration + e2e)
npm run test:all

# With coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

### E2E Tests
```bash
# UI mode (interactive)
npm run test:e2e:ui

# Headed mode (see browser)
npm run test:e2e:headed

# Debug mode
npm run test:e2e:debug

# View report
npm run test:e2e:report
```

## 📊 Test Types

### Unit Tests (`unit/`)
- **Purpose**: Test individual functions/modules in isolation
- **Speed**: Very fast (< 1s)
- **Dependencies**: None (mocked)
- **Example**: Price calculations, validators, formatters

### Integration Tests (`integration/`)
- **Purpose**: Test API endpoints and database interactions
- **Speed**: Fast (< 10s)
- **Dependencies**: Test database
- **Example**: Order creation, user authentication, payment processing

### E2E Tests (`e2e/`)
- **Purpose**: Test complete user workflows
- **Speed**: Slow (minutes)
- **Dependencies**: Full stack (API + Frontend)
- **Example**: Complete checkout flow, supplier dashboard

## 🛠️ Test Helpers

### `helpers/testDatabase.js`
- Setup/teardown test database
- Auto-run migrations
- Clean data between tests

### `helpers/fixtures.js`
- Reusable test data factories
- User, supplier, product, order fixtures

### `helpers/testHelpers.js`
- Common test utilities
- Create test users, orders, etc.
- Mock Stripe & Firebase

## 📝 Writing Tests

### Unit Test Example
```javascript
// tests/unit/priceCalculator.test.js
describe('Price Calculator', () => {
  it('should calculate total with tax', () => {
    const result = calculateTotal(100, 0.1);
    expect(result).toBe(110);
  });
});
```

### Integration Test Example
```javascript
// tests/integration/orders.test.js
const { createTestOrder } = require('../helpers/testHelpers');

describe('Orders API', () => {
  it('should create order', async () => {
    const { order, customerToken } = await createTestOrder();
    
    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ ... });
    
    expect(response.status).toBe(201);
  });
});
```

### E2E Test Example
```javascript
// tests/e2e/checkout.spec.js
test('complete checkout flow', async ({ page }) => {
  await page.goto('/');
  await page.click('text=Add to Cart');
  await page.click('text=Checkout');
  // ... complete flow
});
```

## 🎯 Coverage Goals

- **Unit Tests**: 80%+ coverage
- **Integration Tests**: All critical API endpoints
- **E2E Tests**: All major user workflows

## 🔧 Configuration

### Jest (`jest.config.js`)
- Configured for both unit and integration tests
- Auto-migration on startup
- Clean data between tests
- Coverage thresholds

### Playwright (`e2e/playwright.config.js`)
- Multi-browser testing
- Screenshots on failure
- Video recording
- Trace on retry

## 📈 CI/CD Integration

```yaml
# Example GitHub Actions
- name: Run Tests
  run: |
    cd tests
    npm install
    npm run migrate
    npm run test:coverage
    npm run test:e2e
```

## 🐛 Debugging

### Jest Tests
```bash
# Run specific test
npm test -- orderFulfillment.test.js

# Debug mode
node --inspect-brk node_modules/.bin/jest --runInBand
```

### Playwright Tests
```bash
# Debug mode
npm run test:e2e:debug

# UI mode
npm run test:e2e:ui
```

## 📚 Best Practices

1. **Test-First Development**: Write tests before implementation
2. **Isolation**: Each test should be independent
3. **Fast Feedback**: Keep tests fast
4. **Clear Names**: Describe what's being tested
5. **Arrange-Act-Assert**: Structure tests clearly
6. **Mock External Services**: Don't hit real APIs
7. **Clean Data**: Reset between tests

## 🔗 Related Documentation

- [Professional Testing Guide](../PROFESSIONAL_TESTING_GUIDE.md)
- [Test Coverage Report](../TEST_COVERAGE_REPORT.md)
- [Order Fulfillment System](../ORDER_FULFILLMENT_SYSTEM_REPORT.md)

---

**Status**: ✅ **READY TO USE**

Run `npm install` and `npm run migrate` to get started!
