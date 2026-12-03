const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  let message = err.message || "Internal server error";

  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path || "resource"} identifier`;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || {});
    message =
      duplicateFields.length > 0
        ? `Duplicate value for ${duplicateFields.join(", ")}`
        : "Duplicate record exists";
  }

  const response = { message };
  if (err.code && typeof err.code === "string") {
    response.code = err.code;
  }
  if (err.details) {
    response.details = err.details;
    if (err.details.unavailableSeats) {
      response.unavailableSeats = err.details.unavailableSeats;
    }
  }
  if (process.env.NODE_ENV !== "production" && statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = { notFound, errorHandler };
