const HttpError = require('../utils/HttpError');

function notFound(req) {
  throw new HttpError(404, `No route for ${req.method} ${req.path}`);
}

// Express recognises an error handler by its four arguments.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let { status, message, details } = err;

  if (err.name === 'CastError') [status, message] = [400, 'Invalid id'];
  else if (err.name === 'ValidationError') [status, message] = [400, err.message];
  else if (err.name === 'VersionError') [status, message] = [409, 'Someone else updated this incident. Reload and try again.'];
  else if (err.code === 11000) [status, message] = [409, 'That email is already registered'];
  else if (err.type === 'entity.parse.failed') message = 'Request body is not valid JSON';

  status = status || 500;
  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on the server'; // never leak internals
  }
  res.status(status).json({ error: { message, details } });
}

module.exports = { notFound, errorHandler };
