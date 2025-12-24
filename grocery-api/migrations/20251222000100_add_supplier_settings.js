exports.up = async function(knex) {
  await knex.schema.createTable('supplier_settings', table => {
    table.increments('id').primary();
    table.integer('supplier_id').unsigned().notNullable().references('id').inTable('suppliers').onDelete('CASCADE');
    table.string('setting_key', 100).notNullable();
    table.text('setting_value').notNullable();
    table.string('setting_type', 20).notNullable().defaultTo('string');
    table.timestamps(true, true);

    table.unique(['supplier_id', 'setting_key']);
    table.index('supplier_id');
    table.index('setting_key');
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('supplier_settings');
};
