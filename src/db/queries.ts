import { db } from './database';
import {
  Auth,
  Fob,
  FobChange,
  FobUpdate,
  NewAuth,
  NewFob,
  NewPasswordResetToken,
  NewPicture,
  NewRating,
  NewReport,
  NewUser,
  PasswordResetToken,
  Picture,
  Rating,
  RatingUpdate,
  RatingWithDetails,
  Report,
  User
} from './types';
import {
  FobType,
  IFobChangeDetails,
  IFobInfo,
  IFobQueryParams, IRating,
  IRatingDetails, IRatingWithDetails
} from "../fobs/types";
import {sql, Transaction} from "kysely";
import {isDeepStrictEqual} from "util";
import {Database} from "./types";
import {calculateLocationAtDistance} from "../utils/calculation";
import {ILocation, IUser} from "../utils/types";
import {IProfile, IUserContributionQueryParams, IUserContributions} from "../profiles/types";
import * as constants from "../utils/constants";
import { hashPass } from "../utils/auth";

// FOUNTAIN OR BATHROOM (FOB)
// Fob writes record a fob_change entry in the same transaction, so history can't miss a change
function recordFobChange(trx: Transaction<Database>, fobId: string, userId: string, details: IFobChangeDetails) {
  return trx.insertInto('fob_change').values({fob_id: fobId, user_id: userId, details}).execute();
}

export function createFob(fob: NewFob) : Promise<Fob> {
  return parseTimestampsPromise(db.transaction().execute(async (trx) => {
    const createdFob = await trx.insertInto('fob').values(fob as NewFob).returningAll().executeTakeFirstOrThrow();
    await recordFobChange(trx, createdFob.id, createdFob.user_id, {
      action: "create",
      name: createdFob.name,
      location: createdFob.location,
      info: createdFob.info
    });
    return createdFob;
  }));
}

export function getFob(id: string) : Promise<Fob | undefined> {
  return parseTimestampsPromise(db.selectFrom('fob_with_rating').where('id', '=', id).selectAll().executeTakeFirst());
}

export function findFobs(params : IFobQueryParams = {}) : Promise<Fob[]> {
  let query = db.selectFrom('fob_with_rating')

  if(params.type !== undefined) {
    query = query.where('id', 'like', (params.type == FobType.Fountain ? constants.FOUNTAIN_ID_PREFIX : constants.BATHROOM_ID_PREFIX) + '%');
  }

  if (params.latitude !== undefined && params.longitude !== undefined) {
    // 1 kilometer default square radius
    const radius = params.radius ?? 1000;
    const start : ILocation = {
      latitude: params.latitude,
      longitude: params.longitude
    };
    const top = calculateLocationAtDistance(start, radius, 0);
    const right = calculateLocationAtDistance(start, radius, 90);
    const bottom = calculateLocationAtDistance(start, radius, 180);
    const left = calculateLocationAtDistance(start, radius, 270);
    query = query.where(sql<boolean>`location->'latitude' between ${bottom.latitude} and ${top.latitude}`);
    query = query.where(sql<boolean>`location->'longitude' between ${left.longitude} and ${right.longitude}`);
  }

  if (params.user_id !== undefined) {
    query = query.where('user_id', '=', params.user_id);  // Kysely is immutable, must re-assign
  }

  if (params.from_date !== undefined) {
    query = query.where('created_at', '>=', params.from_date);
  }

  if (params.to_date !== undefined) {
    query = query.where('created_at', '<=', params.to_date);
  }

  // Info filters only exist on one fob type (bottle_filler on fountains, the rest on bathrooms),
  // so containment also excludes the other type
  const infoFilters = {
    bottle_filler: params.bottle_filler,
    gender: params.gender,
    baby_changer: params.baby_changer,
    sanitary_products: params.sanitary_products
  };
  const infoFilter = Object.fromEntries(Object.entries(infoFilters).filter(([, value]) => value !== undefined));
  if (Object.keys(infoFilter).length > 0) {
    query = query.where(sql<boolean>`info @> ${JSON.stringify(infoFilter)}::jsonb`);
  }

  return parseArrayTimestampsPromise(query.selectAll().limit(constants.FOB_QUERY_LIMIT).execute());
}

