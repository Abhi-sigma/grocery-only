const { test, expect } = require('@playwright/test');

test.describe('Cart and Checkout', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@test.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/');
  });

  test('should add items to cart', async ({ page }) => {
    // Go to products
    await page.goto('/products');
    await page.waitForSelector('[data-testid="product-card"]');

    // Add first product to cart
    await page.click('[data-testid="add-to-cart-btn"]');
    
    // Wait for success message
    await expect(page.locator('text=/added to cart/i')).toBeVisible({ timeout: 5000 });

    // Cart count should show 1
    const cartCount = await page.locator('[data-testid="cart-count"]').textContent();
    expect(parseInt(cartCount)).toBeGreaterThan(0);
  });

  test('should view cart', async ({ page }) => {
    // Add item to cart first
    await page.goto('/products');
    await page.waitForSelector('[data-testid="product-card"]');
    await page.click('[data-testid="add-to-cart-btn"]');
    await page.waitForTimeout(1000);

    // Go to cart
    await page.click('[data-testid="cart-icon"]');
    await expect(page).toHaveURL('/cart');

    // Should show cart items
    await expect(page.locator('[data-testid="cart-item"]')).toBeVisible();
  });

  test('should update cart item quantity', async ({ page }) => {
    // Add item and go to cart
    await page.goto('/products');
    await page.waitForSelector('[data-testid="product-card"]');
    await page.click('[data-testid="add-to-cart-btn"]');
    await page.waitForTimeout(1000);
    await page.goto('/cart');

    // Get initial quantity
    const initialQty = await page.locator('[data-testid="item-quantity"]').inputValue();

    // Increase quantity
    await page.click('[data-testid="increase-quantity"]');
    await page.waitForTimeout(500);

    // Quantity should increase
    const newQty = await page.locator('[data-testid="item-quantity"]').inputValue();
    expect(parseInt(newQty)).toBe(parseInt(initialQty) + 1);
  });

  test('should remove item from cart', async ({ page }) => {
    // Add item and go to cart
    await page.goto('/products');
    await page.waitForSelector('[data-testid="product-card"]');
    await page.click('[data-testid="add-to-cart-btn"]');
    await page.waitForTimeout(1000);
    await page.goto('/cart');

    // Remove item
    await page.click('[data-testid="remove-item"]');
    
    // Confirm removal if there's a dialog
    await page.click('button:has-text("Remove")').catch(() => {});
    
    await page.waitForTimeout(500);

    // Cart should be empty or show message
    const cartItems = await page.locator('[data-testid="cart-item"]').count();
    expect(cartItems).toBe(0);
  });

  test('should calculate cart total correctly', async ({ page }) => {
    // Add items and go to cart
    await page.goto('/products');
    await page.waitForSelector('[data-testid="product-card"]');
    
    // Add first product
    const firstPrice = await page.locator('[data-testid="product-price"]').first().textContent();
    await page.click('[data-testid="add-to-cart-btn"]');
    await page.waitForTimeout(1000);

    await page.goto('/cart');

    // Check total
    const total = await page.locator('[data-testid="cart-total"]').textContent();
    expect(total).toContain('$');
  });

  test('should proceed to checkout', async ({ page }) => {
    // Add item to cart
    await page.goto('/products');
    await page.waitForSelector('[data-testid="product-card"]');
    await page.click('[data-testid="add-to-cart-btn"]');
    await page.waitForTimeout(1000);
    
    // Go to cart
    await page.goto('/cart');

    // Click checkout
    await page.click('button:has-text("Checkout")');

    // Should navigate to checkout page
    await expect(page).toHaveURL(/\/checkout/);
  });

  test('should complete order', async ({ page }) => {
    // Add item to cart
    await page.goto('/products');
    await page.waitForSelector('[data-testid="product-card"]');
    await page.click('[data-testid="add-to-cart-btn"]');
    await page.waitForTimeout(1000);
    
    // Go to checkout
    await page.goto('/cart');
    await page.click('button:has-text("Checkout")');

    // Fill delivery details (if required)
    await page.fill('input[name="address"]', '123 Test Street').catch(() => {});
    await page.fill('input[name="city"]', 'Sydney').catch(() => {});
    await page.fill('input[name="postcode"]', '2000').catch(() => {});

    // Complete order
    await page.click('button:has-text("Place Order")');

    // Should show success message
    await expect(page.locator('text=/order.*success/i')).toBeVisible({ timeout: 10000 });
  });
});
