const express = require('express');
const router = express.Router();
const HealthMetric = require('../models/HealthMetric');

// GET all health metrics (last 30 days)
router.get('/', async (req, res) => {
  try {
    const metrics = await HealthMetric.find().sort({ date: -1 }).limit(30);
    res.json(metrics);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET today's metrics
router.get('/today', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const metric = await HealthMetric.findOne({ date: today });
    res.json(metric || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST or PUT today's metrics (upsert)
router.post('/', async (req, res) => {
  try {
    const { date, ...data } = req.body;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const metric = await HealthMetric.findOneAndUpdate(
      { date: targetDate },
      { date: targetDate, ...data },
      { upsert: true, new: true }
    );
    res.json(metric);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET stats summary
router.get('/summary', async (req, res) => {
  try {
    const metrics = await HealthMetric.find().sort({ date: -1 }).limit(7);
    const avg = (field) => {
      const vals = metrics.filter(m => m[field] != null).map(m => m[field]);
      return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : null;
    };

    res.json({
      avgWeight: avg('weight'),
      avgWater: avg('waterIntake'),
      avgSleep: avg('sleepHours'),
      avgMood: avg('mood'),
      avgSteps: avg('steps'),
      recentMetrics: metrics
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
