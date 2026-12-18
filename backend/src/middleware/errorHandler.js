function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "The requested resource was not found",
    },
  });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const isInvalidJson = error instanceof SyntaxError && error.status === 400;
  const isMongooseValidation = error?.name === "ValidationError";
  const isDuplicate = error?.code === 11000;
  const status = isInvalidJson || isMongooseValidation
    ? 400
    : isDuplicate
      ? 409
      : Number(error.status) || 500;

  res.status(status).json({
    error: {
      code:
        error.code && typeof error.code === "string"
          ? error.code
          : isInvalidJson
            ? "INVALID_JSON"
            : isMongooseValidation
              ? "VALIDATION_ERROR"
              : isDuplicate
                ? "DUPLICATE_RESOURCE"
                : status === 500
                  ? "INTERNAL_ERROR"
                  : "REQUEST_ERROR",
      message:
        status === 500
          ? "An unexpected error occurred"
          : isInvalidJson
            ? "Request body must contain valid JSON"
            : isMongooseValidation
              ? "Request data failed validation"
              : isDuplicate
                ? "A resource with those values already exists"
                : error.message,
    },
  });
}

module.exports = { errorHandler, notFoundHandler };
