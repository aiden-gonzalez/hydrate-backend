import { Database } from "./types";
import * as pg from 'pg'
import { Kysely, PostgresDialect } from 'kysely'

export function getPgPool () : pg.Pool {
  if (process.env.NODE_ENV == "cloud") {
    return new pg.Pool({
      database: process.env.CLOUD_PG_DB,
      host: process.env.CLOUD_PG_HOST,
      user: process.env.CLOUD_PG_USER,
      password: process.env.CLOUD_PG_PASS,
      port: 5432,
      max: 10
    });
  } else if (process.env.NODE_ENV == "local") {
    return new pg.Pool({
      database: process.env.LOCAL_PG_DB,
      host: process.env.LOCAL_PG_HOST,
      user: process.env.LOCAL_PG_USER,
      password: process.env.LOCAL_PG_PASS,
      port: 5432,
      max: 10
    });
  } else if (process.env.NODE_ENV == "test") {
    return new pg.Pool({
      database: process.env.TEST_PG_DB,
      host: process.env.TEST_PG_HOST,
      user: process.env.TEST_PG_USER,
      password: process.env.TEST_PG_PASS,
      port: 5432,
      max: 10
    });
  } else {
    throw new Error("Invalid NODE_ENV, cannot create postgres Pool!");
  }
}

// pg returns these as strings by default to avoid losing precision. Ours are all safe as numbers:
// bigint (INT8) columns hold epoch millisecond timestamps, and count() returns INT8 too.
// NUMERIC is what avg() returns, for average ratings.
pg.types.setTypeParser(pg.types.builtins.INT8, (value: string) => Number(value));
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (value: string) => parseFloat(value));

export function getDb() : Kysely<Database> {
  return new Kysely<Database>({
    dialect: new PostgresDialect({
      pool: getPgPool()
    }),
    log(event) {
      if (event.level === "error") {
        console.error("Query failed : ", {
          durationMs: event.queryDurationMillis,
          error: event.error,
          sql: event.query.sql,
          params: event.query.parameters
        });
      } 
      // else { // `'query'`
      //   console.log("Query executed : ", {
      //     durationMs: event.queryDurationMillis,
      //     sql: event.query.sql,
      //     params: event.query.parameters
      //   });
      // }
    }
  });
}

// Database interface is passed to Kysely's constructor, and from now on, Kysely
// knows your database structure.
// Dialect is passed to Kysely's constructor, and from now on, Kysely knows how
// to communicate with your database.
export const db = getDb();
