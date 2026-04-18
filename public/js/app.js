// === VITALIZE — Frontend App JS ===

const API = '';
let habits = [];
let todayLogs = [];
let editingHabitId = null;

const today = new Date().toISOString().split('T')[0];

// ========================
// INIT
// ========================
document.addEventListener('DOMContentLoaded', async () => {
  setGreeting();
  setTodayDate();
  await loadDashboard();
  setupNav();
  setupModal();
  setupHealthPage();
});

function setGreeting() {
  const h = new Date().getHours();
  const g = h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
  document.getElementById('greeting').textContent = g;
}

function setTodayDate() {
  const d = new Date();
  document.getElementById('todayDate').textContent = d.toLocaleDateString('en-US', {
    weekday: 'short', month: 'long', day: 'numeric'
  });
}

// ========================
// NAV
// ========================
function setupNav() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.dataset.page;
      document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('page-' + page).classList.add('active');
      if (page === 'habits') loadHabitsPage();
      if (page === 'health') loadHealthPage();
      if (page === 'progress') loadProgressPage();
    });
  });
}

// ========================
// DASHBOARD
// ========================
async function loadDashboard() {
  habits = await fetchJSON('/api/habits');
  todayLogs = await fetchJSON(`/api/logs?date=${today}`);
  const healthSummary = await fetchJSON('/api/health/summary');

  renderTodayHabits();
  renderStats(healthSummary);
  renderWeeklyChart();
}

function renderStats(health) {
  const completed = todayLogs.filter(l => l.completed).length;
  const maxStreak = habits.reduce((max, h) => Math.max(max, h.streak || 0), 0);
  document.getElementById('stat-streak').textContent = maxStreak + '🔥';
  document.getElementById('stat-today').textContent = `${completed}/${habits.length}`;
  document.getElementById('stat-water').textContent = health.avgWater || '—';
  document.getElementById('stat-sleep').textContent = health.avgSleep || '—';
}

function renderTodayHabits() {
  const container = document.getElementById('todayHabits');
  if (!habits.length) {
    container.innerHTML = `<div class="empty-state">No habits yet! <button class="btn-primary" style="margin-top:0.75rem" onclick="openModal()">Add your first habit</button></div>`;
    return;
  }
  container.innerHTML = '';
  habits.forEach(habit => {
    const log = todayLogs.find(l => l.habitId && l.habitId._id === habit._id || l.habitId === habit._id);
    const done = log && log.completed;
    const row = document.createElement('div');
    row.className = 'habit-row' + (done ? ' completed' : '');
    row.style.setProperty('--habit-color', habit.color || '#6366f1');
    row.innerHTML = `
      <div class="habit-checkbox">${done ? '✓' : ''}</div>
      <div class="habit-emoji">${habit.icon || '✨'}</div>
      <div class="habit-info">
        <div class="habit-name">${habit.name}</div>
        <div class="habit-meta">${habit.category} · ${habit.description || 'No description'}</div>
      </div>
      <div class="habit-streak">${habit.streak ? '🔥 ' + habit.streak : ''}</div>
    `;
    row.addEventListener('click', () => toggleHabit(habit._id, row, log));
    container.appendChild(row);
  });
}

async function toggleHabit(habitId, row, existingLog) {
  const wasCompleted = row.classList.contains('completed');
  // Optimistic UI
  row.classList.toggle('completed');
  const checkbox = row.querySelector('.habit-checkbox');
  checkbox.textContent = wasCompleted ? '' : '✓';

  try {
    const updated = await postJSON('/api/logs/toggle', { habitId, date: today });
    // Sync
    const idx = todayLogs.findIndex(l => l.habitId === habitId || (l.habitId && l.habitId._id === habitId));
    if (idx >= 0) todayLogs[idx] = updated;
    else todayLogs.push(updated);

    habits = await fetchJSON('/api/habits'); // refresh streaks
    renderStats({});
    showToast(updated.completed ? '✅ Habit completed!' : '↩️ Marked incomplete', 'success');
  } catch (e) {
    // Revert
    row.classList.toggle('completed');
    checkbox.textContent = wasCompleted ? '✓' : '';
    showToast('Error saving', 'error');
  }
}

