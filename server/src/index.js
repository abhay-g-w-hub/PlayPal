const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const config = require('./config');
const { ensureSampleData } = require('./seed');

const app = express();

// ---- Middleware ----
app.use(cors()); // allows the React dev server (another port) to call the API
app.use(express.json()); // parses JSON request bodies into req.body

// ---- Routes ----
app.get('/api/health', (req, res) => res.json({ status: 'ok', db: mongoose.connection.readyState === 1 }));

// Default map centre for the frontend (used if location permission is denied).
app.get('/api/config', (req, res) =>
  res.json({ city: config.DEFAULT_CITY, center: { lat: config.DEFAULT_LAT, lng: config.DEFAULT_LNG } })
);

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/games', require('./routes/games'));

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

// ---- Central error handler: turns errors into clean JSON responses ----
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    // Mongoose schema validation failed - send the first readable message
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first ? first.message : 'Invalid data' });
  }
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  if (err.code === 11000) return res.status(409).json({ message: 'That email is already registered' });
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

// ---- Start: connect to MongoDB (retrying while the DB container boots), then listen ----
async function start() {
  for (let attempt = 1; ; attempt++) {
    try {
      await mongoose.connect(config.MONGO_URI);
      break;
    } catch (err) {
      if (attempt >= 15) throw err;
      console.log(`MongoDB not ready (attempt ${attempt}), retrying in 2s...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  console.log('Connected to MongoDB');
  await mongoose.model('Game').syncIndexes(); // make sure the 2dsphere index exists
  await ensureSampleData();
  app.listen(config.PORT, () => console.log(`PlayPal API running on port ${config.PORT}`));
}

// Start only when run directly (`node src/index.js`), so tests can import the app.
if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start:', err);
    process.exit(1);
  });
}

module.exports = app;
