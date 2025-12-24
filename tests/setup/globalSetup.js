/**
 * Global Setup for Tests
 * Runs once before all tests
 */

const { setupTestDatabase } = require('../helpers/testDatabase');

module.exports = async () => {
  console.log('\n🔧 Global Test Setup Starting...\n');
  
  // Setup test database with migrations
  await setupTestDatabase();
  
  console.log('\n✅ Global Test Setup Complete!\n');
};
