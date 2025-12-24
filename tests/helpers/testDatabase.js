/**
 * Test Database Helper
 * Manages test database lifecycle and provides utilities
 */

const knex = require('knex');
const config = require('../../grocery-api/knexfile');

let testDb = null;

/**
 * Initialize test database
 */
async function setupTestDatabase() {
  if (testDb) return testDb;

  // Use test database configuration
  testDb = knex(config.test);

  console.log('📦 Running migrations on test database...');
  
  try {
    // Drop all tables for clean slate (skip rollback to avoid constraint issues)
    console.log('🧹 Dropping all tables...');
    await testDb.raw('DROP SCHEMA public CASCADE');
    await testDb.raw('CREATE SCHEMA public');
    await testDb.raw('GRANT ALL ON SCHEMA public TO postgres');
    await testDb.raw('GRANT ALL ON SCHEMA public TO public');
    
    // Run all migrations fresh
    console.log('⬆️  Running migrations...');
    const [batchNo, migrations] = await testDb.migrate.latest();
    
    if (migrations.length > 0) {
      console.log(`✅ Ran ${migrations.length} migrations (batch ${batchNo}):`);
      migrations.forEach(m => console.log(`   - ${m}`));
    } else {
      console.log('✅ Database is up to date');
    }
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    throw error;
  }

  return testDb;
}

/**
 * Clean all tables (keep schema)
 * Much faster than dropping/recreating
 */
async function cleanDatabase(db) {
  // If no db provided, ensure testDb is initialized
  if (!db) {
    if (!testDb) {
      await setupTestDatabase();
    }
    db = testDb;
  }
  
  if (!db) throw new Error('Database not initialized');

  // Get all table names from PostgreSQL
  const result = await db.raw(`
    SELECT tablename 
    FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename NOT IN ('knex_migrations', 'knex_migrations_lock')
  `);
  
  const tables = result.rows.map(row => row.tablename);

  // Truncate all tables with CASCADE to handle foreign keys
  for (const table of tables) {
    await db.raw(`TRUNCATE TABLE "${table}" RESTART IDENTITY CASCADE`);
  }
}

/**
 * Close database connection
 */
async function teardownTestDatabase() {
  if (testDb) {
    await testDb.destroy();
    testDb = null;
  }
}

/**
 * Begin transaction (for rollback testing)
 */
async function beginTransaction(db = testDb) {
  return await db.transaction();
}

module.exports = {
  setupTestDatabase,
  cleanDatabase,
  teardownTestDatabase,
  beginTransaction,
  getTestDb: () => testDb
};
