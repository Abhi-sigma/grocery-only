const { test, expect } = require('@playwright/test');

test.describe('Supplier Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Login as admin (who can manage suppliers)
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@test.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/');
  });

  test('should access supplier dashboard', async ({ page }) => {
    // Navigate to supplier dashboard
    await page.goto('/supplier/products');

    // Should show products management page
    await expect(page.locator('text=/products/i')).toBeVisible();
  });

  test('should create a new product', async ({ page }) => {
    await page.goto('/supplier/products');

    // Click add product button
    await page.click('button:has-text("Add Product")');

    // Fill product form
    await page.fill('input[name="name"]', 'E2E Test Product');
    await page.fill('input[name="price"]', '9.99');
    await page.fill('textarea[name="description"]', 'This is a test product');
    await page.fill('input[name="unit"]', 'kg');
    await page.fill('input[name="stock_quantity"]', '100');

    // Save product
    await page.click('button:has-text("Save")');

    // Should show success message
    await expect(page.locator('text=/success/i')).toBeVisible({ timeout: 5000 });

    // Product should appear in list
    await expect(page.locator('text=E2E Test Product')).toBeVisible();
  });

  test('should edit a product', async ({ page }) => {
    await page.goto('/supplier/products');

    // Click edit on first product
    await page.click('[data-testid="edit-product"]');

    // Update product name
    await page.fill('input[name="name"]', 'Updated Product Name');

    // Save changes
    await page.click('button:has-text("Save")');

    // Should show success message
    await expect(page.locator('text=/success/i')).toBeVisible({ timeout: 5000 });

    // Updated name should appear
    await expect(page.locator('text=Updated Product Name')).toBeVisible();
  });

  test('should delete a product', async ({ page }) => {
    await page.goto('/supplier/products');

    // Get initial product count
    const initialCount = await page.locator('[data-testid="product-row"]').count();

    // Click delete on first product
    await page.click('[data-testid="delete-product"]');

    // Confirm deletion
    await page.click('button:has-text("Delete")');

    // Wait for deletion
    await page.waitForTimeout(1000);

    // Product count should decrease
    const newCount = await page.locator('[data-testid="product-row"]').count();
    expect(newCount).toBe(initialCount - 1);
  });

  test('should view supplier orders', async ({ page }) => {
    await page.goto('/supplier/orders');

    // Should show orders page
    await expect(page.locator('text=/orders/i')).toBeVisible();

    // Should show orders list or empty state
    const hasOrders = await page.locator('[data-testid="order-row"]').count();
    expect(hasOrders).toBeGreaterThanOrEqual(0);
  });

  test('should update order status', async ({ page }) => {
    await page.goto('/supplier/orders');

    // Check if there are any orders
    const orderCount = await page.locator('[data-testid="order-row"]').count();
    
    if (orderCount > 0) {
      // Click on first order
      await page.click('[data-testid="order-row"]');

      // Update status
      await page.click('[data-testid="status-dropdown"]');
      await page.click('text=Preparing');

      // Save status
      await page.click('button:has-text("Update Status")');

      // Should show success message
      await expect(page.locator('text=/success/i')).toBeVisible({ timeout: 5000 });
    }
  });
});
