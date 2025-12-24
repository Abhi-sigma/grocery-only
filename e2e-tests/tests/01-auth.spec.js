const { test, expect } = require('@playwright/test');

test.describe('Authentication', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should register a new user', async ({ page }) => {
    // Navigate to register page
    await page.click('text=Register');
    await expect(page).toHaveURL(/.*register/);

    // Fill registration form
    await page.fill('input[name="email"]', `test${Date.now()}@example.com`);
    await page.fill('input[name="password"]', 'Test123!@#');
    await page.fill('input[name="first_name"]', 'Test');
    await page.fill('input[name="last_name"]', 'User');
    await page.fill('input[name="phone"]', '0400000000');

    // Submit form
    await page.click('button[type="submit"]');

    // Should redirect to home page after successful registration
    await expect(page).toHaveURL('/');
    
    // Should show user is logged in
    await expect(page.locator('text=Test User')).toBeVisible();
  });

  test('should login with valid credentials', async ({ page }) => {
    // Navigate to login page
    await page.click('text=Login');
    await expect(page).toHaveURL(/.*login/);

    // Fill login form
    await page.fill('input[name="email"]', 'admin@test.com');
    await page.fill('input[name="password"]', 'admin123');

    // Submit form
    await page.click('button[type="submit"]');

    // Should redirect to home page
    await expect(page).toHaveURL('/');
    
    // Should show user is logged in
    await expect(page.locator('text=Admin')).toBeVisible();
  });

  test('should show error with invalid credentials', async ({ page }) => {
    await page.click('text=Login');
    
    await page.fill('input[name="email"]', 'wrong@example.com');
    await page.fill('input[name="password"]', 'wrongpassword');
    
    await page.click('button[type="submit"]');

    // Should show error message
    await expect(page.locator('text=/invalid|credentials/i')).toBeVisible();
  });

  test('should logout successfully', async ({ page }) => {
    // Login first
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@test.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.click('button[type="submit"]');
    
    await expect(page).toHaveURL('/');

    // Logout
    await page.click('text=Logout');

    // Should show login button again
    await expect(page.locator('text=Login')).toBeVisible();
  });

  test('should protect routes requiring authentication', async ({ page }) => {
    // Try to access protected route without login
    await page.goto('/orders');

    // Should redirect to login
    await expect(page).toHaveURL(/.*login/);
  });
});
