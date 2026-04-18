const mongoose = require('mongoose');

const healthMetricSchema = new mongoose.Schema({
  date: { type: String, required: true }, // YYYY-MM-DD
  weight: { type: Number }, // kg
  waterIntake: { type: Number }, // glasses
  sleepHours: { type: Number },
  mood: { type: Number, min: 1, max: 5 }, // 1-5 rating
  steps: { type: Number },
  notes: { type: String, trim: true },
  createdAt: { type: Date, default: Date.now }
});

healthMetricSchema.index({ date: 1 }, { unique: true });

module.exports = mongoose.model('HealthMetric', healthMetricSchema);
