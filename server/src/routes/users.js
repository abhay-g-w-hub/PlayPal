const express = require('express');
const User = require('../models/User');
const Game = require('../models/Game');
const requireAuth = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth); // every route below needs a logged-in user

// READ (User) - GET /api/users/me
router.get('/me', async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

// UPDATE (User) - PUT /api/users/me
router.put('/me', async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Only these fields can be changed - the client can't set anything else.
    ['name', 'sports', 'skillLevel', 'city'].forEach((field) => {
      if (req.body[field] !== undefined) user[field] = req.body[field];
    });
    if (req.body.password) {
      if (req.body.password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
      }
      user.password = req.body.password; // re-hashed by the pre-save hook
    }

    await user.save(); // runs schema validation
    res.json(await User.findById(req.userId));
  } catch (err) {
    next(err);
  }
});

// DELETE (User) - DELETE /api/users/me
router.delete('/me', async (req, res, next) => {
  try {
    // 1. Delete the games this user hosts.
    await Game.deleteMany({ host: req.userId });
    // 2. Remove them from games they joined, giving the spot back.
    await Game.updateMany(
      { players: req.userId },
      { $pull: { players: req.userId }, $inc: { spotsLeft: 1 }, $set: { status: 'open' } }
    );
    // 3. Delete the account itself.
    await User.findByIdAndDelete(req.userId);
    res.json({ message: 'Account deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
