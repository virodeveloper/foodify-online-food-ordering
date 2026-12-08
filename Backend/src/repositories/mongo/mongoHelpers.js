import mongoose from "mongoose";

export const isValidId = (id) => mongoose.isValidObjectId(id);

/** Converts a lean Mongoose document to a plain object with a string `_id`. */
export const toPlain = (doc) => {
  if (!doc) return null;
  const { __v, _id, ...rest } = doc;
  return { _id: String(_id), ...rest };
};

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
