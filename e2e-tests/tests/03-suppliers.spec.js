const { test, expect } = require('@playwright/test');

test.describe('Suppliers', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/suppliers');
  });

  test('should display suppliers list', async ({ page }) => {
    // Wait for suppliers to load
    await page.waitForSelector('[data-testid="supplier-card"]', { timeout: 10000 });

    // Should have at least one supplier
    const suppliers = await page.locator('[data-testid="supplier-card"]').count();
    expect(suppliers).toBeGreaterThan(0);
  });

  test('should view supplier details', async ({ page }) => {
    // Click on first supplier
    await page.click('[data-testid="supplier-card"]');

    // Should navigate to supplier detail page
    await expect(page).toHaveURL(/\/suppliers\/\d+/);

    // Should show supplier details
    await expect(page.locator('[data-testid="supplier-name"]')).toBeVisible();
    await expect(page.locator('[data-testid="supplier-description"]')).toBeVisible();
  });

  test('should show supplier products', async ({ page }) => {
    // Click on first supplier
    await page.click('[data-testid="supplier-card"]');

    // Should show products from this supplier
    await page.waitForSelector('[data-testid="product-card"]', { timeout: 10000 });
    
    const products = await page.locator('[data-testid="product-card"]').count();
    expect(products).toBeGreaterThan(0);
  });

  test('should navigate back to suppliers list', async ({ page }) => {
    // Go to supplier detail
    await page.click('[data-testid="supplier-card"]');
    await expect(page).toHaveURL(/\/suppliers\/\d+/);

    // Click back button
    await page.click('text=Back to Suppliers');

    // Should be back on suppliers list
    await expect(page).toHaveURL('/suppliers');
  });
});
