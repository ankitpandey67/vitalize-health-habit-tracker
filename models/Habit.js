const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  category: {
    type: String,
    enum: ['fitness', 'nutrition', 'mindfulness', 'sleep', 'hydration', 'other'],
    default: 'other'
  },
  icon: { type: String, default: '✨' },
  color: { type: String, default: '#6366f1' },
  targetDays: { type: Number, default: 7 }, // days per week
  streak: { type: Number, default: 0 },
  longestStreak: { type: Number, default: 0 },
  totalCompletions: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Habit', habitSchema);
