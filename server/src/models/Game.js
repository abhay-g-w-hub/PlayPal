const mongoose = require('mongoose');
const { SPORTS, SKILL_LEVELS } = require('../constants');

const gameSchema = new mongoose.Schema(
  {
    // Reference to the user who hosts the game (filled in with .populate('host'))
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    sport: { type: String, enum: SPORTS, required: [true, 'Sport is required'] },
    venueName: { type: String, required: [true, 'Venue name is required'], trim: true, maxlength: 80 },
    address: { type: String, trim: true, maxlength: 160 },

    // GeoJSON point. IMPORTANT: coordinates are [longitude, latitude] (GeoJSON order).
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: {
        type: [Number],
        required: [true, 'Pick the venue on the map'],
        validate: {
          validator: (c) => c.length === 2 && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90,
          message: 'Invalid map location',
        },
      },
    },

    dateTime: { type: Date, required: [true, 'Date and time are required'] },
    durationMins: { type: Number, default: 60, min: 15, max: 480 },

    totalSpots: { type: Number, required: true, min: [2, 'At least 2 players'], max: [50, 'At most 50 players'] },
    // Kept as a separate counter so joining can be done in ONE atomic update.
    spotsLeft: { type: Number, required: true, min: 0 },
    players: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    skillLevel: { type: String, enum: [...SKILL_LEVELS, 'any'], default: 'any' },
    costPerHead: { type: Number, default: 0, min: 0, max: 5000 },
    notes: { type: String, trim: true, maxlength: 300 },

    status: { type: String, enum: ['open', 'full'], default: 'open' },
  },
  { timestamps: true }
);

// 2dsphere index: required for geospatial queries like $near ("games near me").
gameSchema.index({ location: '2dsphere' });
// Normal index to make "upcoming games" queries fast.
gameSchema.index({ dateTime: 1 });

module.exports = mongoose.model('Game', gameSchema);
