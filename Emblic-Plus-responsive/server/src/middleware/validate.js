import { badRequest } from "../utils/ApiError.js";

/** validate(schema) → replaces req[source] with the parsed (trimmed, coerced) value. */
export const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const errors = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "_";
      if (!errors[key]) errors[key] = issue.message;
    }
    return next(badRequest(Object.values(errors)[0] || "Validation failed", errors));
  }
  req[source] = result.data;
  next();
};
