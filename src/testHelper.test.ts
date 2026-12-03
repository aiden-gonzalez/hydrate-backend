import 'dotenv/config';
import {ILocation, IUser} from "./utils/types";
import {IPicture} from "./pictures/types";
import {
  generateBathroomId, generateBathroomRatingId,
  generateFountainId,
  generateFountainRatingId,
  generatePictureId,
  generateUserId
} from "./utils/generate";
import {generateToken, hashPass} from "./utils/auth";
import * as constants from "./utils/constants";
import {findFobs} from "./db/queries";
import {migrateToLatest} from "./db/migrate";
import {NewUser} from "./db/types";
import {expect} from "chai";
import {
  IFountainInfo,
  IFountainRatingDetails,
  IBathroomInfo,
  IBathroomRatingDetails,
  IFob,
  IRating
} from "./fobs/types";
import {getDb} from "./db/database";
import { createAuth } from './db/queries';

describe("Connect to database and run tests", function () {
  it("Should connect to database", async () => {
    await migrateToLatest();
    console.log("Connected to local postgres");
    expect(await findFobs({}));
    // Comment out to see the rows after testing
    beforeEach((done) => {
      deleteAllRows().then(() => {
        done();
      });
    });

    afterEach((done) => {
      deleteAllRows().then(() => {
        done();
      });
    });
  });
});

// TESTING HELPER FUNCTIONS

// Using this pool here for deleting all rows
const db = getDb();

async function deleteAllRows() {
  await db.deleteFrom('user').execute();
  await db.deleteFrom('fob').execute();
  await db.deleteFrom('rating').execute();
  await db.deleteFrom('picture').execute();
  await db.deleteFrom('fob_change').execute();
}

export function getToken (user: IUser) : string {
  return generateToken(user, constants.JWT_ACCESS_EXPIRATION);
}

export function sleep(ms : number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getUser (username = "username", email = "email@gmail.com") : Promise<NewUser> {
  return {
    id: generateUserId(),
    username: username,
    email: email,
    profile: {
      full_name: "Aiden Gonzalez",
      picture_link: "https://www.google.com"
    }
  };
}

export function getLocation (latitude = 40.4237, longitude  = -86.9212) : ILocation {
  return {
    latitude: latitude,
    longitude: longitude
  } as ILocation;
}

export function removeAverageRating(fob : IFob) : IFob {
  delete fob.average_rating;
  return fob;
}

export function removeAverageRatingArray(fobs : IFob[]) : IFob[] {
  fobs.forEach(removeAverageRating);
  return fobs;
}

export function expectEntitiesEqual(entitiesA, entitiesB) {
  expect(entitiesA.length).to.equal(entitiesB.length);
  for (let i = 0; i < entitiesA.length; i++) {
    expect(entitiesA[i]).to.deep.equal(entitiesB.find((entity) => entity.id === entitiesA[i].id));
  }
}

export function getFountain (user_id = generateUserId(), name = "fountain name", bottle_filler = false, location : ILocation = getLocation()) : IFob {
  return {
    id: generateFountainId(),
    user_id: user_id,
    name: name,
    location: location,
    info: {
      bottle_filler: bottle_filler
    } as IFountainInfo
  } as IFob;
}

export function getBathroom (user_id = generateUserId(), name = "bathroom name", gender = "male", baby_changer = false, sanitary_products = false, location : ILocation = getLocation()) : IFob {
  return {
    id: generateBathroomId(),
    user_id: user_id,
    name: name,
    location: location,
    info: {
      gender: gender,
      baby_changer: baby_changer,
      sanitary_products: sanitary_products
    } as IBathroomInfo
  } as IFob;
}

export function getFountainRating (fobId = generateFountainId(), userId = generateUserId(), details = getFountainRatingDetails()) : IRating {
  return {
    id: generateFountainRatingId(),
    fob_id: fobId,
    user_id: userId,
    details: details
  } as IRating;
}

export function getFountainRatingDetails (pressure = 3, taste = 3, temperature = 3) : IFountainRatingDetails {
  return {
    pressure: pressure,
    taste: taste,
    temperature: temperature
  } as IFountainRatingDetails;
}

export function getBathroomRating (fobId = generateBathroomId(), userId = generateUserId(), details = getBathroomRatingDetails()) : IRating {
  return {
    id: generateBathroomRatingId(),
    fob_id: fobId,
    user_id: userId,
    details: details
  } as IRating;
}

export function getBathroomRatingDetails (cleanliness = 3, decor = 3, drying = 3, privacy = 3, washing = 3) : IBathroomRatingDetails {
  return {
    cleanliness: cleanliness,
    decor: decor,
    drying: drying,
    privacy: privacy,
    washing: washing
  } as IBathroomRatingDetails;
}

export function getPicture (fobId = generateFountainId(), userId = generateUserId(), url = "https://www.google.com") : IPicture {
  return {
    id: generatePictureId(),
    fob_id: fobId,
    user_id: userId,
    url: url
  }
}

export async function createAuthInDb(userId : string, password : string) {
  const hash = await hashPass(password);
  await createAuth({
    user_id: userId,
    hash_pass: hash.hash_pass,
    hash_salt: hash.hash_salt
  });
}

// Just enough of express's req and res for the controllers. Fields are any because each test
// fills in whatever the route under test expects.
export interface ReqMock {
  get: (key : string) => string | null,
  params: any,
  query: any,
  user: any,
  dbUser: any,
  body: any
}

export interface ResMock {
  json: (message : any) => ResMock,
  message: any,
  send: (message : any) => ResMock,
  sendStatus: (code : number) => ResMock,
  sentStatus: number | null,
  status: (code : number) => ResMock
}

export function getReqMock (token : string | null = null, body : any = null) : ReqMock {
  return {
    "get": function (key : string) {
      if (key == constants.HTTP_AUTHORIZATION_HEADER) {
        return token;
      }
      return null;
    },
    "params": null,
    "query": null,
    "user": null,
    "dbUser": null,
    "body": body
  };
}

export function getAuthedReqMockForUser (user : IUser, body : any = null) {
  return getReqMock(getToken(user), body);
}

export async function getAuthedReqMock (body : any = null) {
  return getAuthedReqMockForUser(await getUser(), body);
}

export function getResMock () : ResMock {
  return {
    "json": function (message : any) {
      this["message"] = message;
      return this;
    },
    "message": null,
    "send": function (message : any) {
      this["message"] = message;
      return this;
    },
    "sendStatus": function (code : number) {
      this["sentStatus"] = code;
      return this;
    },
    "sentStatus": null,
    "status": function (code : number) {
      this["sentStatus"] = code;
      return this;
    }
  };
}

export function getNextMock () {
  return () => {};
}

export async function simulateRouter(req, res, funcs : { (req : any, res : any, next? : any): unknown; } [] = [() => {}]) {
  let returnVal : unknown = undefined;
  for (let i = 0; i < funcs.length; i++) {
    // if this is the last func
    if (i == funcs.length - 1) {
      returnVal = await funcs[i](req, res);
    } else {
      returnVal = await funcs[i](req, res, () => {})
    }
    if (returnVal != undefined) {
      return;
    }
  }
}
