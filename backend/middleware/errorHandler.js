/**
 * Centralized Express error handler for consistent JSON error responses.
 */
function errorHandler(err, req, res, next) {
  const status = err.statusCode || err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';

  if (status >= 500) {
    console.error('[Server Error]', err);
  }

  // Handle Mongoose validation & duplicate key errors gracefully
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: details[0] || 'Validation failed', details });
  }

  if (err.code === 11000) {
    return res.status(409).json({ error: 'A record with that value already exists.' });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource identifier format.' });
  }

  return res.status(status).json({
    error: err.message || 'Internal server error',
    ...(isProd ? {} : { stack: err.stack }),
  });
}

module.exports = errorHandler;
