import {paths, components} from "../../schema";
import * as constants from "../utils/constants";
import {ILocation} from "../utils/types";

export enum FobType {
  Fountain = "fountain",
  Bathroom = "bathroom"
}

// Fountains
export type IFountainInfo = components["schemas"]["FountainInfo"];
export type IFountainRatingDetails = components["schemas"]["FountainRatingDetails"];

// Bathrooms
export type IBathroomInfo = components["schemas"]["BathroomInfo"];
export type IBathroomRatingDetails = components["schemas"]["BathroomRatingDetails"];

// Fobs
export type IFob = components["schemas"]["Fob"];
export type IFobInfo = IFountainInfo | IBathroomInfo;
export type IRating = components["schemas"]["Rating"];
export type IRatingDetails = IFountainRatingDetails | IBathroomRatingDetails;
export type IRatingWithDetails = components["schemas"]["RatingWithDetails"];
export type IFobCreationDetails = components["schemas"]["FobCreationDetails"];
export type IFobWithDetails = components["schemas"]["FobWithDetails"];
export type IFobName = components["schemas"]["FobName"];
// Recorded in the fob_change table for each change to a fob
export type IFobChangeDetails =
  { action: "create", name: string, location: ILocation, info: IFobInfo } |
  { action: "update_info", from: IFobInfo, to: IFobInfo } |
  { action: "rename", from: string, to: string } |
  { action: "delete", name: string, location: ILocation, info: IFobInfo };
export type IFobQueryParams = NonNullable<paths["/api/fobs"]["get"]["parameters"]["query"]>;

export function isFountain(fob: IFob) {
  return fob.id.startsWith(constants.FOUNTAIN_ID_PREFIX);
}

export function isBathroom(fob: IFob) {
  return fob.id.startsWith(constants.BATHROOM_ID_PREFIX);
}

export function getFobType(fob: IFob) : FobType {
  return isFountain(fob) ? FobType.Fountain : FobType.Bathroom;
}

function hasExactKeys(info: object, keys: string[]) {
  const infoKeys = Object.keys(info);
  return infoKeys.length === keys.length && keys.every((key) => infoKeys.includes(key));
}

export function isFountainInfo(info: IFobInfo) : info is IFountainInfo {
  return info != null && hasExactKeys(info, ["bottle_filler"]) &&
    typeof (info as IFountainInfo).bottle_filler === "boolean";
}

export function isBathroomInfo(info: IFobInfo) : info is IBathroomInfo {
  const bathroomInfo = info as IBathroomInfo;
  return info != null && hasExactKeys(info, ["gender", "sanitary_products", "baby_changer"]) &&
    ["male", "female", "all-gender"].includes(bathroomInfo.gender) &&
    typeof bathroomInfo.sanitary_products === "boolean" &&
    typeof bathroomInfo.baby_changer === "boolean";
}

export function infoMatchesFobType(info: IFobInfo, type: FobType) {
  return type === FobType.Fountain ? isFountainInfo(info) : isBathroomInfo(info);
}

export function isFountainRating(fobRating: IRating) {
  return fobRating.id.startsWith(constants.FOUNTAIN_RATING_ID_PREFIX);
}

export function isBathroomRating(fobRating : IRating) {
  return fobRating.id.startsWith(constants.BATHROOM_RATING_ID_PREFIX);
}
