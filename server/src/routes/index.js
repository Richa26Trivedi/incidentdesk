const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authController = require('../controllers/auth');
const incidents = require('../controllers/incidents');
const { requireAuth } = require('../middleware/auth');

function createRouter({ jwtSecret }) {
  const router = express.Router();
  const auth = authController(jwtSecret);
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 50,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { message: 'Too many attempts. Try again later.' } },
  });

  router.get('/health', (req, res) => res.json({ status: 'ok' }));
  router.post('/auth/register', authLimiter, auth.register);
  router.post('/auth/login', authLimiter, auth.login);

  // Everything below needs a valid token.
  router.use(requireAuth(jwtSecret));
  router.get('/auth/me', auth.me);
  router.get('/users', auth.listUsers);

  router.get('/incidents', incidents.list);
  router.post('/incidents', incidents.create);
  router.get('/incidents/stats', incidents.stats); // must come before /:id
  router.get('/incidents/:id', incidents.getOne);
  router.patch('/incidents/:id/status', incidents.changeStatus);
  router.patch('/incidents/:id/assignee', incidents.assign);
  router.post('/incidents/:id/notes', incidents.addNote);
  router.delete('/incidents/:id', incidents.remove);

  return router;
}

module.exports = createRouter;
