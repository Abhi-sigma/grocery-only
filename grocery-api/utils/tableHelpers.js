/**
 * Table Helper Utilities
 * Provides safe table operations with existence checks
 */

/**
 * Check if a table exists in the database
 * @param {object} knex - Knex instance
 * @param {string} tableName - Name of the table to check
 * @returns {Promise<boolean>} - True if table exists
 */
async function tableExists(knex, tableName) {
  try {
    const result = await knex.raw(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = ?
      )
    `, [tableName]);
    
    return result.rows[0].exists;
  } catch (error) {
    console.error(`Error checking table existence for ${tableName}:`, error.message);
    return false;
  }
}

/**
 * Safe query wrapper that returns empty array if table doesn't exist
 * @param {object} knex - Knex instance
 * @param {string} tableName - Name of the table to query
 * @param {function} queryBuilder - Function that builds the query
 * @returns {Promise<array>} - Query results or empty array
 */
async function safeQuery(knex, tableName, queryBuilder) {
  try {
    const exists = await tableExists(knex, tableName);
    if (!exists) {
      console.log(`⚠️  Table '${tableName}' does not exist, returning empty array`);
      return [];
    }
    
    return await queryBuilder(knex);
  } catch (error) {
    console.error(`Error in safeQuery for ${tableName}:`, error.message);
    return [];
  }
}

/**
 * Safe join query that handles missing tables gracefully
 * @param {object} knex - Knex instance
 * @param {array} tables - Array of table names to check
 * @param {function} queryBuilder - Function that builds the query
 * @returns {Promise<array>} - Query results or empty array
 */
async function safeJoinQuery(knex, tables, queryBuilder) {
  try {
    // Check if all required tables exist
    const checks = await Promise.all(
      tables.map(table => tableExists(knex, table))
    );
    
    const missingTables = tables.filter((table, index) => !checks[index]);
    
    if (missingTables.length > 0) {
      console.log(`⚠️  Missing tables: ${missingTables.join(', ')}, returning empty array`);
      return [];
    }
    
    return await queryBuilder(knex);
  } catch (error) {
    console.error(`Error in safeJoinQuery:`, error.message);
    return [];
  }
}

module.exports = {
  tableExists,
  safeQuery,
  safeJoinQuery
};
