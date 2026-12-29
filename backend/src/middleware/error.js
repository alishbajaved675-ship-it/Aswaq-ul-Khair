import { ZodError } from "zod";

export function notFound(req, res) {
  res
    .status(404)
    .json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(error, req, res, next) {
  // eslint-disable-line no-unused-vars
  if (error instanceof ZodError) {
    return res
      .status(422)
      .json({ message: "Validation failed.", errors: error.issues });
  }
  if (error.code === "ER_DUP_ENTRY") {
    return res
      .status(409)
      .json({ message: "A record with these details already exists." });
  }
  if (error.code === "ER_NO_REFERENCED_ROW_2") {
    return res
      .status(422)
      .json({ message: "A related record does not exist." });
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({
    message:
      status >= 500 ? "An unexpected server error occurred." : error.message,
    ...(error.details ? { errors: error.details } : {}),
  });
}
