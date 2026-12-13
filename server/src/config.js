// Central place for settings. Values come from environment variables
// (set in docker-compose.yml) with sensible defaults for local development.
require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGO_URI: process.env.MONGO_URI || 'mongodb://localhost:27017/playpal',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  JWT_EXPIRES_IN: '7d',

  // Map centre used when the browser can't share the user's location,
  // and the area around which sample games are created.
  DEFAULT_CITY: process.env.DEFAULT_CITY || 'Bengaluru',
  DEFAULT_LAT: Number(process.env.DEFAULT_LAT || 12.9716),
  DEFAULT_LNG: Number(process.env.DEFAULT_LNG || 77.5946),
};