export function updateFob(id: string, updateWith: IFobInfo, userId: string) : Promise<Fob | undefined> {
  const update : FobUpdate = {
    info: updateWith
  };
  return parseTimestampsPromise(db.transaction().execute(async (trx) => {
    // Lock the row so the recorded "from" can't be changed by a concurrent update
    const current = await trx.selectFrom('fob').select('info').where('id', '=', id).forUpdate().executeTakeFirst();
    if (current === undefined) {
      return undefined;
    }
    const updatedFob = await trx.updateTable('fob').set(update).where('id', '=', id).returningAll().executeTakeFirstOrThrow();
    if (!isDeepStrictEqual(current.info, updatedFob.info)) {
      await recordFobChange(trx, id, userId, {action: "update_info", from: current.info, to: updatedFob.info});
    }
    return updatedFob;
  }));
}

export function renameFob(id: string, name: string, userId: string) : Promise<Fob | undefined> {
  return parseTimestampsPromise(db.transaction().execute(async (trx) => {
    // Lock the row so the recorded "from" can't be changed by a concurrent rename
    const current = await trx.selectFrom('fob').select('name').where('id', '=', id).forUpdate().executeTakeFirst();
    if (current === undefined) {
      return undefined;
    }
    const renamedFob = await trx.updateTable('fob').set({name}).where('id', '=', id).returningAll().executeTakeFirstOrThrow();
    if (current.name !== renamedFob.name) {
      await recordFobChange(trx, id, userId, {action: "rename", from: current.name, to: renamedFob.name});
    }
    return renamedFob;
  }));
}

// Oldest first
export async function getFobChanges(fobId: string) : Promise<FobChange[]> {
  const changes = await db.selectFrom('fob_change').where('fob_id', '=', fobId).selectAll().orderBy('id').execute();
  return changes.map((change) => ({...change, changed_at: parseInt(change.changed_at as unknown as string)}));
}

export function deleteFob(id: string) : Promise<Fob | undefined> {
  return db.deleteFrom('fob').where('id', '=', id).returningAll().executeTakeFirst();
}

// RATINGS
export function createRating(rating: NewRating) : Promise<Rating> {
  return parseTimestampsPromise(db.insertInto('rating').values(rating).returningAll().executeTakeFirstOrThrow());
}

export function getRating(id: string) : Promise<Rating | undefined> {
  return parseTimestampsPromise(db.selectFrom('rating').where('id', '=', id).selectAll().executeTakeFirst());
}

export function getRatingByFobAndUser(fobId: string, userId: string) : Promise<Rating | undefined> {
  return parseTimestampsPromise(db.selectFrom('rating').where('fob_id', '=', fobId).where('user_id', '=', userId).selectAll().executeTakeFirst());
}

export function getRatingsForFob(fobId: string) : Promise<Rating[]> {
  return parseArrayTimestampsPromise(db.selectFrom('rating').where('fob_id', '=', fobId).selectAll().execute());
}

export async function getRatingsWithDetailsForFob(fobId: string) : Promise<IRatingWithDetails[]> {
  const queryResult : RatingWithDetails[] = await db.selectFrom('rating_with_details')
    .where('fob_id', '=', fobId).selectAll().execute();

  const results : IRatingWithDetails[] = [];
  queryResult.forEach(ratingWithDetails => {
    results.push({
      rating: parseTimestamps({
        id: ratingWithDetails.rating_id,
        fob_id: ratingWithDetails.fob_id,
        user_id: ratingWithDetails.user_id,
        details:  ratingWithDetails.details,
        created_at: ratingWithDetails.rating_created_at,
        updated_at: ratingWithDetails.rating_updated_at
      }) as IRating,
      user: parseTimestamps({
        id:  ratingWithDetails.user_id,
        username: ratingWithDetails.username,
        profile: ratingWithDetails.profile,
        created_at: ratingWithDetails.user_created_at,
        updated_at: ratingWithDetails.user_updated_at
      }) as IUser
    });
  });

  return results;
}

