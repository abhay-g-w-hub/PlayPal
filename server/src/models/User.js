const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { SPORTS, SKILL_LEVELS } = require('../constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 60 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // creates a unique index, so two accounts can't share an email
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    // select: false -> the hash is never returned by queries unless asked for explicitly
    password: { type: String, required: true, minlength: 6, select: false },
    sports: [{ type: String, enum: SPORTS }],
    skillLevel: { type: String, enum: SKILL_LEVELS, default: 'beginner' },
    city: { type: String, trim: true, maxlength: 60 },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// "pre save" hook: hash the password before it is stored.
// Runs on register and whenever the password is changed - never stores plain text.
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10); // 10 = salt rounds
});

// Instance method used at login: compares a typed password with the stored hash.
userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
