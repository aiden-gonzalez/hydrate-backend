import {Kysely, sql} from 'kysely';

// Fountains may only have fountain info and bathrooms only bathroom info, with no extra keys.
// The type comes from the id prefix ('fount' / 'bath', see FOUNTAIN_ID_PREFIX / BATHROOM_ID_PREFIX).
// CASE is used rather than AND because postgres doesn't guarantee AND short-circuits, and
// subtracting keys from a non-object jsonb value throws.
//
// NOT VALID so that any bad rows already in production don't block the deploy; it is still
// enforced on every insert and update. Once existing rows are checked/fixed, run:
//   ALTER TABLE fob VALIDATE CONSTRAINT fob_info_matches_type;
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    ALTER TABLE fob ADD CONSTRAINT fob_info_matches_type CHECK (
      CASE
        WHEN jsonb_typeof(info) <> 'object' THEN false
        WHEN id LIKE 'fount%' THEN
          jsonb_typeof(info->'bottle_filler') = 'boolean'
          AND info - 'bottle_filler' = '{}'::jsonb
        WHEN id LIKE 'bath%' THEN
          info->>'gender' IN ('male', 'female', 'all-gender')
          AND jsonb_typeof(info->'sanitary_products') = 'boolean'
          AND jsonb_typeof(info->'baby_changer') = 'boolean'
          AND info - ARRAY['gender', 'sanitary_products', 'baby_changer'] = '{}'::jsonb
        ELSE false
      END
    ) NOT VALID
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`ALTER TABLE fob DROP CONSTRAINT fob_info_matches_type`.execute(db);
}
