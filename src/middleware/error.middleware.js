
export const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
};
const redactMongoCredentials = (value = "") =>
  value.replace(
    /(mongodb(?:\+srv)?:\/\/)([^/\s:@]+):([^@\s/]+)@/gi,
    "$1[REDACTED]@"
  );
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Operational errors created intentionally by the application.
  if (err.isOperational === true) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined && { details: err.details }),
      },
    });
  }

  // Invalid JSON request body.
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body contains invalid JSON",
      },
    });
  }

  // Request body exceeds configured limit.
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Request payload is too large",
      },
    });
  }

  // Unknown errors: log server-side, hide internal details from client.
  console.error("Unhandled application error:", {
  name: err.name,
  message: redactMongoCredentials(err.message),
  stack: redactMongoCredentials(err.stack),
});

  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "Internal server error",
    },
  });
};
