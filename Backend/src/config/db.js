import mongoose from "mongoose";

/**
 * Infrastructure concern only: opening and closing the MongoDB connection.
 * The URI is passed in (from config) so this module has no hidden dependency
 * on the environment.
 */
export async function connectDB(uri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}

/** 1 = connected. Used by the health endpoint. */
export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