async function renderWeeklyChart() {
  const weekly = await fetchJSON('/api/logs/weekly');
  const chart = document.getElementById('weeklyChart');
  chart.innerHTML = '';
  const maxVal = Math.max(...weekly.map(d => d.completed), 1);

  weekly.forEach(day => {
    const pct = (day.completed / maxVal) * 100;
    const dateObj = new Date(day.date + 'T12:00:00');
    const label = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
    const group = document.createElement('div');
    group.className = 'bar-group';
    group.innerHTML = `
      <div class="bar-count">${day.completed || ''}</div>
      <div class="bar ${day.completed ? '' : 'empty'}" style="height:${Math.max(pct, 4)}%"></div>
      <div class="bar-label">${label}</div>
    `;
    chart.appendChild(group);
  });
}

// ========================
// HABITS PAGE
// ========================
async function loadHabitsPage() {
  habits = await fetchJSON('/api/habits');
  renderHabitsGrid('all');
  setupFilters();
}

function setupFilters() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderHabitsGrid(btn.dataset.cat);
    });
  });
}

function renderHabitsGrid(filter) {
  const grid = document.getElementById('habitsGrid');
  const filtered = filter === 'all' ? habits : habits.filter(h => h.category === filter);
  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">No habits in this category yet.</div>`;
    return;
  }
  grid.innerHTML = '';
  filtered.forEach(habit => {
    const card = document.createElement('div');
    card.className = 'habit-card';
    card.style.setProperty('--habit-color', habit.color || '#6366f1');
    card.innerHTML = `
      <div class="habit-card-header">
        <div class="habit-card-icon">${habit.icon || '✨'}</div>
        <div class="habit-card-actions">
          <button class="icon-btn" onclick="openModal('${habit._id}')">✏️</button>
          <button class="icon-btn danger" onclick="deleteHabit('${habit._id}')">🗑️</button>
        </div>
      </div>
      <div class="habit-card-name">${habit.name}</div>
      <div class="habit-card-desc">${habit.description || 'No description'}</div>
      <div class="habit-card-stats">
        <div class="hcs-item"><div class="hcs-val">${habit.streak || 0}</div><div class="hcs-key">Streak</div></div>
        <div class="hcs-item"><div class="hcs-val">${habit.longestStreak || 0}</div><div class="hcs-key">Best</div></div>
        <div class="hcs-item"><div class="hcs-val">${habit.totalCompletions || 0}</div><div class="hcs-key">Total</div></div>
      </div>
    `;
    grid.appendChild(card);
  });
}

async function deleteHabit(id) {
  if (!confirm('Delete this habit?')) return;
  await fetchJSON(`/api/habits/${id}`, 'DELETE');
  habits = habits.filter(h => h._id !== id);
  renderHabitsGrid(document.querySelector('.filter-btn.active')?.dataset.cat || 'all');
  showToast('Habit deleted', 'success');
}

// ========================
// MODAL
// ========================
function setupModal() {
  document.getElementById('quickAddBtn')?.addEventListener('click', () => openModal());
  document.getElementById('addHabitBtn')?.addEventListener('click', () => openModal());
  document.getElementById('closeModal').addEventListener('click', closeModal);
  document.getElementById('cancelModal').addEventListener('click', closeModal);
  document.getElementById('saveHabit').addEventListener('click', saveHabit);

  document.getElementById('habitModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('habitModal')) closeModal();
  });

  // Emoji suggestions
  document.querySelectorAll('.emoji-suggestions span').forEach(span => {
    span.addEventListener('click', () => {
      document.getElementById('h-icon').value = span.dataset.emoji;
    });
  });

  // Color presets
  document.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      document.getElementById('h-color').value = dot.dataset.color;
      document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('selected'));
      dot.classList.add('selected');
    });
  });
}

