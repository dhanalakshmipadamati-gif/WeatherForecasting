const { WeatherApiError } = require('./WeatherApiError');

/**
 * Handles requests to unknown API endpoints.
 */
function notFoundHandler(req, res, next) {
  if (req.originalUrl.startsWith('/api')) {
    return next(
      new WeatherApiError(`API route not found: ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND')
    );
  }
  return next();
}

/**
 * Centralized Express error-handling middleware.
 */
function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.message || 'An unexpected error occurred on the server.';

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Error ${statusCode}] (${code}): ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      code,
      status: statusCode,
    },
  });
}

module.exports = { notFoundHandler, errorHandler };
