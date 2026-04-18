# ⚡ Vitalize — Health & Habit Tracker

A full-stack **Health & Habit Tracker** built with **Node.js**, **Express**, **MongoDB**, and a beautiful dark-themed interactive UI.

---

## 🚀 Features

- ✅ **Habit Management** — Create, edit, delete habits with categories, emoji icons & custom colors
- 🔥 **Streak Tracking** — Auto-calculates daily streaks and longest streaks
- 📊 **Weekly Bar Chart** — Visual overview of your weekly completions
- 💪 **Health Metrics** — Log weight, water intake, sleep, steps, and mood daily
- 📈 **Progress Page** — 30-day calendar heatmap dots + animated progress bars
- 🎯 **Today Dashboard** — Quick toggle habits complete/incomplete for today
- 💾 **MongoDB Persistence** — All data saved to MongoDB

---

## 📁 Project Structure

```
habit-tracker/
├── server/
│   ├── index.js              # Express server entry
│   ├── models/
│   │   ├── Habit.js          # Habit schema
│   │   ├── HabitLog.js       # Daily log schema
│   │   └── HealthMetric.js   # Health metrics schema
│   └── routes/
│       ├── habits.js         # /api/habits routes
│       ├── logs.js           # /api/logs routes
│       └── health.js         # /api/health routes
├── public/
│   ├── index.html            # Main HTML frontend
│   ├── css/style.css         # Full CSS (dark organic theme)
│   └── js/app.js             # Interactive frontend JS
├── .env                      # Environment variables
└── package.json
```

---

## ⚙️ Setup

### 1. Prerequisites
- Node.js v18+
- MongoDB (local or [MongoDB Atlas](https://cloud.mongodb.com))

### 2. Install dependencies
```bash
cd habit-tracker
npm install
```

### 3. Configure environment
Edit `.env`:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/habittracker
# For Atlas: mongodb+srv://user:pass@cluster.mongodb.net/habittracker
```

### 4. Start the server
```bash
# Development (auto-reload)
npm run dev

# Production
npm start
```

### 5. Open in browser
```
http://localhost:3000
```

---

## 🗄️ API Endpoints

### Habits
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/habits | Get all habits |
| POST | /api/habits | Create a habit |
| PUT | /api/habits/:id | Update a habit |
| DELETE | /api/habits/:id | Delete (soft) a habit |
| GET | /api/habits/:id/stats | Get habit stats |

### Logs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/logs | Get logs with filters |
| POST | /api/logs/toggle | Toggle daily completion |
| GET | /api/logs/weekly | Weekly chart data |

### Health Metrics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Get recent metrics |
| GET | /api/health/today | Get today's metrics |
| POST | /api/health | Save/update metrics |
| GET | /api/health/summary | 7-day averages |

---

## 🎨 Tech Stack

| Layer | Tech |
|-------|------|
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Frontend | Vanilla JS + CSS3 |
| Fonts | Syne + DM Sans (Google Fonts) |
| Theme | Dark organic aesthetic |
