import {authenticateRequest} from "../utils/auth";
import {
  expectEntitiesEqual,
  getAuthedReqMockForUser, getBathroom,
  getFountain,
  getFountainRatingDetails,
  getPicture,
  getReqMock,
  getResMock,
  getUser,
  removeAverageRating,
  removeAverageRatingArray,
  simulateRouter,
  sleep
} from "../testHelper.test";
import {expect} from "chai";
import * as constants from "../utils/constants";
import {
  ratingPermissionCheck,
  attachFobToReq,
  getFobs,
  createFob,
  returnFob,
  updateFob,
  renameFob,
  fobPermissionCheck,
  deleteFob,
  getFobChanges,
  getFobPicturesUrls,
  getFobPictureUploadUrl,
  getFobRatings,
  addFobRating,
  getFobRating,
  updateFobRating,
  getFobWithDetails
} from "./fobsController";
import {
  IFob,
  IFobCreationDetails,
  IRating,
  IFountainRatingDetails,
  IFountainInfo, IBathroomRatingDetails, IBathroomInfo
} from "./types";
import * as db from "../db/queries";
import {
  generateFountainId,
  generateFountainRatingId,
  generateBathroomId,
  generateBathroomRatingId
} from "../utils/generate";
import {ILocation, IUser} from "../utils/types";
import {calculateDistance} from "../utils/calculation";
import {Fob, NewFob} from "../db/types";

