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
  const status = isInvalidJson ? 400 : Number(error.status) || 500;

  res.status(status).json({
    error: {
      code: isInvalidJson ? "INVALID_JSON" : status === 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR",
      message:
        status === 500
          ? "An unexpected error occurred"
          : isInvalidJson
            ? "Request body must contain valid JSON"
            : error.message,
    },
  });
}

module.exports = { errorHandler, notFoundHandler };
