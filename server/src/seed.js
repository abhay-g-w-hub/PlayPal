// Sample data so the app never looks empty in a demo.
//  - On server start: creates sample users if there are none, and sample games
//    if there are no upcoming games (so old demo data doesn't leave the map empty).
//  - `npm run seed` (or `docker compose exec api npm run seed`): wipes and re-creates everything.
const mongoose = require('mongoose');
const User = require('./models/User');
const Game = require('./models/Game');
const { MONGO_URI, DEFAULT_LAT, DEFAULT_LNG } = require('./config');

const SAMPLE_USERS = [
  { name: 'Demo Player', email: 'demo@playpal.com', password: 'demo123', sports: ['football', 'badminton'], skillLevel: 'intermediate' },
  { name: 'Arjun Mehta', email: 'arjun@playpal.com', password: 'password123', sports: ['football', 'cricket'], skillLevel: 'advanced' },
  { name: 'Priya Nair', email: 'priya@playpal.com', password: 'password123', sports: ['badminton', 'tennis'], skillLevel: 'intermediate' },
  { name: 'Rahul Verma', email: 'rahul@playpal.com', password: 'password123', sports: ['cricket', 'basketball'], skillLevel: 'beginner' },
  { name: 'Sneha Iyer', email: 'sneha@playpal.com', password: 'password123', sports: ['volleyball', 'football'], skillLevel: 'intermediate' },
];

// Each game: host index, sport, venue, offset from the city centre (in degrees,
// ~0.01 = 1.1 km), days from today, hour of day, spots, skill, cost, already-joined player indexes.
const SAMPLE_GAMES = [
  [1, 'football', 'Greenfield 5-a-side Turf', 0.008, 0.006, 0, 19, 10, 'intermediate', 80, [4]],
  [2, 'badminton', 'Shuttle Point Indoor Courts', -0.006, 0.01, 0, 20, 4, 'any', 100, [0]],
  [3, 'cricket', 'Municipal Ground - Box Cricket', 0.015, -0.012, 1, 7, 12, 'beginner', 50, [1]],
  [4, 'volleyball', 'Lakeside Sand Court', -0.018, -0.008, 1, 17, 12, 'any', 0, []],
  [1, 'basketball', 'City Sports Complex Court 2', 0.004, -0.02, 2, 18, 10, 'intermediate', 0, [3]],
  [2, 'tennis', 'Racquet Club Court 3', 0.022, 0.018, 2, 6, 2, 'intermediate', 150, []],
  [4, 'football', 'Riverside Futsal Arena', -0.025, 0.015, 3, 20, 10, 'advanced', 100, [1, 2]],
  [3, 'badminton', 'College Indoor Stadium', 0.002, 0.003, 1, 19, 4, 'beginner', 60, [0, 2, 4]], // full
  [1, 'cricket', 'Old Airport Road Nets', -0.03, -0.025, 5, 8, 14, 'any', 40, []],
  [0, 'football', 'Central Park Ground', -0.003, -0.004, 4, 18, 14, 'any', 0, [1, 3]], // hosted by Demo
];

function buildGames(users) {
  return SAMPLE_GAMES.map(([h, sport, venueName, dLat, dLng, days, hour, total, skill, cost, joined]) => {
    const dateTime = new Date();
    dateTime.setDate(dateTime.getDate() + days);
    dateTime.setHours(hour, 0, 0, 0);
    if (dateTime < new Date()) dateTime.setDate(dateTime.getDate() + 1); // never in the past

    const players = [users[h]._id, ...joined.filter((j) => j !== h).map((j) => users[j]._id)];
    const spotsLeft = total - players.length;
    return {
      host: users[h]._id,
      sport,
      venueName,
      address: 'Near city centre',
      location: { type: 'Point', coordinates: [DEFAULT_LNG + dLng, DEFAULT_LAT + dLat] }, // [lng, lat]
      dateTime,
      durationMins: sport === 'cricket' ? 120 : 60,
      totalSpots: total,
      spotsLeft,
      players,
      skillLevel: skill,
      costPerHead: cost,
      notes: 'Bring water and proper shoes. Sample game created by PlayPal.',
      status: spotsLeft > 0 ? 'open' : 'full',
    };
  });
}

async function createUsers() {
  const users = [];
  // Created one by one so the pre-save hook hashes each password.
  for (const u of SAMPLE_USERS) users.push(await User.create(u));
  return users;
}

// Called on every server start - only adds data when needed.
async function ensureSampleData() {
  let users;
  if ((await User.countDocuments()) === 0) {
    users = await createUsers();
    console.log('Seeded sample users (login: demo@playpal.com / demo123)');
  }
  const upcoming = await Game.countDocuments({ dateTime: { $gte: new Date() } });
  if (upcoming === 0) {
    users = users || (await User.find({ email: { $in: SAMPLE_USERS.map((u) => u.email) } }));
    users = SAMPLE_USERS.map((s) => users.find((u) => u.email === s.email));
    if (users.every(Boolean)) {
      await Game.insertMany(buildGames(users));
      console.log('Seeded sample games');
    }
  }
}

// Full reset: `npm run seed`
async function resetAll() {
  await mongoose.connect(MONGO_URI);
  await Game.deleteMany({});
  await User.deleteMany({});
  const users = await createUsers();
  await Game.insertMany(buildGames(users));
  console.log(`Database reset: ${users.length} users, ${SAMPLE_GAMES.length} games`);
  console.log('Log in with demo@playpal.com / demo123');
  await mongoose.disconnect();
}

if (require.main === module && process.argv.includes('--reset')) {
  resetAll().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { ensureSampleData };
