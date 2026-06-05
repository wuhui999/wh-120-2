import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('users', (table) => {
    table.increments('id').primary();
    table.string('username', 50).unique().notNullable();
    table.string('password_hash', 255).notNullable();
    table.string('name', 100).notNullable();
    table.string('role', 20).notNullable().checkIn(['contributor', 'compiler', 'expert', 'admin']);
    table.string('email', 100);
    table.string('phone', 20);
    table.datetime('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('materials', (table) => {
    table.increments('id').primary();
    table.string('title', 255).notNullable();
    table.string('type', 20).notNullable().checkIn(['photo', 'oral', 'genealogy', 'placename', 'other']);
    table.string('era', 50);
    table.string('location', 255);
    table.string('town', 100);
    table.string('source', 255);
    table.text('description');
    table.string('status', 20).notNullable().defaultTo('draft').checkIn(['draft', 'pending_review', 'pending_compile', 'adopted', 'rejected', 'restricted']);
    table.integer('contributor_id').notNullable().references('id').inTable('users');
    table.string('auth_scope', 20).notNullable().defaultTo('limited').checkIn(['full', 'internal', 'limited']);
    table.date('auth_expire_date');
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.datetime('updated_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('attachments', (table) => {
    table.increments('id').primary();
    table.integer('material_id').notNullable().references('id').inTable('materials').onDelete('CASCADE');
    table.string('filename', 255).notNullable();
    table.string('original_name', 255).notNullable();
    table.string('mimetype', 100).notNullable();
    table.integer('size').notNullable();
    table.string('path', 500).notNullable();
    table.datetime('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('chapters', (table) => {
    table.increments('id').primary();
    table.string('title', 255).notNullable();
    table.text('content');
    table.integer('parent_id').references('id').inTable('chapters').onDelete('CASCADE');
    table.integer('order_num').notNullable().defaultTo(0);
    table.string('status', 20).notNullable().defaultTo('draft').checkIn(['draft', 'pending_review', 'published']);
    table.integer('compiler_id').notNullable().references('id').inTable('users');
    table.integer('current_version_id').references('id').inTable('version_snapshots');
    table.datetime('created_at').defaultTo(knex.fn.now());
    table.datetime('updated_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('citations', (table) => {
    table.increments('id').primary();
    table.integer('chapter_id').notNullable().references('id').inTable('chapters').onDelete('CASCADE');
    table.integer('material_id').notNullable().references('id').inTable('materials');
    table.text('excerpt').notNullable();
    table.string('location_in_chapter', 255);
    table.integer('created_by').notNullable().references('id').inTable('users');
    table.datetime('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('review_records', (table) => {
    table.increments('id').primary();
    table.integer('chapter_id').notNullable().references('id').inTable('chapters').onDelete('CASCADE');
    table.integer('reviewer_id').notNullable().references('id').inTable('users');
    table.string('status', 20).notNullable().checkIn(['pending', 'approved', 'rejected', 'need_more']);
    table.text('comments').notNullable();
    table.text('annotations');
    table.datetime('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('version_snapshots', (table) => {
    table.increments('id').primary();
    table.integer('chapter_id').notNullable().references('id').inTable('chapters').onDelete('CASCADE');
    table.string('version_number', 20).notNullable();
    table.string('title', 255).notNullable();
    table.text('content').notNullable();
    table.integer('created_by').notNullable().references('id').inTable('users');
    table.integer('review_record_id').references('id').inTable('review_records');
    table.text('change_log');
    table.datetime('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.createTable('authorizations', (table) => {
    table.increments('id').primary();
    table.integer('material_id').notNullable().references('id').inTable('materials').onDelete('CASCADE');
    table.string('scope', 20).notNullable().checkIn(['full', 'internal', 'limited']);
    table.integer('granted_by').notNullable().references('id').inTable('users');
    table.integer('granted_to').references('id').inTable('users');
    table.date('expire_date');
    table.text('restrictions');
    table.datetime('created_at').defaultTo(knex.fn.now());
  });

  await knex.schema.alterTable('chapters', (table) => {
    table.foreign('current_version_id').references('id').inTable('version_snapshots');
  });

  await knex.schema.table('materials', (table) => {
    table.index(['status'], 'idx_materials_status');
    table.index(['type'], 'idx_materials_type');
    table.index(['town'], 'idx_materials_town');
    table.index(['contributor_id'], 'idx_materials_contributor');
  });

  await knex.schema.table('chapters', (table) => {
    table.index(['status'], 'idx_chapters_status');
    table.index(['parent_id'], 'idx_chapters_parent');
    table.index(['compiler_id'], 'idx_chapters_compiler');
  });

  await knex.schema.table('citations', (table) => {
    table.index(['chapter_id'], 'idx_citations_chapter');
    table.index(['material_id'], 'idx_citations_material');
  });

  await knex.schema.table('review_records', (table) => {
    table.index(['chapter_id'], 'idx_reviews_chapter');
    table.index(['reviewer_id'], 'idx_reviews_reviewer');
  });

  await knex.schema.table('version_snapshots', (table) => {
    table.index(['chapter_id'], 'idx_versions_chapter');
  });

  await knex.schema.table('authorizations', (table) => {
    table.index(['material_id'], 'idx_authorizations_material');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('authorizations');
  await knex.schema.dropTableIfExists('version_snapshots');
  await knex.schema.dropTableIfExists('review_records');
  await knex.schema.dropTableIfExists('citations');
  await knex.schema.dropTableIfExists('chapters');
  await knex.schema.dropTableIfExists('attachments');
  await knex.schema.dropTableIfExists('materials');
  await knex.schema.dropTableIfExists('users');
}
