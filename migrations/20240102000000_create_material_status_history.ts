import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('material_status_history', (table) => {
    table.increments('id').primary();
    table.integer('material_id').notNullable().references('id').inTable('materials').onDelete('CASCADE');
    table.string('old_status', 20).checkIn(['draft', 'pending_review', 'pending_compile', 'adopted', 'rejected', 'restricted']);
    table.string('new_status', 20).notNullable().checkIn(['draft', 'pending_review', 'pending_compile', 'adopted', 'rejected', 'restricted']);
    table.integer('operator_id').notNullable().references('id').inTable('users');
    table.text('comments');
    table.datetime('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.table('material_status_history', (table) => {
    table.index(['material_id'], 'idx_status_history_material');
    table.index(['operator_id'], 'idx_status_history_operator');
    table.index(['created_at'], 'idx_status_history_created');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('material_status_history');
}
