import { ForbiddenError, UnauthorizedError } from "../core/errors.js";

/**
 * Authentication: who is calling?
 * Depends only on something with a `verify(token)` method (TokenVerifier port).
 * The verified identity is attached as `req.user`; the original code wrote it
 * into `req.body`, where a client could also put a `userId` of its own.
 */
export const createAuthenticate = (tokenVerifier) => (req, _res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return next(new UnauthorizedError());
  }
  try {
    req.user = tokenVerifier.verify(header.slice("Bearer ".length).trim());
    return next();
  } catch (error) {
    return next(error);
  }
};

/** Authorisation: is this caller allowed? Use after `authenticate`. */
export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new UnauthorizedError());
  if (!roles.includes(req.user.role)) return next(new ForbiddenError());
  return next();
};
