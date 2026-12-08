/**
 * Wraps an async route handler so a rejected promise reaches the central error
 * middleware. Removes the try/catch block every controller used to repeat (DRY).
 */
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