function openModal(habitId = null) {
  editingHabitId = habitId;
  document.getElementById('modalTitle').textContent = habitId ? 'Edit Habit' : 'New Habit';

  if (habitId) {
    const h = habits.find(x => x._id === habitId);
    if (h) {
      document.getElementById('h-name').value = h.name;
      document.getElementById('h-category').value = h.category;
      document.getElementById('h-icon').value = h.icon;
      document.getElementById('h-color').value = h.color;
      document.getElementById('h-desc').value = h.description || '';
    }
  } else {
    document.getElementById('h-name').value = '';
    document.getElementById('h-category').value = 'fitness';
    document.getElementById('h-icon').value = '✨';
    document.getElementById('h-color').value = '#6366f1';
    document.getElementById('h-desc').value = '';
  }
  document.getElementById('habitModal').classList.add('open');
  setTimeout(() => document.getElementById('h-name').focus(), 100);
}

function closeModal() {
  document.getElementById('habitModal').classList.remove('open');
  editingHabitId = null;
}

async function saveHabit() {
  const name = document.getElementById('h-name').value.trim();
  if (!name) { showToast('Habit name is required', 'error'); return; }

  const data = {
    name,
    category: document.getElementById('h-category').value,
    icon: document.getElementById('h-icon').value || '✨',
    color: document.getElementById('h-color').value,
    description: document.getElementById('h-desc').value.trim()
  };

  try {
    if (editingHabitId) {
      await fetchJSON(`/api/habits/${editingHabitId}`, 'PUT', data);
      showToast('Habit updated!', 'success');
    } else {
      await fetchJSON('/api/habits', 'POST', data);
      showToast('Habit created!', 'success');
    }
    closeModal();
    habits = await fetchJSON('/api/habits');
    renderTodayHabits();
    if (document.getElementById('page-habits').classList.contains('active')) {
      renderHabitsGrid(document.querySelector('.filter-btn.active')?.dataset.cat || 'all');
    }
  } catch (e) {
    showToast('Error saving habit', 'error');
  }
}

// ========================
// HEALTH PAGE
// ========================
async function loadHealthPage() {
  const todayMetric = await fetchJSON('/api/health/today');
  if (todayMetric && todayMetric._id) {
    document.getElementById('m-weight').value = todayMetric.weight || '';
    document.getElementById('m-sleep').value = todayMetric.sleepHours || '';
    document.getElementById('m-steps').value = todayMetric.steps || '';
    document.getElementById('m-notes').value = todayMetric.notes || '';

    const water = todayMetric.waterIntake || 0;
    document.getElementById('m-water').value = water;
    document.getElementById('waterCount').textContent = water;

    if (todayMetric.mood) {
      document.getElementById('m-mood').value = todayMetric.mood;
      document.querySelectorAll('.mood-btn').forEach(btn => {
        btn.classList.toggle('selected', parseInt(btn.dataset.mood) === todayMetric.mood);
      });
    }
  }

  const summary = await fetchJSON('/api/health/summary');
  renderAvgCards(summary);
}

function setupHealthPage() {
  // Water counter
  document.getElementById('waterPlus').addEventListener('click', () => {
    let v = parseInt(document.getElementById('m-water').value || 0) + 1;
    document.getElementById('m-water').value = v;
    document.getElementById('waterCount').textContent = v;
  });
  document.getElementById('waterMinus').addEventListener('click', () => {
    let v = Math.max(0, parseInt(document.getElementById('m-water').value || 0) - 1);
    document.getElementById('m-water').value = v;
    document.getElementById('waterCount').textContent = v;
  });

  // Mood
  document.querySelectorAll('.mood-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      document.getElementById('m-mood').value = btn.dataset.mood;
    });
  });

  // Save
  document.getElementById('saveMetricsBtn').addEventListener('click', saveMetrics);
}

