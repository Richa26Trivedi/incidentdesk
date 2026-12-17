const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const createRouter = require('./routes');
const { notFound, errorHandler } = require('./middleware/errors');

// The app is built separately from server startup so tests can use it directly.
function createApp(config) {
  const app = express();
  // Behind a host's proxy, this lets the rate limiter see each visitor's own IP.
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json({ limit: '20kb' }));
  app.use('/api', createRouter(config));

  // In production one service serves both the API and the built React app.
  const clientDir = path.join(__dirname, '../../client/dist');
  if (fs.existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
      return res.sendFile(path.join(clientDir, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
