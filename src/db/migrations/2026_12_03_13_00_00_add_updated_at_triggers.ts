import {Kysely, sql} from 'kysely';

// Tables with an updated_at column. Nothing was setting it on update, so it always equalled created_at.
const tables = ['user', 'fob', 'rating', 'picture'];

export async function up(db: Kysely<unknown>): Promise<void> {
  // Only bump when something actually changed, so no-op updates (e.g. setting pending to its current value) don't count
  await sql`
    CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
    BEGIN
      IF NEW IS DISTINCT FROM OLD THEN
        NEW.updated_at = (EXTRACT(EPOCH FROM NOW())::double precision*1000)::bigint;
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `.execute(db);

  for (const table of tables) {
    await sql`
      CREATE TRIGGER ${sql.raw(`${table}_set_updated_at`)}
      BEFORE UPDATE ON ${sql.table(table)}
      FOR EACH ROW EXECUTE FUNCTION set_updated_at()
    `.execute(db);
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of tables) {
    await sql`DROP TRIGGER ${sql.raw(`${table}_set_updated_at`)} ON ${sql.table(table)}`.execute(db);
  }
  await sql`DROP FUNCTION set_updated_at()`.execute(db);
}
