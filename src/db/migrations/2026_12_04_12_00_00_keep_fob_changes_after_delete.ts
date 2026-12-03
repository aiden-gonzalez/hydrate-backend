import {Kysely, sql} from 'kysely';

// Fob changes used to cascade-delete with their fob, so a fob's history (including the record of
// its deletion) was lost when it was deleted. Drop the foreign key so history outlives the fob.
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`ALTER TABLE fob_change DROP CONSTRAINT fob_change_fob_id_fkey`.execute(db);
  await sql`CREATE INDEX fob_change_fob_id_idx ON fob_change (fob_id)`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`DROP INDEX fob_change_fob_id_idx`.execute(db);
  // History of deleted fobs can't satisfy the foreign key, so it goes
  await sql`DELETE FROM fob_change WHERE fob_id NOT IN (SELECT id FROM fob)`.execute(db);
  await sql`
    ALTER TABLE fob_change ADD CONSTRAINT fob_change_fob_id_fkey
    FOREIGN KEY (fob_id) REFERENCES fob(id) ON DELETE CASCADE
  `.execute(db);
}
