const express = require('express');
const router = express.Router();
const HabitLog = require('../models/HabitLog');
const Habit = require('../models/Habit');

// GET logs for a date range
router.get('/', async (req, res) => {
  try {
    const { habitId, startDate, endDate, date } = req.query;
    const filter = {};
    if (habitId) filter.habitId = habitId;
    if (date) filter.date = date;
    if (startDate && endDate) filter.date = { $gte: startDate, $lte: endDate };

    const logs = await HabitLog.find(filter).populate('habitId');
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST toggle habit completion for a date
router.post('/toggle', async (req, res) => {
  try {
    const { habitId, date, note } = req.body;

    let log = await HabitLog.findOne({ habitId, date });

    if (log) {
      log.completed = !log.completed;
      log.completedAt = log.completed ? new Date() : null;
      if (note) log.note = note;
      await log.save();
    } else {
      log = new HabitLog({
        habitId,
        date,
        completed: true,
        completedAt: new Date(),
        note
      });
      await log.save();
    }

    // Update habit stats
    if (log.completed) {
      await Habit.findByIdAndUpdate(habitId, { $inc: { totalCompletions: 1 } });
    } else {
      await Habit.findByIdAndUpdate(habitId, { $inc: { totalCompletions: -1 } });
    }

    // Recalculate streak
    const allLogs = await HabitLog.find({ habitId, completed: true }).sort({ date: -1 });
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      if (allLogs.some(l => l.date === dateStr)) {
        streak++;
      } else if (i > 0) break;
    }
    const habit = await Habit.findById(habitId);
    const longestStreak = Math.max(streak, habit.longestStreak || 0);
    await Habit.findByIdAndUpdate(habitId, { streak, longestStreak });

    res.json(log);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET weekly completion data for chart
router.get('/weekly', async (req, res) => {
  try {
    const { habitId } = req.query;
    const days = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      days.push(d.toISOString().split('T')[0]);
    }

    const filter = { date: { $in: days } };
    if (habitId) filter.habitId = habitId;

    const logs = await HabitLog.find(filter);
    const result = days.map(day => ({
      date: day,
      completed: logs.filter(l => l.date === day && l.completed).length,
      total: habitId ? 1 : undefined
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