describe("FOBS: CRUD of all kinds", () => {
  const getFobsFuncs = [authenticateRequest, getFobs];
  const createFobFuncs = [authenticateRequest, createFob];
  const getFobFuncs = [authenticateRequest, attachFobToReq, returnFob];
  const updateFobFuncs = [authenticateRequest, attachFobToReq, updateFob];
  const renameFobFuncs = [authenticateRequest, attachFobToReq, fobPermissionCheck, renameFob];
  const deleteFobFuncs = [authenticateRequest, attachFobToReq, fobPermissionCheck, deleteFob];
  const getFobChangesFuncs = [authenticateRequest, attachFobToReq, getFobChanges];
  const getFobPicturesUrlsFuncs = [authenticateRequest, attachFobToReq, getFobPicturesUrls];
  const getFobPictureUploadUrlFuncs = [authenticateRequest, attachFobToReq, getFobPictureUploadUrl];
  const getFobRatingsFuncs = [authenticateRequest, attachFobToReq, getFobRatings];
  const addFobRatingFuncs = [authenticateRequest, attachFobToReq, addFobRating];
  const getFobRatingFuncs = [authenticateRequest, attachFobToReq, getFobRating];
  const updateFobRatingFuncs = [authenticateRequest, attachFobToReq, ratingPermissionCheck, updateFobRating];
  const getFobWithDetailsFuncs = [authenticateRequest, getFobWithDetails];

  // TODO add more unhappy paths? Malformed data, bad responses?

  async function createFobs(user? : IUser) {
    // Create user if necessary
    if (user == null) {
      user = await db.createUser(await getUser());
    }

    // Create fountains
    const fountainOne : NewFob = {
      id: generateFountainId(),
      user_id: user.id,
      name: "Fob One",
      location: {
        latitude: 40.42476607308126,
        longitude: -86.9114030295504
      },
      info: {
        bottle_filler: true,
      }
    };
    const fountainTwo : NewFob = {
      id: generateFountainId(),
      user_id: user.id,
      name: "Fob Two",
      location: {
        latitude: 40.42486535509428,
        longitude: -86.91207343967577
      },
      info: {
        bottle_filler: false,
      }
    };
    const fountainThree : NewFob = {
      id: generateFountainId(),
      user_id: user.id,
      name: "Fob Three",
      location: {
        latitude: 40.425193836261464,
        longitude: -86.9112570893454
      },
      info: {
        bottle_filler: true,
      }
    };

    // Create bathrooms
    const bathroomOne : NewFob = {
      id: generateBathroomId(),
      user_id: user.id,
      name: "Bathroom One",
      location: {
        latitude: 40.424766046533,
        longitude: -86.911403067846
      },
      info: {
        gender: "female",
        baby_changer: true,
        sanitary_products: false
      }
    };
    const bathroomTwo : NewFob = {
      id: generateBathroomId(),
      user_id: user.id,
      name: "Bathroom Two",
      location: {
        latitude: 40.4248653569847,
        longitude: -86.91207343234
      },
      info: {
        gender: "male",
        baby_changer: true,
        sanitary_products: false
      }
    };
    const bathroomThree : NewFob = {
      id: generateBathroomId(),
      user_id: user.id,
      name: "Bathroom Three",
      location: {
        latitude: 40.42519386737,
        longitude: -86.91125797826
      },
      info: {
        gender: "female",
        baby_changer: false,
        sanitary_products: true
      }
    };

    const createdFobOne = await db.createFob(fountainOne);
    const createdFobTwo = await db.createFob(fountainTwo);
    const createdFobThree = await db.createFob(fountainThree);
    const createdFobFour = await db.createFob(bathroomOne);
    const createdFobFive = await db.createFob(bathroomTwo);
    const createdFobSix = await db.createFob(bathroomThree);

    return [createdFobOne, createdFobTwo, createdFobThree, createdFobFour, createdFobFive, createdFobSix];
  }

  async function createRatings (user? : IUser, fob? : Fob) {
    // First create user if necessary
    if (user == null) {
      user = await db.createUser(await getUser());
    }
    
    // Then create fob if necessary
    if (fob == null) {
      fob = await db.createFob(getFountain(user.id));
    }

    // Create fob ratings
    const fountainRatingOne : IRating = {
      id: generateFountainRatingId(),
      fob_id: fob.id,
      user_id: user.id,
      details: {
        pressure: 1,
        taste: 1,
        temperature: 1
      } as IFountainRatingDetails
    }
    const fountainRatingTwo : IRating = {
      id: generateFountainRatingId(),
      fob_id: fob.id,
      user_id: user.id,
      details: {
        pressure: 2,
        taste: 2,
        temperature: 2
      } as IFountainRatingDetails
    }
    const fountainRatingThree : IRating = {
      id: generateFountainRatingId(),
      fob_id: fob.id,
      user_id: user.id,
      details: {
        pressure: 3,
        taste: 3,
        temperature: 3
      } as IFountainRatingDetails
    }

    const createdFobRatingOne = await db.createRating(fountainRatingOne);
    const createdFobRatingTwo = await db.createRating(fountainRatingTwo);
    const createdFobRatingThree = await db.createRating(fountainRatingThree);

    return [createdFobRatingOne, createdFobRatingTwo, createdFobRatingThree];
  }

  async function createBathroomRatings (user? : IUser, bathroom? : Fob) {
    // First create user if necessary
    if (user == null) {
      user = await db.createUser(await getUser());
    }

    // Then create bathroom if necessary
    if (bathroom == null) {
      bathroom = await db.createFob(getBathroom(user.id));
    }

    // Then create bathroom ratings
    const bathroomRatingOne : IRating = {
      id: generateBathroomRatingId(),
      fob_id: bathroom.id,
      user_id: user.id,
      details: {
        cleanliness: 1,
        decor: 1,
        drying: 1,
        privacy: 1,
        washing: 1
      } as IBathroomRatingDetails
    }
    const bathroomRatingTwo : IRating = {
      id: generateBathroomRatingId(),
      fob_id: bathroom.id,
      user_id: user.id,
      details: {
        cleanliness: 2,
        decor: 2,
        drying: 2,
        privacy: 2,
        washing: 2
      } as IBathroomRatingDetails
    }
    const bathroomRatingThree : IRating = {
      id: generateBathroomRatingId(),
      fob_id: bathroom.id,
      user_id: user.id,
      details: {
        cleanliness: 3,
        decor: 3,
        drying: 3,
        privacy: 3,
        washing: 3
      } as IBathroomRatingDetails
    }

    const createdBathroomRatingOne = await db.createRating(bathroomRatingOne);
    const createdBathroomRatingTwo = await db.createRating(bathroomRatingTwo);
    const createdBathroomRatingThree = await db.createRating(bathroomRatingThree);

    return [createdBathroomRatingOne, createdBathroomRatingTwo, createdBathroomRatingThree];
  }

  async function createPictures(entityId : string, userId : string) {
    // Create pictures
    const pictureOne = getPicture(entityId, userId, "https://www.google.com");
    const pictureTwo = getPicture(entityId, userId, "https://www.facebook.com");
    const pictureThree = getPicture(entityId, userId, "https://www.mail.google.com");

    const createdPictureOne = await db.createPicture(pictureOne);
    const createdPictureTwo = await db.createPicture(pictureTwo);
    const createdPictureThree = await db.createPicture(pictureThree);

    return [createdPictureOne, createdPictureTwo, createdPictureThree];
  }

  it("can't create a fob without authentication", async () => {
    const req = getReqMock(null, getFountain().info);
    const res = getResMock();

    // Try to create fountain
    await simulateRouter(req, res, createFobFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it("creates a fountain with authentication", async () => {
    const fountainToCreate = getFountain();
    const user = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user, {
      type: "fountain",
      name: fountainToCreate.name,
      location: fountainToCreate.location,
      info: fountainToCreate.info
    } as IFobCreationDetails);
    const res = getResMock();

    // Try to create fountain
    await simulateRouter(req, res, createFobFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_CREATED);
    expect(fountainToCreate.info).to.deep.equal(res.message.info);
  });

  it("can't create a bathroom with fountain info", async () => {
    const fountain = getFountain();
    const user = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user, {
      type: "bathroom",
      name: fountain.name,
      location: fountain.location,
      info: fountain.info
    } as IFobCreationDetails);
    const res = getResMock();

    // Try to create bathroom
    await simulateRouter(req, res, createFobFuncs);

    // Should have failed with bad request
    expect(res.sentStatus).to.equal(constants.HTTP_BAD_REQUEST);
  });

  it("can't create a fountain with mixed fountain and bathroom info", async () => {
    const fountain = getFountain();
    const user = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user, {
      type: "fountain",
      name: fountain.name,
      location: fountain.location,
      info: {
        bottle_filler: true,
        baby_changer: true
      }
    } as IFobCreationDetails);
    const res = getResMock();

    // Try to create fountain
    await simulateRouter(req, res, createFobFuncs);

    // Should have failed with bad request
    expect(res.sentStatus).to.equal(constants.HTTP_BAD_REQUEST);
  });

  it("can't get fountains without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Try to get fountains
    await simulateRouter(req, res, getFobsFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it("gets all fountains with authentication", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fountains
    const createdFobs = await createFobs(user);

    // Try to get all fountains
    await simulateRouter(req, res, getFobsFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    removeAverageRatingArray(res.message as IFob[]);
    expectEntitiesEqual(res.message, createdFobs);
  });

  it("gets all fountains with bottle fillers", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fountains
    const createdFobs = await createFobs(user);

    // Set up query
    req.query = {
      bottle_filler: true
    };

    // Try to get all fountains with bottle fillers
    await simulateRouter(req, res, getFobsFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    removeAverageRatingArray(res.message as IFob[]);
    expectEntitiesEqual(res.message, createdFobs.filter((fountain) => ((fountain as IFob).info as IFountainInfo).bottle_filler));
  });

  it("gets all bathrooms matching bathroom info filters", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs(user);

    // Set up query
    req.query = {
      gender: "female",
      baby_changer: true
    };

    // Try to get all female bathrooms with baby changers
    await simulateRouter(req, res, getFobsFuncs);

    // Should have succeeded, and only returned matching bathrooms
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    removeAverageRatingArray(res.message as IFob[]);
    expectEntitiesEqual(res.message, createdFobs.filter((fob) => {
      const info = (fob as IFob).info as IBathroomInfo;
      return info.gender === "female" && info.baby_changer === true;
    }));
    expect(res.message).to.have.length.greaterThan(0);
  });

  it("gets no fobs when mixing fountain and bathroom info filters", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs
    await createFobs(user);

    // Set up query
    req.query = {
      bottle_filler: true,
      baby_changer: true
    };

    // Try to get fobs with both a bottle filler and a baby changer
    await simulateRouter(req, res, getFobsFuncs);

    // No fob can have both
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expect(res.message).to.deep.equal([]);
  });

  it ("gets all bathrooms within a certain radius of a point", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create bathrooms
    const createdBathrooms = await createFobs(user);

    // Set up query
    req.query = {
      latitude: 40.42492454100864,
      longitude: -86.91155253041734,
      radius: 40 // in meters
    }

    // Try to get all bathrooms within 50 meters of (5, 5)
    await simulateRouter(req, res, getFobsFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    removeAverageRatingArray(res.message as IFob[]);
    expectEntitiesEqual(res.message, createdBathrooms.filter((bathroom) => calculateDistance(bathroom.location, {latitude: 40.42492454100864, longitude: -86.91155253041734} as ILocation) < 40));
  });

  it ("can't get a particular bathroom without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create bathrooms
    const createdBathrooms = await createFobs();

    // Specify an ID in request
    req.params = {
      id: createdBathrooms[0].id
    };

    // Try to get bathroom
    await simulateRouter(req, res, getFobFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it ("gets a particular bathroom", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create bathrooms
    const createdBathrooms = await createFobs(user);

    // Specify an ID in request
    req.params = {
      id: createdBathrooms[0].id
    };

    // Try to get bathroom
    await simulateRouter(req, res, getFobFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    removeAverageRating(res.message);
    expect(createdBathrooms[0]).to.deep.equal(res.message);
  });

  it ("can't update a bathroom without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create bathrooms
    const createdBathrooms = await createFobs();

    // Specify bathroom updates in request
    createdBathrooms[0].info = createdBathrooms[1].info;
    req.params = {
      id: createdBathrooms[0].id
    };
    req.body = createdBathrooms[0].info;

    // Try to update bathroom
    await simulateRouter(req, res, updateFobFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it ("updates a fountain", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fountains
    const createdFobs = await createFobs(user);

    // Specify fountain updates in request
    createdFobs[0].info = createdFobs[1].info;
    req.params = {
      id: createdFobs[0].id
    };
    req.body = createdFobs[0].info;

    // Wait so the update lands on a later millisecond than creation
    await sleep(5);

    // Try to update fountain
    await simulateRouter(req, res, updateFobFuncs);

    // Should have succeeded and bumped updated_at
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expect(res.message.updated_at).to.be.greaterThan(createdFobs[0].updated_at);
    // Copy new updated at
    createdFobs[0].updated_at = res.message.updated_at;
    expect(createdFobs[0]).to.deep.equal(res.message);
  });

  it ("can't update a fountain with bathroom info", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs(user);

    // Specify bathroom info for a fountain
    req.params = {
      id: createdFobs[0].id
    };
    req.body = createdFobs[3].info;

    // Try to update fountain
    await simulateRouter(req, res, updateFobFuncs);

    // Should have failed with bad request, and left the fountain alone
    expect(res.sentStatus).to.equal(constants.HTTP_BAD_REQUEST);
    expect((await db.getFob(createdFobs[0].id))?.info).to.deep.equal(createdFobs[0].info);
  });

  it ("database rejects fobs whose info doesn't match their type", async () => {
    const user : IUser = await db.createUser(await getUser());
    const badFobs : NewFob[] = [
      // Fountain with bathroom info
      {...getFountain(user.id), id: generateFountainId(), info: getBathroom().info} as NewFob,
      // Bathroom with fountain info
      {...getBathroom(user.id), id: generateBathroomId(), info: getFountain().info} as NewFob,
      // Fountain with an extra key
      {...getFountain(user.id), id: generateFountainId(), info: {bottle_filler: true, baby_changer: true}} as NewFob,
      // Bathroom with an invalid gender
      {...getBathroom(user.id), id: generateBathroomId(), info: {...getBathroom().info, gender: "other"}} as NewFob
    ];

    for (const badFob of badFobs) {
      let error : Error | null = null;
      try {
        await db.createFob(badFob);
      } catch (e) {
        error = e;
      }
      expect(error?.message).to.include("fob_info_matches_type");
    }
  });

  it ("can't rename a fob without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs();

    // Specify new name in request
    req.params = {
      id: createdFobs[0].id
    };
    req.body = {
      name: "New name"
    };

    // Try to rename fob
    await simulateRouter(req, res, renameFobFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it ("can't rename a fob created by another user", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs as a different user
    const otherUser : IUser = await db.createUser(await getUser("other", "other@example.com"));
    const createdFobs = await createFobs(otherUser);

    // Specify new name in request
    req.params = {
      id: createdFobs[0].id
    };
    req.body = {
      name: "New name"
    };

    // Try to rename fob
    await simulateRouter(req, res, renameFobFuncs);

    // Should have failed with forbidden, and kept the old name
    expect(res.sentStatus).to.equal(constants.HTTP_FORBIDDEN);
    expect((await db.getFob(createdFobs[0].id))?.name).to.equal(createdFobs[0].name);
  });

  it ("can't rename a fob that doesn't exist", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Specify a fob that doesn't exist
    req.params = {
      id: generateFountainId()
    };
    req.body = {
      name: "New name"
    };

    // Try to rename fob
    await simulateRouter(req, res, renameFobFuncs);

    // Should have failed with not found
    expect(res.sentStatus).to.equal(constants.HTTP_NOT_FOUND);
  });

  it ("can't rename a fob to a blank name", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs(user);

    // Specify blank name in request
    req.params = {
      id: createdFobs[0].id
    };
    req.body = {
      name: "   "
    };

    // Try to rename fob
    await simulateRouter(req, res, renameFobFuncs);

    // Should have failed with bad request
    expect(res.sentStatus).to.equal(constants.HTTP_BAD_REQUEST);
  });

  it ("renames a fob created by the requesting user", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs(user);

    // Specify new name in request (surrounding whitespace should be trimmed)
    req.params = {
      id: createdFobs[0].id
    };
    req.body = {
      name: "  New name  "
    };

    // Wait so the rename lands on a later millisecond than creation
    await sleep(5);

    // Try to rename fob
    await simulateRouter(req, res, renameFobFuncs);

    // Should have succeeded and bumped updated_at, and only changed the name
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expect(res.message.updated_at).to.be.greaterThan(createdFobs[0].updated_at);
    createdFobs[0].name = "New name";
    createdFobs[0].updated_at = res.message.updated_at;
    expect(res.message).to.deep.equal(createdFobs[0]);
  });

  it ("records a change when a fob is created", async () => {
    const user : IUser = await db.createUser(await getUser());

    // Create fobs
    const createdFobs = await createFobs(user);

    // Should have recorded the creation
    const changes = await db.getFobChanges(createdFobs[0].id);
    expect(changes).to.have.length(1);
    expect(changes[0].user_id).to.equal(user.id);
    expect(changes[0].details).to.deep.equal({
      action: "create",
      name: createdFobs[0].name,
      location: createdFobs[0].location,
      info: createdFobs[0].info
    });
    expect(changes[0].changed_at).to.be.a("number");
  });

  it ("records a change when another user updates a fob's info", async () => {
    const creator : IUser = await db.createUser(await getUser());
    const editor : IUser = await db.createUser(await getUser("editor", "editor@example.com"));
    const req = getAuthedReqMockForUser(editor);
    const res = getResMock();

    // Create fobs as the creator
    const createdFobs = await createFobs(creator);

    // Specify fountain updates in request
    req.params = {
      id: createdFobs[0].id
    };
    req.body = createdFobs[1].info;

    // Update fountain as the editor
    await simulateRouter(req, res, updateFobFuncs);
    expect(res.sentStatus).to.equal(constants.HTTP_OK);

    // Should have recorded the update against the editor
    const changes = await db.getFobChanges(createdFobs[0].id);
    expect(changes).to.have.length(2);
    expect(changes[1].user_id).to.equal(editor.id);
    expect(changes[1].details).to.deep.equal({
      action: "update_info",
      from: createdFobs[0].info,
      to: createdFobs[1].info
    });
  });

  it ("records a change when a fob is renamed", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs(user);

    // Specify new name in request
    req.params = {
      id: createdFobs[0].id
    };
    req.body = {
      name: "New name"
    };

    // Rename fob
    await simulateRouter(req, res, renameFobFuncs);
    expect(res.sentStatus).to.equal(constants.HTTP_OK);

    // Should have recorded the rename
    const changes = await db.getFobChanges(createdFobs[0].id);
    expect(changes).to.have.length(2);
    expect(changes[1].user_id).to.equal(user.id);
    expect(changes[1].details).to.deep.equal({
      action: "rename",
      from: createdFobs[0].name,
      to: "New name"
    });
  });

  it ("doesn't record a change for edits that change nothing or are rejected", async () => {
    const user : IUser = await db.createUser(await getUser());
    const otherUser : IUser = await db.createUser(await getUser("other", "other@example.com"));

    // Create fobs
    const createdFobs = await createFobs(user);
    const id = createdFobs[0].id;

    // Rename to the same name, and update to the same info (keys in a different order don't count either)
    const sameName = {req: getAuthedReqMockForUser(user), res: getResMock()};
    sameName.req.params = {id};
    sameName.req.body = {name: createdFobs[0].name};
    await simulateRouter(sameName.req, sameName.res, renameFobFuncs);
    expect(sameName.res.sentStatus).to.equal(constants.HTTP_OK);

    const sameInfo = {req: getAuthedReqMockForUser(user), res: getResMock()};
    sameInfo.req.params = {id: createdFobs[3].id};
    sameInfo.req.body = {sanitary_products: false, baby_changer: true, gender: "female"};
    await simulateRouter(sameInfo.req, sameInfo.res, updateFobFuncs);
    expect(sameInfo.res.sentStatus).to.equal(constants.HTTP_OK);

    // Rename by someone who isn't the creator, and update with info of the wrong type
    const forbidden = {req: getAuthedReqMockForUser(otherUser), res: getResMock()};
    forbidden.req.params = {id};
    forbidden.req.body = {name: "New name"};
    await simulateRouter(forbidden.req, forbidden.res, renameFobFuncs);
    expect(forbidden.res.sentStatus).to.equal(constants.HTTP_FORBIDDEN);

    const wrongType = {req: getAuthedReqMockForUser(user), res: getResMock()};
    wrongType.req.params = {id};
    wrongType.req.body = createdFobs[3].info;
    await simulateRouter(wrongType.req, wrongType.res, updateFobFuncs);
    expect(wrongType.res.sentStatus).to.equal(constants.HTTP_BAD_REQUEST);

    // Only the creations should be recorded
    expect((await db.getFobChanges(id)).map((change) => change.details.action)).to.deep.equal(["create"]);
    expect((await db.getFobChanges(createdFobs[3].id)).map((change) => change.details.action)).to.deep.equal(["create"]);
  });

  it ("records a change when a fob is deleted, and keeps its history", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs, and rename one so it has some history
    const createdFobs = await createFobs(user);
    await db.renameFob(createdFobs[0].id, "New name", user.id);

    // Delete fob
    req.params = {
      id: createdFobs[0].id
    };
    await simulateRouter(req, res, deleteFobFuncs);
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expect(await db.getFob(createdFobs[0].id)).to.be.undefined;

    // History should have survived the delete, ending with a snapshot of the deleted fob
    const changes = await db.getFobChanges(createdFobs[0].id);
    expect(changes.map((change) => change.details.action)).to.deep.equal(["create", "rename", "delete"]);
    expect(changes[2].user_id).to.equal(user.id);
    expect(changes[2].details).to.deep.equal({
      action: "delete",
      name: "New name",
      location: createdFobs[0].location,
      info: createdFobs[0].info
    });
  });

  it ("has no username for changes by moderators or deleted users", async () => {
    const user : IUser = await db.createUser(await getUser());
    const editor : IUser = await db.createUser(await getUser("editor", "editor@example.com"));

    // Create fobs, have another user edit one and then delete their account, and a moderator delete it
    const createdFobs = await createFobs(user);
    await db.updateFob(createdFobs[0].id, createdFobs[1].info, editor.id);
    await db.deleteUserAndContent(editor.id);
    await db.deleteFob(createdFobs[0].id, constants.MODERATOR_USER_ID);

    // Only the creator still has a username
    const changes = await db.getFobChanges(createdFobs[0].id);
    expect(changes.map((change) => [change.details.action, change.username])).to.deep.equal([
      ["create", user.username],
      ["update_info", null],
      ["delete", null]
    ]);
  });

  it ("can't get fob changes without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs();

    // Try to get changes
    req.params = {
      id: createdFobs[0].id
    };
    await simulateRouter(req, res, getFobChangesFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it ("can't get changes for a fob that doesn't exist", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Try to get changes
    req.params = {
      id: generateFountainId()
    };
    await simulateRouter(req, res, getFobChangesFuncs);

    // Should have failed with not found
    expect(res.sentStatus).to.equal(constants.HTTP_NOT_FOUND);
  });

  it ("gets fob changes, oldest first", async () => {
    const creator : IUser = await db.createUser(await getUser());
    const viewer : IUser = await db.createUser(await getUser("viewer", "viewer@example.com"));
    const req = getAuthedReqMockForUser(viewer);
    const res = getResMock();

    // Create fobs and change one
    const createdFobs = await createFobs(creator);
    await db.updateFob(createdFobs[0].id, createdFobs[1].info, creator.id);
    await db.renameFob(createdFobs[0].id, "New name", creator.id);

    // Get changes as another user
    req.params = {
      id: createdFobs[0].id
    };
    await simulateRouter(req, res, getFobChangesFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expect(res.message).to.deep.equal(await db.getFobChanges(createdFobs[0].id));
    expect(res.message.map((change) => change.details.action)).to.deep.equal(["create", "update_info", "rename"]);
  });

  it ("can't get fob pictures without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs();

    // Try to get pictures
    req.params = {
      id: createdFobs[0].id
    };
    await simulateRouter(req, res, getFobPicturesUrlsFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it ("gets an empty list for a fob without pictures", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs(user);

    // Get pictures
    req.params = {
      id: createdFobs[0].id
    };
    await simulateRouter(req, res, getFobPicturesUrlsFuncs);

    // Should have succeeded with no pictures
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expect(res.message).to.deep.equal([]);
  });

  it ("gets signed urls for a fob's visible pictures only", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs and pictures (one visible, one still uploading, one hidden by moderation)
    const createdFobs = await createFobs(user);
    const [visiblePicture, , hiddenPicture] = await createPictures(createdFobs[0].id, user.id);
    await db.updatePictureStatus(visiblePicture.id, false);
    await db.updatePictureStatus(hiddenPicture.id, false);
    await db.setPictureHidden(hiddenPicture.id, true);

    // Get pictures
    req.params = {
      id: createdFobs[0].id
    };
    await simulateRouter(req, res, getFobPicturesUrlsFuncs);

    // Should have only returned a signed CloudFront url for the visible picture
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expect(res.message).to.have.length(1);
    expect(res.message[0].picture_id).to.equal(visiblePicture.id);
    expect(res.message[0].signed_url.startsWith(`${process.env.AWS_CLOUDFRONT_URL}/${visiblePicture.url}?`)).to.equal(true);
    expect(res.message[0].signed_url).to.include("Signature=");
    expect(res.message[0].expires).to.be.greaterThan(Date.now());
  });

  it ("can't get a picture upload url without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs();

    // Try to get an upload url
    req.params = {
      id: createdFobs[0].id
    };
    await simulateRouter(req, res, getFobPictureUploadUrlFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it ("can't get a picture upload url for a fob that doesn't exist", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Try to get an upload url
    req.params = {
      id: generateFountainId()
    };
    await simulateRouter(req, res, getFobPictureUploadUrlFuncs);

    // Should have failed with not found
    expect(res.sentStatus).to.equal(constants.HTTP_NOT_FOUND);
  });

  it ("gets a picture upload url and records a pending picture", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs(user);

    // Get an upload url
    req.params = {
      id: createdFobs[0].id
    };
    await simulateRouter(req, res, getFobPictureUploadUrlFuncs);

    // Should have succeeded with a signed S3 upload url
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expect(res.message.signed_url).to.include(`${process.env.AWS_S3_BUCKET_NAME}`);
    expect(res.message.signed_url).to.include("X-Amz-Signature=");
    expect(res.message.expires).to.be.greaterThan(Date.now());

    // And recorded a pending picture for the upload, stored under the fob
    const picture = await db.getPictureById(res.message.picture_id);
    expect(picture?.pending).to.equal(true);
    expect(picture?.user_id).to.equal(user.id);
    expect(picture?.fob_id).to.equal(createdFobs[0].id);
    expect(res.message.signed_url).to.include(picture?.url);
  });

  it("can't create fountain rating without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create fountains
    const createdFobs = await createFobs();

    // Set up request
    req.params = {
      id: createdFobs[0].id
    };
    req.body = getFountainRatingDetails();

    // Try to add rating
    await simulateRouter(req, res, addFobRatingFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it("can't create a fountain rating with invalid scores", async () => {
    const user = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fountains
    const createdFobs = await createFobs(user);

    // Set up request
    req.params = {
      id: createdFobs[0].id
    };
    req.body = getFountainRatingDetails(10, -5, 0);

    // Try to add rating
    await simulateRouter(req, res, addFobRatingFuncs);

    // Should have failed with bad request
    expect(res.sentStatus).to.equal(constants.HTTP_BAD_REQUEST);
    expect(res.message).to.satisfy((message) => message.startsWith("Invalid rating detail value(s)!"));
  });

  it("successfully creates a fountain rating", async () => {
    const user = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fountains
    const createdFobs = await createFobs(user);

    // Set up request
    req.params = {
      id: createdFobs[0].id
    };
    req.body = getFountainRatingDetails();

    // Try to add rating
    await simulateRouter(req, res, addFobRatingFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_CREATED);
    expectEntitiesEqual(res.message.details, req.body);
  });

  it("successfully gets all ratings for a particular bathroom", async () => {
    const user = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create bathrooms
    const createdBathrooms = await createFobs(user);

    // Create a few ratings for a particular bathroom
    const createdBathroomRatings = await createBathroomRatings(user, createdBathrooms[0]);

    // Set up request
    req.params = {
      id: createdBathrooms[0].id
    };

    // Try to get ratings
    await simulateRouter(req, res, getFobRatingsFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expectEntitiesEqual(res.message, createdBathroomRatings);
  });

  it("can't get a particular bathroom rating without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create bathrooms
    const createdBathrooms = await createFobs();

    // Add ratings
    const createdBathroomRatings = await createBathroomRatings(await getUser(), createdBathrooms[0]);

    // Set up request
    req.params = {
      ratingId: createdBathroomRatings[0].id
    };

    // Try to get bathroom rating
    await simulateRouter(req, res, getFobRatingFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it("successfully gets a particular bathroom rating", async () => {
    const user = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create bathrooms
    const createdBathrooms = await createFobs(user);

    // Add ratings
    const createdBathroomRatings = await createBathroomRatings(user, createdBathrooms[3]);

    // Set up request
    req.params = {
      id: createdBathrooms[3].id,
      ratingId: createdBathroomRatings[0].id
    };

    // Try to get bathroom rating
    await simulateRouter(req, res, getFobRatingFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expectEntitiesEqual(res.message, createdBathroomRatings[0]);
  });

  it ("can't update a fountain rating without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create fountains
    const createdFobs = await createFobs();

    // Create ratings
    const createdFobRatings = await createRatings(await getUser(), createdFobs[0]);

    // Specify fountain rating updates in request
    createdFobRatings[0].details = createdFobRatings[1].details;
    req.params = {
      ratingId: createdFobRatings[0].id
    };
    req.body = createdFobRatings[0].details;

    // Try to update fountain rating
    await simulateRouter(req, res, updateFobRatingFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it ("updates a fountain rating", async () => {
    const user : IUser = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fountains
    const createdFobs = await createFobs(user);

    // Create ratings
    const createdFobRatings = await createRatings(user, createdFobs[0]);

    // Specify fountain rating updates in request
    createdFobRatings[0].details = createdFobRatings[1].details;
    req.params = {
      id: createdFobs[0].id,
      ratingId: createdFobRatings[0].id
    };
    req.body = createdFobRatings[0].details;

    // Try to update fountain rating
    await simulateRouter(req, res, updateFobRatingFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    // Copy new updated at
    createdFobRatings[0].updated_at = res.message.updated_at;
    expect(createdFobRatings[0]).to.deep.equal(res.message);
  });

  it("can't get fob with details without authentication", async () => {
    const req = getReqMock();
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs();

    // Specify an ID in request
    req.params = {
      id: createdFobs[0].id
    };

    // Try to get fob details
    await simulateRouter(req, res, getFobWithDetailsFuncs);

    // Should have failed with unauthorized
    expect(res.sentStatus).to.equal(constants.HTTP_UNAUTHORIZED);
  });

  it("gets fob details with pictures and ratings", async () => {
    const user = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Create fobs
    const createdFobs = await createFobs(user);

    // Add pictures (one visible, one still uploading, one hidden by moderation) and ratings
    const [visiblePicture, pendingPicture, hiddenPicture] = await createPictures(createdFobs[0].id, user.id);
    await db.updatePictureStatus(visiblePicture.id, false);
    await db.updatePictureStatus(hiddenPicture.id, false);
    await db.setPictureHidden(hiddenPicture.id, true);
    const createdRatings = await createRatings(user, createdFobs[0]);

    // Specify an ID in request
    req.params = {
      id: createdFobs[0].id
    };

    // Try to get fob details
    await simulateRouter(req, res, getFobWithDetailsFuncs);

    // Should have succeeded
    expect(res.sentStatus).to.equal(constants.HTTP_OK);
    expect(res.message.fob).to.deep.equal(await db.getFob(createdFobs[0].id));

    // Creator is included, without their email
    expect(res.message.user).to.deep.equal(db.toPublicUser(user));
    expect(res.message.user).to.not.have.property("email");

    // Only the visible picture, with its url swapped for a signed CloudFront url
    expect(res.message.pictures).to.have.length(1);
    const picture = res.message.pictures[0];
    const storedPicture = await db.getPictureById(visiblePicture.id);
    expect({...picture, url: storedPicture?.url}).to.deep.equal(storedPicture);
    expect(picture.url.startsWith(`${process.env.AWS_CLOUDFRONT_URL}/${storedPicture?.url}?`)).to.equal(true);
    expect(picture.url).to.include("Signature=");
    expect(res.message.pictures.map((picture) => picture.id)).to.not.include.members([pendingPicture.id, hiddenPicture.id]);

    // Every rating, each with its rater's public info
    expect(res.message.ratingsWithDetails).to.have.length(createdRatings.length);
    for (const ratingWithDetails of res.message.ratingsWithDetails) {
      expect(ratingWithDetails.rating).to.deep.equal(createdRatings.find((rating) => rating.id === ratingWithDetails.rating.id));
      expect(ratingWithDetails.user).to.deep.equal(db.toPublicUser(user));
    }
  });

  it("returns 404 for non-existent fob with details", async () => {
    const user = await db.createUser(await getUser());
    const req = getAuthedReqMockForUser(user);
    const res = getResMock();

    // Specify a non-existent ID in request
    req.params = {
      id: "non-existent-id"
    };

    // Try to get fob details
    await simulateRouter(req, res, getFobWithDetailsFuncs);

    // Should have failed with not found
    expect(res.sentStatus).to.equal(constants.HTTP_NOT_FOUND);
  });
});
