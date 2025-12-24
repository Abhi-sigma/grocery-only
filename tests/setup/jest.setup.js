/**
 * Jest Setup File
 * Runs before each test file
 */

const { cleanDatabase } = require('../helpers/testDatabase');

// Clean database before each test file
beforeEach(async () => {
  await cleanDatabase();
});

// Increase timeout for slow operations
jest.setTimeout(30000);