export function getRatingsByUser(userId: string) : Promise<Rating[]> {
  return parseArrayTimestampsPromise(db.selectFrom('rating').where('user_id', '=', userId).selectAll().execute());
}

export function updateRating(id: string, updateWith: IRatingDetails) : Promise<Rating | undefined> {
  const update : RatingUpdate = {
    details: updateWith
  };
  return parseTimestampsPromise(db.updateTable('rating').set(update).where('id', '=', id).returningAll().executeTakeFirst());
}

// Strip private fields (email) from a user that is shown to other users
export function toPublicUser(user: IUser | undefined) : IUser | undefined {
  if (user === undefined || user === null) {
    return user;
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { email, ...publicUser } = user;
  return publicUser as IUser;
}

// AUTH
export function createAuth(auth : NewAuth) : Promise<Auth> {
  return parseTimestampsPromise(db.insertInto('auth').values(auth).returningAll().executeTakeFirstOrThrow());
}

export function getAuthForUser(userId : string) : Promise<Auth | undefined> {
  return parseTimestampsPromise(db.selectFrom('auth').where('user_id', '=', userId).selectAll().executeTakeFirst());
}

export function updateAuthForUser(userId: string, newPassword: string): Promise<Auth> {
  return hashPass(newPassword).then((hashed) => {
    return parseTimestampsPromise(db.updateTable('auth').set({
      hash_pass: hashed.hash_pass,
      hash_salt: hashed.hash_salt
    }).where('user_id', '=', userId).returningAll().executeTakeFirstOrThrow());
  });
}

// USER
export function normalizeEmail(email: string) : string {
  return email.trim().toLowerCase();
}

export function createUser(user: NewUser) : Promise<User> {
  return parseTimestampsPromise(db.insertInto('user').values({...user, email: normalizeEmail(user.email)}).returningAll().executeTakeFirstOrThrow());
}

export function getUserById(id: string) : Promise<User | undefined> {
  return parseTimestampsPromise(db.selectFrom('user').where('id', '=', id).selectAll().executeTakeFirst());
}

export function getUserByUsername(username: string) : Promise<User | undefined> {
  return parseTimestampsPromise(db.selectFrom('user').where('username', '=', username).selectAll().executeTakeFirst());
}

export function getUserByEmail(email: string) : Promise<User | undefined> {
  return parseTimestampsPromise(db.selectFrom('user').where('email', '=', normalizeEmail(email)).selectAll().executeTakeFirst());
}

// Permanently delete a user along with their ratings and pictures. Credentials, password reset
// tokens and reports they filed cascade with the user row. Fobs they created are kept.
export async function deleteUserAndContent(userId: string) : Promise<void> {
  await db.transaction().execute(async (trx) => {
    await trx.deleteFrom('rating').where('user_id', '=', userId).execute();
    await trx.deleteFrom('picture').where('user_id', '=', userId).execute();
    await trx.deleteFrom('user').where('id', '=', userId).execute();
  });
}

export function updateUserProfileByUsername(username: string, profile : IProfile) : Promise<User | undefined> {
  return db.updateTable('user').set({profile}).where('username', '=', username).returningAll().executeTakeFirst();
}

export function getUserContributions(userId: string, params: IUserContributionQueryParams) : Promise<IUserContributions> {
  return new Promise((resolve, reject) => {
    const promises = [
      findFobs({...{user_id: userId}, ...params} as IFobQueryParams),
      getRatingsByUser(userId),
      getPicturesByUser(userId)
    ];

    Promise.all(promises).then((results) => {
      // results[0] will have the results of the first query
      // results[1] will have the results of the second query
      // and so on...
      const response = {
        fobs: results[0],
        ratings: results[1],
        pictures: results[2]
      } as IUserContributions;
      resolve(response);
    }).catch((error) => {
      reject(error);
    });
  });
}

// PICTURE
export function createPicture(picture: NewPicture) : Promise<Picture> {
  return parseTimestampsPromise(db.insertInto('picture').values(picture).returningAll().executeTakeFirstOrThrow());
}

export function getPictureById(id: string) : Promise<Picture | undefined> {
  return parseTimestampsPromise(db.selectFrom('picture').where('id', '=', id).selectAll().executeTakeFirst());
}

export function getPicturesForFob(fobId: string) : Promise<Picture[]> {
  return parseArrayTimestampsPromise(db.selectFrom('picture').where('fob_id', '=', fobId).selectAll().execute());
}

export function getPicturesByUser(userId: string) : Promise<Picture[]> {
  return parseArrayTimestampsPromise(db.selectFrom('picture').where('user_id', '=', userId).selectAll().execute());
}

export function updatePictureStatus(id: string, pending: boolean) : Promise<Picture | undefined> {
  return parseTimestampsPromise(db.updateTable('picture').set({pending: pending}).where('id', '=', id).returningAll().executeTakeFirst());
}

export function setPictureHidden(id: string, hidden: boolean) : Promise<Picture | undefined> {
  return parseTimestampsPromise(db.updateTable('picture').set({hidden: hidden}).where('id', '=', id).returningAll().executeTakeFirst());
}

export function deletePicture(id: string) : Promise<Picture | undefined> {
  return db.deleteFrom('picture').where('id', '=', id).returningAll().executeTakeFirst();
}

// PASSWORD RESET
export function createPasswordResetToken(input: Omit<NewPasswordResetToken, 'used'>): Promise<PasswordResetToken> {
  const token: NewPasswordResetToken = {
    ...input,
    used: false
  };
  return parseTimestampsPromise(db.insertInto('password_reset_token').values(token).returningAll().executeTakeFirstOrThrow());
}

// Mark all of a user's outstanding reset codes as used (e.g. when a new one is issued)
export function invalidatePasswordResetTokensForUser(userId: string): Promise<PasswordResetToken[]> {
  return db.updateTable('password_reset_token').set({ used: true }).where('user_id', '=', userId).where('used', '=', false).returningAll().execute();
}

export function getPasswordResetToken(token: string) : Promise<PasswordResetToken | undefined> {
  return parseTimestampsPromise(db.selectFrom('password_reset_token').where('token', '=', token).selectAll().executeTakeFirst());
}

// REPORTS
// Reporting the same content twice is a no-op; returns undefined in that case
export function createReport(report: NewReport) : Promise<Report | undefined> {
  return db.insertInto('report').values(report)
    .onConflict((oc) => oc.constraint('report_reporter_content_unique').doNothing())
    .returningAll().executeTakeFirst();
}

export async function countReportersForContent(contentType: string, contentId: string) : Promise<number> {
  const result = await db.selectFrom('report')
    .where('content_type', '=', contentType)
    .where('content_id', '=', contentId)
    .where('resolved', '=', false)
    .select((eb) => eb.fn.count<string>('reporter_id').distinct().as('count'))
    .executeTakeFirstOrThrow(); // count always returns a row
  return parseInt(result.count);
}

export function getUnresolvedReports() : Promise<Report[]> {
  return db.selectFrom('report').where('resolved', '=', false).orderBy('created_at').selectAll().execute();
}

export function resolveReportsForContent(contentType: string, contentId: string) : Promise<Report[]> {
  return db.updateTable('report').set({resolved: true})
    .where('content_type', '=', contentType).where('content_id', '=', contentId)
    .returningAll().execute();
}

function parseTimestampsPromise<T>(item : Promise<T>) : Promise<T> {
  return item.then(parseTimestamps);
}

function parseArrayTimestampsPromise<T>(itemArray: Promise<T[]>) : Promise<T[]> {
  return itemArray.then((result) => result.map(parseTimestamps));
}

function parseTimestamps<T>(item: T) : T {
  if (item !== undefined && item !== null && typeof item === "object"
    && Object.prototype.hasOwnProperty.call(item, 'created_at')
    && Object.prototype.hasOwnProperty.call(item, 'updated_at')) {
    const row = item as unknown as {created_at: string | number, updated_at: string | number};
    row.created_at = parseInt(String(row.created_at));
    row.updated_at = parseInt(String(row.updated_at));
  }
  return item;
}
