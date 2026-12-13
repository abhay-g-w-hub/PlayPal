const express = require('express');
const mongoose = require('mongoose');
const Game = require('../models/Game');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// Fields of the host/players we send to the browser (never email or password).
const HOST_FIELDS = 'name skillLevel';
const PLAYER_FIELDS = 'name skillLevel sports';

// Turns { lat, lng } from the form into a GeoJSON point: [lng, lat] order!
function toPoint(lat, lng) {
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return undefined;
  return { type: 'Point', coordinates: [ln, la] };
}

// ---------------------------------------------------------------------------
// READ - GET /api/games  (public: you can browse without logging in)
// Query params: lat, lng, radiusKm, sport, skillLevel, from, to, openOnly
// ---------------------------------------------------------------------------
router.get('/', async (req, res, next) => {
  try {
    const { lat, lng, radiusKm = 10, sport, skillLevel, from, to, openOnly } = req.query;

    // Only upcoming games (or within the chosen date range).
    const filter = { dateTime: { $gte: from ? new Date(from) : new Date() } };
    if (to) filter.dateTime.$lte = new Date(to);
    if (sport) filter.sport = sport;
    if (skillLevel) filter.skillLevel = { $in: [skillLevel, 'any'] };
    if (openOnly === 'true') filter.status = 'open';

    let query;
    const point = toPoint(lat, lng);
    if (point) {
      // Geospatial query - needs the 2dsphere index. Results come back sorted
      // nearest-first, limited to radiusKm (converted to metres).
      filter.location = {
        $near: { $geometry: point, $maxDistance: Math.min(Number(radiusKm) || 10, 100) * 1000 },
      };
      query = Game.find(filter);
    } else {
      query = Game.find(filter).sort({ dateTime: 1 });
    }

    const games = await query.limit(100).populate('host', HOST_FIELDS);
    res.json(games);
  } catch (err) {
    next(err);
  }
});

// READ - GET /api/games/mine  (games I host or have joined, past and upcoming)
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const games = await Game.find({ players: req.userId })
      .sort({ dateTime: 1 })
      .populate('host', HOST_FIELDS);
    res.json(games);
  } catch (err) {
    next(err);
  }
});

// READ - GET /api/games/:id  (one game with full player list)
router.get('/:id', async (req, res, next) => {
  try {
    const game = await Game.findById(req.params.id)
      .populate('host', HOST_FIELDS)
      .populate('players', PLAYER_FIELDS);
    if (!game) return res.status(404).json({ message: 'Game not found' });
    res.json(game);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// CREATE - POST /api/games  (host a new game)
// ---------------------------------------------------------------------------
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const b = req.body;
    if (!b.dateTime || new Date(b.dateTime) < new Date()) {
      return res.status(400).json({ message: 'Pick a date and time in the future' });
    }
    const totalSpots = Number(b.totalSpots);

    const game = await Game.create({
      host: req.userId,
      sport: b.sport,
      venueName: b.venueName,
      address: b.address,
      location: toPoint(b.lat, b.lng),
      dateTime: b.dateTime,
      durationMins: b.durationMins,
      totalSpots,
      players: [req.userId], // the host counts as the first player
      spotsLeft: totalSpots - 1,
      skillLevel: b.skillLevel,
      costPerHead: b.costPerHead,
      notes: b.notes,
      status: totalSpots - 1 > 0 ? 'open' : 'full',
    });
    res.status(201).json(game);
  } catch (err) {
    next(err);
  }
});

// Helper for edit/delete: loads the game and checks the logged-in user is its host.
async function loadOwnGame(req, res) {
  const game = await Game.findById(req.params.id);
  if (!game) {
    res.status(404).json({ message: 'Game not found' });
    return null;
  }
  if (!game.host.equals(req.userId)) {
    res.status(403).json({ message: 'Only the host can do this' });
    return null;
  }
  return game;
}

// ---------------------------------------------------------------------------
// UPDATE - PUT /api/games/:id  (host only)
// ---------------------------------------------------------------------------
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const game = await loadOwnGame(req, res);
    if (!game) return;
    const b = req.body;

    ['sport', 'venueName', 'address', 'dateTime', 'durationMins', 'skillLevel', 'costPerHead', 'notes'].forEach(
      (field) => {
        if (b[field] !== undefined) game[field] = b[field];
      }
    );
    if (b.dateTime !== undefined && new Date(b.dateTime) < new Date()) {
      return res.status(400).json({ message: 'Pick a date and time in the future' });
    }
    if (b.lat !== undefined && b.lng !== undefined) game.location = toPoint(b.lat, b.lng);

    // Changing the number of spots: can't go below the players already in.
    if (b.totalSpots !== undefined) {
      const total = Number(b.totalSpots);
      if (total < game.players.length) {
        return res
          .status(400)
          .json({ message: `${game.players.length} players have already joined - spots can't be fewer than that` });
      }
      game.totalSpots = total;
      game.spotsLeft = total - game.players.length;
      game.status = game.spotsLeft > 0 ? 'open' : 'full';
    }

    await game.save(); // validates against the schema
    res.json(game);
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// DELETE - DELETE /api/games/:id  (host only)
// ---------------------------------------------------------------------------
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const game = await loadOwnGame(req, res);
    if (!game) return;
    await game.deleteOne();
    res.json({ message: 'Game deleted' });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// JOIN - POST /api/games/:id/join
// ATOMIC: the check ("is there a spot? am I not already in?") and the change
// ("take the spot") happen in ONE database operation. If two people try to
// take the last spot at the same moment, only one update can match.
// ---------------------------------------------------------------------------
router.post('/:id/join', requireAuth, async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const game = await Game.findOneAndUpdate(
      {
        _id: req.params.id,
        spotsLeft: { $gt: 0 }, // a spot is free
        players: { $ne: userId }, // not already joined
        dateTime: { $gt: new Date() }, // game hasn't started
      },
      { $push: { players: userId }, $inc: { spotsLeft: -1 } },
      { new: true } // return the updated document
    );

    if (!game) {
      // Work out *why* it failed, to show a helpful message.
      const existing = await Game.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: 'Game not found' });
      if (existing.players.some((p) => p.equals(userId))) {
        return res.status(400).json({ message: "You've already joined this game" });
      }
      if (existing.dateTime <= new Date()) return res.status(400).json({ message: 'This game has already started' });
      return res.status(400).json({ message: 'Sorry, this game is full' });
    }

    // Took the last spot -> mark the game full.
    if (game.spotsLeft === 0 && game.status !== 'full') {
      game.status = 'full';
      await game.save();
    }
    res.json(game);
  } catch (err) {
    next(err);
  }
});

// LEAVE - POST /api/games/:id/leave  (also atomic; the host can't leave their own game)
router.post('/:id/leave', requireAuth, async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const game = await Game.findOneAndUpdate(
      { _id: req.params.id, players: userId, host: { $ne: userId } },
      { $pull: { players: userId }, $inc: { spotsLeft: 1 }, $set: { status: 'open' } },
      { new: true }
    );

    if (!game) {
      const existing = await Game.findById(req.params.id);
      if (!existing) return res.status(404).json({ message: 'Game not found' });
      if (existing.host.equals(userId)) {
        return res.status(400).json({ message: "Hosts can't leave their own game - delete it instead" });
      }
      return res.status(400).json({ message: "You haven't joined this game" });
    }
    res.json(game);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
