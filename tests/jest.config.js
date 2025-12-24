/**
 * Jest Configuration for Grocery Tests
 * Centralized test configuration for all test types
 */

module.exports = {
  // Test environment
  testEnvironment: 'node',
  
  // Root directory (current directory - tests/)
  rootDir: './',
  
  // Test patterns
  testMatch: [
    '<rootDir>/unit/**/*.test.js',
    '<rootDir>/integration/**/*.test.js'
  ],
  
  // Setup files
  globalSetup: '<rootDir>/setup/globalSetup.js',
  globalTeardown: '<rootDir>/setup/globalTeardown.js',
  setupFilesAfterEnv: ['<rootDir>/setup/jest.setup.js'],
  
  // Coverage
  coverageDirectory: '<rootDir>/coverage',
  collectCoverageFrom: [
    '../grocery-api/routes/**/*.js',
    '../grocery-api/lib/**/*.js',
    '../grocery-api/utils/**/*.js',
    '!**/node_modules/**',
    '!**/__tests__/**',
    '!**/tests/**'
  ],
  coverageThreshold: {
    global: {
      branches: 50,
      functions: 50,
      lines: 50,
      statements: 50
    }
  },
  
  // Module paths
  modulePaths: ['<rootDir>'],
  
  // Timeout
  testTimeout: 30000,
  
  // Run tests sequentially (important for DB tests)
  maxWorkers: 1,
  
  // Verbose output
  verbose: true,
  
  // Detect open handles
  detectOpenHandles: true,
  forceExit: true,
  
  // Projects for different test types
  projects: [
    {
      displayName: 'unit',
      testMatch: ['<rootDir>/unit/**/*.test.js'],
      testEnvironment: 'node'
    },
    {
      displayName: 'integration',
      testMatch: ['<rootDir>/integration/**/*.test.js'],
      testEnvironment: 'node',
      globalSetup: '<rootDir>/setup/globalSetup.js',
      globalTeardown: '<rootDir>/setup/globalTeardown.js'
    }
  ]
};
