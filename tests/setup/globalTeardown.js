/**
 * Global Teardown for Tests
 * Runs once after all tests
 */

const { teardownTestDatabase } = require('../helpers/testDatabase');

module.exports = async () => {
  console.log('\n🧹 Global Test Teardown Starting...\n');
  
  // Close database connections
  await teardownTestDatabase();
  
  console.log('\n✅ Global Test Teardown Complete!\n');
};
