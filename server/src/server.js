const { loadConfig } = require('./config/env');
const { connectDb } = require('./config/db');
const { createApp } = require('./app');

async function start() {
  const config = loadConfig();
  await connectDb(config.mongoUri);
  createApp(config).listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
  });
}

start().catch((error) => {
  console.error('Failed to start:', error.message);
  process.exit(1);
});
