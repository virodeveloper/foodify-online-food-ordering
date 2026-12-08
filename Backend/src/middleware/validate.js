import { ValidationError } from "../core/errors.js";

/**
 * Validates one part of the request against a zod schema and replaces it with
 * the parsed value (unknown fields stripped, strings trimmed, numbers coerced).
 * Controllers and services therefore only ever see well-formed input.
 */
export const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    const summary = details[0]
      ? `${details[0].field ? `${details[0].field}: ` : ""}${details[0].message}`
      : "Invalid request";
    return next(new ValidationError(summary, details));
  }
  if (source === "query") {
    // req.query is a getter in newer Express versions; keep the parsed copy separately.
    req.validatedQuery = result.data;
  } else {
    req[source] = result.data;
  }
  return next();
};
