const { test, expect } = require('@playwright/test');

test.describe('Products', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/products');
  });

  test('should display products list', async ({ page }) => {
    // Wait for products to load
    await page.waitForSelector('[data-testid="product-card"]', { timeout: 10000 });

    // Should have at least one product
    const products = await page.locator('[data-testid="product-card"]').count();
    expect(products).toBeGreaterThan(0);
  });

  test('should search for products', async ({ page }) => {
    // Type in search box
    await page.fill('input[placeholder*="Search"]', 'apple');
    await page.click('button[aria-label="search"]');

    // Wait for results
    await page.waitForTimeout(1000);

    // Should show products with "apple" in name or description
    const productNames = await page.locator('[data-testid="product-name"]').allTextContents();
    const hasApple = productNames.some(name => name.toLowerCase().includes('apple'));
    expect(hasApple).toBeTruthy();
  });

  test('should filter products by category', async ({ page }) => {
    // Click on a category filter
    await page.click('text=Fruits & Vegetables');
    
    // Wait for filtered results
    await page.waitForTimeout(1000);

    // Should show only products from that category
    const products = await page.locator('[data-testid="product-card"]').count();
    expect(products).toBeGreaterThan(0);
  });

  test('should filter products by supplier', async ({ page }) => {
    // Select a supplier from dropdown
    await page.click('[data-testid="supplier-filter"]');
    await page.click('text=Fresh Grocery Market');
    
    // Wait for filtered results
    await page.waitForTimeout(1000);

    // Should show only products from that supplier
    const products = await page.locator('[data-testid="product-card"]').count();
    expect(products).toBeGreaterThan(0);
  });

  test('should view product details', async ({ page }) => {
    // Click on first product
    await page.click('[data-testid="product-card"]');

    // Should navigate to product detail page
    await expect(page).toHaveURL(/\/products\/\d+/);

    // Should show product details
    await expect(page.locator('[data-testid="product-name"]')).toBeVisible();
    await expect(page.locator('[data-testid="product-price"]')).toBeVisible();
    await expect(page.locator('[data-testid="product-description"]')).toBeVisible();
  });

  test('should add product to cart', async ({ page, context }) => {
    // Login first
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@test.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.click('button[type="submit"]');
    
    // Go to products
    await page.goto('/products');
    await page.waitForSelector('[data-testid="product-card"]');

    // Get initial cart count
    const initialCartCount = await page.locator('[data-testid="cart-count"]').textContent();

    // Add to cart
    await page.click('[data-testid="add-to-cart-btn"]');

    // Wait for cart to update
    await page.waitForTimeout(1000);

    // Cart count should increase
    const newCartCount = await page.locator('[data-testid="cart-count"]').textContent();
    expect(parseInt(newCartCount)).toBeGreaterThan(parseInt(initialCartCount || '0'));
  });
});
