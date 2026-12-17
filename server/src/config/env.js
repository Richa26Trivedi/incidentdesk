require('dotenv').config({ quiet: true });

function loadConfig() {
  const config = {
    port: Number(process.env.PORT) || 5050,
    mongoUri: process.env.MONGO_URI,
    jwtSecret: process.env.JWT_SECRET,
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  };

  // Fail at startup, not on the first request.
  const missing = ['mongoUri', 'jwtSecret'].filter((key) => !config[key]);
  if (missing.length) {
    throw new Error(`Missing configuration: ${missing.join(', ')}. Copy .env.example to .env.`);
  }
  return config;
}

module.exports = { loadConfig };
