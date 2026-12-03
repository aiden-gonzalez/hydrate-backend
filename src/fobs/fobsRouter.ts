import express from "express";
import * as fobsController from "./fobsController";
import {authenticateRequest} from "../utils/auth";

const fobsRouter = express.Router();

// fobs
fobsRouter.get('/',
  authenticateRequest, // authenticate request
  fobsController.getFobs // get fobs
); // Get fobs
fobsRouter.post('/',
  authenticateRequest, // authenticate request
  fobsController.createFob // create new fob
); // Create fob

// fobs/:id
fobsRouter.get('/:id',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.returnFob // return fetched fob
); // Get fob
fobsRouter.put('/:id',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.updateFob // update fob
); // Update fob
fobsRouter.delete('/:id',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.fobPermissionCheck, // only the creator may delete a fob
  fobsController.deleteFob // delete fob
); // Delete fob

// fobs/:id/name
fobsRouter.put('/:id/name',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.fobPermissionCheck, // only the creator may rename a fob
  fobsController.renameFob // rename fob
); // Rename fob

// fobs/:id/changes
fobsRouter.get('/:id/changes',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.getFobChanges // get fob change history
); // Get fob change history

// fobs/:id/details
fobsRouter.get('/:id/details',
  authenticateRequest, // authenticate request
  fobsController.getFobWithDetails // get fob with details
); // Get fob with details

// fobs/:id/pictures
fobsRouter.get('/:id/pictures',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.getFobPicturesUrls // get fob pictures URL
); // Get picture(s) URL for fob
fobsRouter.get('/:id/pictures/upload',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.getFobPictureUploadUrl // get a fob picture upload url
); // Get fob picture upload url

// fobs/:id/ratings
fobsRouter.get('/:id/ratings',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.getFobRatings // get fob ratings
); // Get fob ratings
fobsRouter.post('/:id/ratings',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.addFobRating // create new fob rating
); // Create new fob rating

// fobs/:id/ratings/:ratingId
fobsRouter.get('/:id/ratings/:ratingId',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.getFobRating // get fob rating
); // Get fob rating
fobsRouter.put('/:id/ratings/:ratingId',
  authenticateRequest, // authenticate request
  fobsController.attachFobToReq, // attach fob to request
  fobsController.ratingPermissionCheck, // make sure user is allowed to update this rating
  fobsController.updateFobRating // update fob rating by id
); // Update fob rating

export default fobsRouter;
