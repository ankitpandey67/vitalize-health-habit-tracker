const express = require('express');
const router = express.Router();
const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');

// GET all habits
router.get('/', async (req, res) => {
  try {
    const habits = await Habit.find({ isActive: true }).sort({ createdAt: -1 });
    res.json(habits);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create habit
router.post('/', async (req, res) => {
  try {
    const habit = new Habit(req.body);
    await habit.save();
    res.status(201).json(habit);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT update habit
router.put('/:id', async (req, res) => {
  try {
    const habit = await Habit.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(habit);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE habit (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    await Habit.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Habit deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET habit stats + streak calculation
router.get('/:id/stats', async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    // Get last 30 days logs
    const logs = await HabitLog.find({ habitId: req.params.id }).sort({ date: -1 }).limit(30);
    const completedDates = logs.filter(l => l.completed).map(l => l.date);

    // Calculate current streak
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      if (completedDates.includes(dateStr)) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    res.json({ habit, streak, completedDates, totalLogs: logs.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
