/**
 * Fix notifications table schema to match the notification helper implementation
 * Adds missing columns for proper notification tracking
 */

exports.up = async function(knex) {
  console.log('🔧 Updating notifications table schema...');
  
  await knex.schema.alterTable('notifications', table => {
    // Add recipient type
    table.enum('recipient_type', ['user', 'supplier', 'driver', 'admin']).defaultTo('user');
    
    // Add delivery channel flags
    table.boolean('send_push').defaultTo(true);
    table.boolean('send_email').defaultTo(false);
    table.boolean('send_sms').defaultTo(false);
    table.boolean('show_in_app').defaultTo(true);
    
    // Add delivery status tracking
    table.boolean('is_sent').defaultTo(false);
    table.boolean('is_delivered').defaultTo(false);
    table.timestamp('sent_at');
    table.timestamp('delivered_at');
    
    // Add priority and metadata
    table.enum('priority', ['low', 'normal', 'high', 'urgent']).defaultTo('normal');
    table.json('metadata'); // Additional structured data
    
    // Add indexes for common queries
    table.index(['user_id', 'is_sent']);
    table.index(['user_id', 'is_delivered']);
    table.index('priority');
  });
  
  // Create device_tokens table for push notification delivery
  await knex.schema.createTable('device_tokens', table => {
    table.increments('id').primary();
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
    table.enum('provider', ['fcm', 'apns', 'web']).defaultTo('fcm');
    table.string('token', 500).notNullable();
    table.enum('platform', ['web', 'ios', 'android']).defaultTo('web');
    table.timestamp('last_seen_at');
    table.timestamps(true, true);
    
    table.index('user_id');
    table.index(['provider', 'token']);
    table.unique(['provider', 'token']); // Prevent duplicate tokens
  });
  
  console.log('✅ Notifications table updated and device_tokens table created');
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('device_tokens');
  
  await knex.schema.alterTable('notifications', table => {
    table.dropColumn('recipient_type');
    table.dropColumn('send_push');
    table.dropColumn('send_email');
    table.dropColumn('send_sms');
    table.dropColumn('show_in_app');
    table.dropColumn('is_sent');
    table.dropColumn('is_delivered');
    table.dropColumn('sent_at');
    table.dropColumn('delivered_at');
    table.dropColumn('priority');
    table.dropColumn('metadata');
  });
};
