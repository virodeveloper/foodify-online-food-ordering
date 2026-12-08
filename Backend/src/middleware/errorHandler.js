import { AppError, NotFoundError } from "../core/errors.js";

export const notFoundHandler = (req, _res, next) =>
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));

/**
 * The only place that turns an error into an HTTP response. Known errors keep
 * their status code; anything unexpected becomes a generic 500 so internal
 * details (stack traces, database messages) are never sent to the client.
 */
export const createErrorHandler = ({ logger = console } = {}) =>
  // Express identifies error middleware by its four arguments.
  // eslint-disable-next-line no-unused-vars
  (error, _req, res, _next) => {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        success: false,
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      });
    }

    if (error?.type === "entity.parse.failed") {
      return res
        .status(400)
        .json({ success: false, code: "VALIDATION_ERROR", message: "Malformed JSON body" });
    }

    if (error?.code === 11000) {
      return res
        .status(409)
        .json({ success: false, code: "CONFLICT", message: "This record already exists" });
    }

    logger.error(error);
    return res
      .status(500)
      .json({ success: false, code: "INTERNAL_ERROR", message: "Something went wrong" });
  };
