/**
 * Migration: Add 'superadmin' to users role enum
 * 
 * This migration adds 'superadmin' as a valid role value for users.
 * The existing 'admin' role is kept for backward compatibility.
 */

exports.up = async function(knex) {
  // PostgreSQL: Alter the enum type to add 'superadmin'
  await knex.raw(`
    ALTER TABLE users 
    DROP CONSTRAINT IF EXISTS users_role_check;
  `);
  
  await knex.raw(`
    ALTER TABLE users 
    ADD CONSTRAINT users_role_check 
    CHECK (role IN ('customer', 'supplier_admin', 'driver', 'admin', 'superuser', 'superadmin'));
  `);
  
  console.log('✅ Added superadmin role to users table');
};

exports.down = async function(knex) {
  // Revert back to original constraint
  await knex.raw(`
    ALTER TABLE users 
    DROP CONSTRAINT IF EXISTS users_role_check;
  `);
  
  await knex.raw(`
    ALTER TABLE users 
    ADD CONSTRAINT users_role_check 
    CHECK (role IN ('customer', 'supplier_admin', 'driver', 'admin', 'superuser'));
  `);
  
  console.log('✅ Removed superadmin role from users table');
};
