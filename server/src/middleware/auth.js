const jwt = require('jsonwebtoken');
const HttpError = require('../utils/HttpError');

function requireAuth(jwtSecret) {
  return (req, res, next) => {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Authentication required');

    try {
      req.userId = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }).sub;
    } catch {
      throw new HttpError(401, 'Session expired. Please sign in again.');
    }
    next();
  };
}

module.exports = { requireAuth };
