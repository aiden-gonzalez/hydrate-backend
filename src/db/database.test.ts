import {expect} from "chai";
import * as db from "./queries";
import {getFountain, getFountainRatingDetails, getPicture, getUser} from "../testHelper.test";
import {generateFountainRatingId} from "../utils/generate";
import {NewFob} from "./types";

// bigint columns (timestamps) and count() come back from postgres as INT8, which pg returns as a
// string unless a type parser is registered (see database.ts)
function expectNumbers(row, fields : string[]) {
  expect(row, "row").to.not.equal(undefined);
  for (const field of fields) {
    expect(row[field], field).to.be.a("number");
  }
}

const timestamps = ["created_at", "updated_at"];

describe("DATABASE: numeric columns are returned as numbers", () => {
  it("users", async () => {
    const user = await db.createUser(await getUser());
    expectNumbers(user, timestamps);
    expectNumbers(await db.getUserById(user.id), timestamps);
    expectNumbers(await db.getUserByUsername(user.username), timestamps);
    expectNumbers(await db.getUserByEmail(user.email), timestamps);
    expectNumbers(await db.updateUserProfileByUsername(user.username, user.profile), timestamps);
  });

  it("fobs and fob changes", async () => {
    const user = await db.createUser(await getUser());
    const fob = await db.createFob(getFountain(user.id) as NewFob);
    expectNumbers(fob, timestamps);
    expectNumbers(await db.updateFob(fob.id, {bottle_filler: true}, user.id), timestamps);
    expectNumbers(await db.renameFob(fob.id, "New name", user.id), timestamps);
    (await db.findFobs({user_id: user.id})).forEach((found) => expectNumbers(found, timestamps));
    (await db.getFobChanges(fob.id)).forEach((change) => expectNumbers(change, ["changed_at"]));

    // average_rating comes from avg(), which is NUMERIC
    await db.createRating({id: generateFountainRatingId(), fob_id: fob.id, user_id: user.id, details: getFountainRatingDetails(4, 4, 4)});
    expectNumbers(await db.getFob(fob.id), [...timestamps, "average_rating"]);
  });

  it("ratings", async () => {
    const user = await db.createUser(await getUser());
    const fob = await db.createFob(getFountain(user.id) as NewFob);
    const rating = await db.createRating({id: generateFountainRatingId(), fob_id: fob.id, user_id: user.id, details: getFountainRatingDetails()});
    expectNumbers(rating, timestamps);
    expectNumbers(await db.getRating(rating.id), timestamps);
    expectNumbers(await db.getRatingByFobAndUser(fob.id, user.id), timestamps);
    expectNumbers(await db.updateRating(rating.id, getFountainRatingDetails(5, 5, 5)), timestamps);
    (await db.getRatingsForFob(fob.id)).forEach((found) => expectNumbers(found, timestamps));
    (await db.getRatingsByUser(user.id)).forEach((found) => expectNumbers(found, timestamps));
    for (const ratingWithDetails of await db.getRatingsWithDetailsForFob(fob.id)) {
      expectNumbers(ratingWithDetails.rating, timestamps);
      expectNumbers(ratingWithDetails.user, timestamps);
    }
  });

  it("pictures", async () => {
    const user = await db.createUser(await getUser());
    const fob = await db.createFob(getFountain(user.id) as NewFob);
    const picture = await db.createPicture(getPicture(fob.id, user.id));
    expectNumbers(picture, timestamps);
    expectNumbers(await db.getPictureById(picture.id), timestamps);
    expectNumbers(await db.updatePictureStatus(picture.id, false), timestamps);
    expectNumbers(await db.setPictureHidden(picture.id, true), timestamps);
    (await db.getPicturesForFob(fob.id)).forEach((found) => expectNumbers(found, timestamps));
    (await db.getPicturesByUser(user.id)).forEach((found) => expectNumbers(found, timestamps));
  });

  it("password reset tokens", async () => {
    const user = await db.createUser(await getUser());
    const token = await db.createPasswordResetToken({user_id: user.id, token: "hashed token", expires_at: Date.now() + 1000});
    expectNumbers(token, ["created_at", "expires_at"]);
    expectNumbers(await db.getPasswordResetToken("hashed token"), ["created_at", "expires_at"]);
  });

  it("reports and report counts", async () => {
    const user = await db.createUser(await getUser());
    const fob = await db.createFob(getFountain(user.id) as NewFob);
    expectNumbers(await db.createReport({reporter_id: user.id, content_type: "fob", content_id: fob.id, reason: "spam"}), ["created_at"]);
    (await db.getUnresolvedReports()).forEach((report) => expectNumbers(report, ["created_at"]));
    expect(await db.countReportersForContent("fob", fob.id)).to.equal(1);
  });

  it("user contributions", async () => {
    const user = await db.createUser(await getUser());
    const fob = await db.createFob(getFountain(user.id) as NewFob);
    await db.createRating({id: generateFountainRatingId(), fob_id: fob.id, user_id: user.id, details: getFountainRatingDetails()});
    await db.createPicture(getPicture(fob.id, user.id));
    const contributions = await db.getUserContributions(user.id, {});
    expect(contributions.fobs).to.have.length(1);
    expect(contributions.ratings).to.have.length(1);
    expect(contributions.pictures).to.have.length(1);
    [...contributions.fobs, ...contributions.ratings, ...contributions.pictures].forEach((row) => expectNumbers(row, timestamps));
  });
});
