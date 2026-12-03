import * as db from "../db/queries";
import {
  HTTP_FORBIDDEN,
  HTTP_INTERNAL_ERROR,
  HTTP_NOT_FOUND,
  HTTP_OK
} from "../utils/constants";
import { deletePictureObjects, generateCloudfrontSignedUrl } from "../utils/aws";

export async function attachPictureToReq(req, res, next) {
  // Get path parameter
  const id = req.params.id;

  // Get picture
  try {
    const picture = await db.getPictureById(id);
    if (picture === undefined || picture === null) {
      return res.sendStatus(HTTP_NOT_FOUND);
    }
    req.picture = picture;
    next();
  } catch (error) {
    res.status(HTTP_INTERNAL_ERROR).send(error);
  }
}

export async function getPictureUrl(req, res) {
  try {
    // Get picture from request
    const picture = req.picture;

    // If the picture is pending, or hidden by moderation (except to its owner), return 404
    if (picture.pending || (picture.hidden && picture.user_id !== req.user.id)) {
      return res.sendStatus(HTTP_NOT_FOUND);
    }
    
    // Create signed Cloudfront URL for picture
    const pictureSignedUrl = generateCloudfrontSignedUrl(picture);

    res.status(HTTP_OK).json(pictureSignedUrl);
  } catch (error) {
    console.error("Error generating cloudfront signed URL:", error);
    res.status(HTTP_INTERNAL_ERROR).send(error);
  }
}

export async function updatePictureStatus(req, res) {
  // Get pending status from request body
  const { pending } = req.body;

  // Update picture status
  try {
    const picture = req.picture;

    // If user doesn't own this picture, forbidden
    if (picture.user_id != req.user.id) {
      return res.sendStatus(HTTP_FORBIDDEN);
    }

    // Update status
    const updatedPicture = await db.updatePictureStatus(picture.id, pending);
    if (updatedPicture !== undefined && updatedPicture !== null && updatedPicture.pending === pending) {
      return res.sendStatus(HTTP_OK);
    } else {
      throw new Error("Failed to update picture status");
    }
  } catch (error) {
    res.status(HTTP_INTERNAL_ERROR).send(error);
  }
}

export async function deletePicture(req, res) {
  try {
    const picture = req.picture;

    // If user doesn't own this picture, forbidden
    if (picture.user_id != req.user.id) {
      return res.sendStatus(HTTP_FORBIDDEN);
    }

    // Remove the file from S3 and CloudFront, then delete picture from postgres db
    await deletePictureObjects([picture]);
    await db.deletePicture(picture.id);

    res.sendStatus(HTTP_OK);
  } catch (error) {
    console.error("Error deleting picture:", error);
    res.status(HTTP_INTERNAL_ERROR).send(error);
  }
}
