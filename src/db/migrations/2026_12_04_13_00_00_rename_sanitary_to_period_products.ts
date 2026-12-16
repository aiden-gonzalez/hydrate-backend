import {Kysely, sql} from 'kysely';

// Bathroom info's sanitary_products is now period_products, the term the app uses. Renames the key
// in every bathroom's info and in the bathroom info stored in fob history (create and delete
// snapshots, and both sides of info updates), and replaces the check constraint that names it.

// SQL that renames key `from` to `to` in the jsonb value `value`
function renameKey(value: string, from: string, to: string) {
  return sql.raw(`((${value}) - '${from}') || jsonb_build_object('${to}', (${value})->'${from}')`);
}

async function renameBathroomInfoKey(db: Kysely<unknown>, from: string, to: string): Promise<void> {
  // A data migration isn't an edit, so it shouldn't bump updated_at
  await sql`ALTER TABLE fob DISABLE TRIGGER fob_set_updated_at`.execute(db);
  await sql`
    UPDATE fob SET info = ${renameKey('info', from, to)}
    WHERE id LIKE 'bath%' AND info ? ${sql.lit(from)}
  `.execute(db);
  await sql`ALTER TABLE fob ENABLE TRIGGER fob_set_updated_at`.execute(db);

  for (const field of ['info', 'from', 'to']) {
    await sql`
      UPDATE fob_change SET details = details || jsonb_build_object(${sql.lit(field)}, ${renameKey(`details->'${field}'`, from, to)})
      WHERE fob_id LIKE 'bath%' AND jsonb_typeof(details->${sql.lit(field)}) = 'object'
        AND details->${sql.lit(field)} ? ${sql.lit(from)}
    `.execute(db);
  }
}

// Same as 2026_12_03_12_00_00_add_fob_info_check, with the bathroom's period products key passed in
async function addFobInfoCheck(db: Kysely<unknown>, periodProductsKey: string): Promise<void> {
  await sql`
    ALTER TABLE fob ADD CONSTRAINT fob_info_matches_type CHECK (
      CASE
        WHEN jsonb_typeof(info) <> 'object' THEN false
        WHEN id LIKE 'fount%' THEN
          jsonb_typeof(info->'bottle_filler') = 'boolean'
          AND info - 'bottle_filler' = '{}'::jsonb
        WHEN id LIKE 'bath%' THEN
          info->>'gender' IN ('male', 'female', 'all-gender')
          AND jsonb_typeof(info->${sql.lit(periodProductsKey)}) = 'boolean'
          AND jsonb_typeof(info->'baby_changer') = 'boolean'
          AND info - ARRAY['gender', ${sql.lit(periodProductsKey)}, 'baby_changer'] = '{}'::jsonb
        ELSE false
      END
    ) NOT VALID
  `.execute(db);
}

export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`ALTER TABLE fob DROP CONSTRAINT fob_info_matches_type`.execute(db);
  await renameBathroomInfoKey(db, 'sanitary_products', 'period_products');
  await addFobInfoCheck(db, 'period_products');
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`ALTER TABLE fob DROP CONSTRAINT fob_info_matches_type`.execute(db);
  await renameBathroomInfoKey(db, 'period_products', 'sanitary_products');
  await addFobInfoCheck(db, 'sanitary_products');
}
