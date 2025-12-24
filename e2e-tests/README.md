# Grocery Platform - E2E Tests

End-to-end tests for the Grocery Delivery Platform using Playwright.

## Prerequisites

1. **Backend running** on `http://localhost:3007`
2. **Frontend running** on `http://localhost:3003`
3. **Test database** populated with test data

## Setup

```bash
cd e2e-tests
npm install
npx playwright install
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in UI mode (recommended for development)
```bash
npm run test:ui
```

### Run tests in headed mode (see browser)
```bash
npm run test:headed
```

### Run specific test file
```bash
npx playwright test tests/01-auth.spec.js
```

### Run tests in specific browser
```bash
npm run test:chrome
npm run test:firefox
```

### Debug tests
```bash
npm run test:debug
```

### View test report
```bash
npm run report
```

## Test Structure

```
tests/
├── 01-auth.spec.js           # Authentication flows
├── 02-products.spec.js        # Product browsing and search
├── 03-suppliers.spec.js       # Supplier listing and details
├── 04-cart-checkout.spec.js   # Shopping cart and checkout
└── 05-supplier-dashboard.spec.js  # Supplier admin features
```

## Test Data Requirements

Before running tests, ensure your test database has:

1. **Admin user**
   - Email: `admin@test.com`
   - Password: `admin123`

2. **Test suppliers** with products
3. **Test categories**

You can seed the test database by running:
```bash
cd ../grocery-api
npm run seed:test
```

## Writing New Tests

### Test Template
```javascript
const { test, expect } = require('@playwright/test');

test.describe('Feature Name', () => {
  test.beforeEach(async ({ page }) => {
    // Setup before each test
    await page.goto('/');
  });

  test('should do something', async ({ page }) => {
    // Test steps
    await page.click('button');
    await expect(page.locator('text=Success')).toBeVisible();
  });
});
```

### Best Practices

1. **Use data-testid attributes** for reliable selectors
2. **Wait for elements** before interacting
3. **Use descriptive test names**
4. **Keep tests independent** - each test should work standalone
5. **Clean up after tests** - reset state if needed
6. **Use page objects** for complex pages (optional)

### Adding data-testid to Components

In your React components, add `data-testid` attributes:

```jsx
<button data-testid="add-to-cart-btn">Add to Cart</button>
<div data-testid="product-card">{product.name}</div>
<span data-testid="cart-count">{cartCount}</span>
```

## CI/CD Integration

### GitHub Actions Example

```yaml
name: E2E Tests

on: [push, pull_request]

jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          cd grocery-api && npm install
          cd ../grocery-web && npm install
          cd ../e2e-tests && npm install
      
      - name: Setup test database
        run: |
          cd grocery-api
          npm run migrate:test
          npm run seed:test
      
      - name: Install Playwright
        run: cd e2e-tests && npx playwright install --with-deps
      
      - name: Run E2E tests
        run: cd e2e-tests && npm test
      
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: e2e-tests/playwright-report/
```

## Troubleshooting

### Tests timing out
- Increase timeout in `playwright.config.js`
- Check if backend/frontend are running
- Check network requests in browser DevTools

### Elements not found
- Add `data-testid` attributes to components
- Use `page.waitForSelector()` before interacting
- Check if element is visible: `await expect(element).toBeVisible()`

### Database state issues
- Run tests sequentially (workers: 1)
- Clean database before tests
- Use unique test data (timestamps, UUIDs)

## Debugging

### Visual debugging
```bash
npm run test:debug
```

### Screenshots on failure
Screenshots are automatically saved in `test-results/` folder

### Video recording
Videos are recorded on failure and saved in `test-results/`

### Trace viewer
```bash
npx playwright show-trace test-results/trace.zip
```

## Coverage

E2E tests cover:
- ✅ User authentication (register, login, logout)
- ✅ Product browsing and search
- ✅ Supplier listing and details
- ✅ Shopping cart operations
- ✅ Checkout flow
- ✅ Supplier dashboard (product management)
- ✅ Order management

## Next Steps

1. Add more test scenarios for edge cases
2. Add performance tests
3. Add accessibility tests
4. Add visual regression tests
5. Integrate with CI/CD pipeline
