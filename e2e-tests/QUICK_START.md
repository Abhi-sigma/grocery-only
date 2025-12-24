# E2E Tests - Quick Start Guide

## 🚀 First Time Setup (5 minutes)

```bash
# 1. Install dependencies
cd e2e-tests
npm install

# 2. Install Playwright browsers
npx playwright install

# Done! Ready to run tests.
```

## ▶️ Running Tests

### Option 1: UI Mode (RECOMMENDED for development)
```bash
npm run test:ui
```
- Interactive test runner
- See tests execute in real-time
- Easy debugging
- Time-travel through steps

### Option 2: Headless Mode (for CI/CD)
```bash
npm test
```
- Runs all tests in background
- Generates HTML report
- Fastest execution

### Option 3: Headed Mode (see browser)
```bash
npm run test:headed
```
- Watch tests run in actual browser
- Good for debugging

### Option 4: Run specific test
```bash
npx playwright test tests/01-auth.spec.js
npx playwright test tests/02-products.spec.js
```

## 📊 View Results

```bash
# Open HTML report
npm run report

# Results are in: playwright-report/index.html
```

## 🐛 Debugging

### Debug specific test
```bash
npm run test:debug
```

### Add breakpoint in test
```javascript
test('my test', async ({ page }) => {
  await page.goto('/products');
  await page.pause(); // Pauses here - inspect in browser
  await page.click('button');
});
```

## ⚙️ Prerequisites

Before running tests, you need to start the servers manually:

### 1. Start Backend (with test database)
```bash
cd grocery-api
npm run start:test
```
This starts the backend on port 3007 using the test database.

### 2. Start Frontend
```bash
cd grocery-web
npm start
```
This starts the frontend on port 3003.

### 3. Run Tests
```bash
cd e2e-tests
npm run test:ui
```

## 🎯 Test Scenarios

### Authentication (5 tests)
- ✅ User registration
- ✅ Login/logout
- ✅ Invalid credentials
- ✅ Protected routes

### Products (6 tests)
- ✅ Browse products
- ✅ Search & filter
- ✅ View details
- ✅ Add to cart

### Suppliers (4 tests)
- ✅ List suppliers
- ✅ View details
- ✅ Supplier products

### Cart & Checkout (8 tests)
- ✅ Cart operations
- ✅ Quantity updates
- ✅ Checkout flow

### Supplier Dashboard (6 tests)
- ✅ Product management
- ✅ Order management

## 🔧 Common Issues

### "Cannot find element"
- Check if element has `data-testid` attribute
- Use `page.pause()` to inspect page

### "Timeout waiting for element"
- Increase timeout: `{ timeout: 10000 }`
- Check if backend/frontend are running

### "Port already in use"
- Stop other instances of backend/frontend
- Or change ports in `playwright.config.js`

## 📝 Writing New Tests

```javascript
const { test, expect } = require('@playwright/test');

test('my new test', async ({ page }) => {
  // Navigate
  await page.goto('/products');
  
  // Interact
  await page.click('[data-testid="add-to-cart-btn"]');
  
  // Assert
  await expect(page.locator('[data-testid="cart-count"]')).toHaveText('1');
});
```

## 🎨 Best Practices

1. **Use data-testid** - Most reliable selector
2. **Wait for elements** - Use `waitForSelector` when needed
3. **Independent tests** - Each test should work standalone
4. **Descriptive names** - Clear test descriptions
5. **Clean up** - Reset state if needed

## 📚 Resources

- [Playwright Docs](https://playwright.dev)
- [Test Examples](./tests/)
- [Full Documentation](../E2E_IMPLEMENTATION_SUMMARY.md)

## ✅ Quick Checklist

Before running tests:
- [ ] Playwright installed: `npx playwright install`
- [ ] npm dependencies installed: `npm install`
- [ ] Backend running: `cd grocery-api && npm run start:test`
- [ ] Frontend running: `cd grocery-web && npm start`

**Note:** Servers must be started manually before running tests!

## 🚀 Run Everything

```bash
# From grocery root directory
run-all-tests.bat
```

This runs:
1. Backend Jest tests
2. Database setup
3. Server startup
4. E2E tests
5. Report generation

**Total time: ~2-3 minutes**
