const { defineConfig, devices } = require('@playwright/test');

/**
 * Playwright Configuration for E2E Tests
 * Located in: grocery/tests/e2e/
 */

module.exports = defineConfig({
  testDir: './',
  fullyParallel: false, // Run tests sequentially for data consistency
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1, // Single worker to avoid database conflicts
  
  // Output
  outputDir: './test-results',
  
  // Reporters
  reporter: [
    ['html', { outputFolder: './playwright-report' }],
    ['list'],
    ['json', { outputFile: './test-results.json' }]
  ],
  
  use: {
    // Base URL for the application
    baseURL: 'http://localhost:3008',
    
    // Collect trace on first retry
    trace: 'on-first-retry',
    
    // Screenshots
    screenshot: 'only-on-failure',
    
    // Videos
    video: 'retain-on-failure',
    
    // Timeout
    actionTimeout: 10000,
    navigationTimeout: 30000,
  },

  // Test projects for different browsers
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],

  // Global timeout
  timeout: 60000,

  // Servers should be started manually before running tests
  // Backend: cd grocery-api && npm run start:test
  // Frontend: cd grocery-web && npm start
});
