const AppError = require('../utils/AppError');

function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(error, _req, res, _next) {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || 'Internal server error.';

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400;
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with the same unique value already exists.';
  }

  if (statusCode >= 500) {
    console.error(error);
  }

  res.status(statusCode).json({ message });
}

module.exports = { notFound, errorHandler };