async function saveMetrics() {
  const data = {
    weight: parseFloat(document.getElementById('m-weight').value) || undefined,
    waterIntake: parseInt(document.getElementById('m-water').value) || 0,
    sleepHours: parseFloat(document.getElementById('m-sleep').value) || undefined,
    steps: parseInt(document.getElementById('m-steps').value) || undefined,
    mood: parseInt(document.getElementById('m-mood').value) || undefined,
    notes: document.getElementById('m-notes').value.trim()
  };

  try {
    await fetchJSON('/api/health', 'POST', data);
    showToast('✅ Health metrics saved!', 'success');
    const summary = await fetchJSON('/api/health/summary');
    renderAvgCards(summary);
  } catch (e) {
    showToast('Error saving metrics', 'error');
  }
}

function renderAvgCards(summary) {
  const cards = [
    { icon: '⚖️', val: summary.avgWeight ? summary.avgWeight + ' kg' : '—', key: 'Avg Weight' },
    { icon: '💧', val: summary.avgWater ? summary.avgWater + ' gl' : '—', key: 'Avg Water' },
    { icon: '😴', val: summary.avgSleep ? summary.avgSleep + ' hrs' : '—', key: 'Avg Sleep' },
    { icon: '😊', val: summary.avgMood ? '★'.repeat(Math.round(summary.avgMood)) : '—', key: 'Avg Mood' },
    { icon: '🚶', val: summary.avgSteps ? Number(summary.avgSteps).toLocaleString() : '—', key: 'Avg Steps' }
  ];
  document.getElementById('avgCards').innerHTML = cards.map(c => `
    <div class="avg-card">
      <div class="avg-icon">${c.icon}</div>
      <div class="avg-val">${c.val}</div>
      <div class="avg-key">${c.key}</div>
    </div>
  `).join('');
}

// ========================
// PROGRESS PAGE
// ========================
async function loadProgressPage() {
  habits = await fetchJSON('/api/habits');
  const container = document.getElementById('progressHabits');
  if (!habits.length) {
    container.innerHTML = `<div class="empty-state">No habits to show yet.</div>`;
    return;
  }
  container.innerHTML = '';

  for (const habit of habits) {
    const logs = await fetchJSON(`/api/logs?habitId=${habit._id}&startDate=${getLast30Start()}&endDate=${today}`);
    const completedDates = logs.filter(l => l.completed).map(l => l.date);
    const rate = Math.round((completedDates.length / 30) * 100);

    const card = document.createElement('div');
    card.className = 'progress-card';
    card.innerHTML = `
      <div class="progress-card-header">
        <div class="progress-name">${habit.icon || '✨'} ${habit.name}</div>
        <div class="progress-streak">🔥 ${habit.streak || 0} day streak</div>
      </div>
      <div class="progress-bar-wrap">
        <div class="progress-bar-fill" style="width:0%;background:linear-gradient(90deg,${habit.color || '#6366f1'},${habit.color || '#a855f7'})" data-target="${rate}"></div>
      </div>
      <div class="progress-meta">
        <span>${completedDates.length} / 30 days completed</span>
        <span>${rate}%</span>
      </div>
      <div class="calendar-dots" id="dots-${habit._id}"></div>
    `;
    container.appendChild(card);

    // Render calendar dots for last 30 days
    const dotsEl = card.querySelector(`#dots-${habit._id}`);
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      const dot = document.createElement('div');
      dot.className = 'cal-dot' + (completedDates.includes(ds) ? ' done' : '');
      dot.title = ds;
      dotsEl.appendChild(dot);
    }
  }

  // Animate progress bars
  setTimeout(() => {
    document.querySelectorAll('.progress-bar-fill').forEach(bar => {
      bar.style.width = bar.dataset.target + '%';
    });
  }, 100);
}

function getLast30Start() {
  const d = new Date();
  d.setDate(d.getDate() - 29);
  return d.toISOString().split('T')[0];
}

// ========================
// UTILITIES
// ========================
async function fetchJSON(url, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API + url, opts);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function postJSON(url, body) {
  return fetchJSON(url, 'POST', body);
}

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast ' + type + ' show';
  setTimeout(() => t.classList.remove('show'), 3000);
}
