// ===== STATE =====
const STORAGE_KEY = 'streakboard-data';

let state = {
    habits: [],
    log: {} // { 'YYYY-MM-DD': { habitId: true/false } }
};

let activeHabitId = null; // null = show all
let editingHabitId = null;

// ===== UTILITIES =====
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function dateKey(date) {
    return date.toISOString().split('T')[0];
}

function today() {
    return dateKey(new Date());
}

function daysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d;
}

function formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

// ===== PERSISTENCE =====
function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        state = JSON.parse(stored);
    } else {
        // Default habits
        state = {
            habits: [
                { id: 'h1', name: 'Exercise', color: '#22c55e', icon: '💪' },
                { id: 'h2', name: 'Read 30 mins', color: '#3b82f6', icon: '📚' },
                { id: 'h3', name: 'Meditate', color: '#a855f7', icon: '🧘' },
            ],
            log: {}
        };
        // Pre-fill some demo data
        for (let i = 1; i <= 60; i++) {
            const dk = dateKey(daysAgo(i));
            state.log[dk] = {};
            state.habits.forEach(h => {
                // Random completion for demo
                if (Math.random() > 0.35) {
                    state.log[dk][h.id] = true;
                }
            });
        }
        saveState();
    }
}

// ===== DOM REFS =====
const habitList = document.getElementById('habit-list');
const btnAddHabit = document.getElementById('btn-add-habit');
const habitModal = document.getElementById('habit-modal');
const modalTitle = document.getElementById('modal-title');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelHabit = document.getElementById('btn-cancel-habit');
const btnSaveHabit = document.getElementById('btn-save-habit');
const habitNameInput = document.getElementById('habit-name-input');
const habitIconInput = document.getElementById('habit-icon-input');
const colorPicker = document.getElementById('color-picker');
const todayHabits = document.getElementById('today-habits');
const todayDate = document.getElementById('today-date');
const heatmapGrid = document.getElementById('heatmap-grid');
const heatmapMonths = document.getElementById('heatmap-months');
const heatmapTitle = document.getElementById('heatmap-title');
const currentStreak = document.getElementById('current-streak');
const longestStreak = document.getElementById('longest-streak');
const totalCompletions = document.getElementById('total-completions');
const completionRate = document.getElementById('completion-rate');
const btnExportData = document.getElementById('btn-export-data');
const btnImportData = document.getElementById('btn-import-data');
const importInput = document.getElementById('import-input');
const toastEl = document.getElementById('toast');

// ===== RENDER SIDEBAR =====
function renderHabitList() {
    habitList.innerHTML = '';

    // "All" option
    const allItem = document.createElement('div');
    allItem.className = `habit-item ${activeHabitId === null ? 'active' : ''}`;
    allItem.innerHTML = `
        <span class="habit-dot" style="background: linear-gradient(135deg, #22c55e, #3b82f6)"></span>
        <span class="habit-label">All Habits</span>
    `;
    allItem.addEventListener('click', () => {
        activeHabitId = null;
        renderAll();
    });
    habitList.appendChild(allItem);

    state.habits.forEach(habit => {
        const item = document.createElement('div');
        item.className = `habit-item ${activeHabitId === habit.id ? 'active' : ''}`;
        item.innerHTML = `
            <span class="habit-dot" style="background: ${habit.color}"></span>
            <span class="habit-icon">${habit.icon || ''}</span>
            <span class="habit-label">${habit.name}</span>
            <button class="habit-delete" title="Delete habit" data-id="${habit.id}">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/><path fill-rule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4L4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/></svg>
            </button>
        `;
        item.addEventListener('click', (e) => {
            if (e.target.closest('.habit-delete')) return;
            activeHabitId = habit.id;
            renderAll();
        });
        habitList.appendChild(item);
    });

    // Delete handlers
    document.querySelectorAll('.habit-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.dataset.id;
            if (confirm('Delete this habit? History will be preserved.')) {
                state.habits = state.habits.filter(h => h.id !== id);
                if (activeHabitId === id) activeHabitId = null;
                saveState();
                renderAll();
            }
        });
    });
}

// ===== RENDER TODAY =====
function renderToday() {
    const t = today();
    todayDate.textContent = formatDate(t);

    const habits = activeHabitId
        ? state.habits.filter(h => h.id === activeHabitId)
        : state.habits;

    if (habits.length === 0) {
        todayHabits.innerHTML = `
            <div class="empty-state">
                <span style="font-size:36px">🎯</span>
                <p>Add a habit to start tracking</p>
            </div>
        `;
        return;
    }

    todayHabits.innerHTML = habits.map(h => {
        const done = state.log[t]?.[h.id] || false;
        const streak = getStreak(h.id);
        return `
            <div class="today-habit ${done ? 'completed' : ''}" data-habit-id="${h.id}">
                <div class="today-checkbox" style="border-color: ${done ? h.color : ''}; background: ${done ? h.color : 'transparent'}">
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="white"><path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/></svg>
                </div>
                <span class="today-habit-icon">${h.icon}</span>
                <span class="today-habit-name">${h.name}</span>
                <span class="today-streak">${streak > 0 ? `🔥 ${streak}` : ''}</span>
            </div>
        `;
    }).join('');

    // Toggle completion
    todayHabits.querySelectorAll('.today-habit').forEach(el => {
        el.addEventListener('click', () => {
            const hid = el.dataset.habitId;
            if (!state.log[t]) state.log[t] = {};
            state.log[t][hid] = !state.log[t][hid];
            saveState();
            renderAll();
        });
    });
}

// ===== STATS =====
function getStreak(habitId) {
    let count = 0;
    for (let i = 0; i < 365; i++) {
        const dk = dateKey(daysAgo(i));
        if (state.log[dk]?.[habitId]) {
            count++;
        } else {
            break;
        }
    }
    return count;
}

function getLongestStreak(habitId) {
    let max = 0, current = 0;
    for (let i = 365; i >= 0; i--) {
        const dk = dateKey(daysAgo(i));
        if (state.log[dk]?.[habitId]) {
            current++;
            if (current > max) max = current;
        } else {
            current = 0;
        }
    }
    return max;
}

function renderStats() {
    const habits = activeHabitId
        ? state.habits.filter(h => h.id === activeHabitId)
        : state.habits;

    if (habits.length === 0) {
        currentStreak.textContent = '0';
        longestStreak.textContent = '0';
        totalCompletions.textContent = '0';
        completionRate.textContent = '0%';
        return;
    }

    // Current streak — for "all", it's the min streak
    const streaks = habits.map(h => getStreak(h.id));
    const curStreak = activeHabitId ? streaks[0] : Math.min(...streaks);

    const longestStreaks = habits.map(h => getLongestStreak(h.id));
    const lonStreak = Math.max(...longestStreaks);

    // Total completions
    let total = 0;
    for (const dk of Object.keys(state.log)) {
        habits.forEach(h => { if (state.log[dk]?.[h.id]) total++; });
    }

    // Completion rate (last 30 days)
    let possible = 0, done = 0;
    for (let i = 0; i < 30; i++) {
        const dk = dateKey(daysAgo(i));
        habits.forEach(h => {
            possible++;
            if (state.log[dk]?.[h.id]) done++;
        });
    }
    const rate = possible > 0 ? Math.round((done / possible) * 100) : 0;

    currentStreak.textContent = curStreak;
    longestStreak.textContent = lonStreak;
    totalCompletions.textContent = total;
    completionRate.textContent = `${rate}%`;
}

// ===== HEATMAP =====
function getHabitColor() {
    if (activeHabitId) {
        const h = state.habits.find(h => h.id === activeHabitId);
        return h ? h.color : '#22c55e';
    }
    return '#22c55e';
}

function getColorLevels(baseColor) {
    // Generate 4 levels from the base color
    const hex = baseColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return [
        `rgba(${r}, ${g}, ${b}, 0.15)`,
        `rgba(${r}, ${g}, ${b}, 0.35)`,
        `rgba(${r}, ${g}, ${b}, 0.6)`,
        `rgba(${r}, ${g}, ${b}, 1)`,
    ];
}

function renderHeatmap() {
    const weeks = 52;
    const totalDays = weeks * 7;
    const baseColor = getHabitColor();
    const levels = getColorLevels(baseColor);
    const habits = activeHabitId
        ? state.habits.filter(h => h.id === activeHabitId)
        : state.habits;

    // Update legend
    const legendBoxes = document.querySelectorAll('.legend-box');
    legendBoxes[0].style.background = 'var(--bg-hover)';
    levels.forEach((c, i) => { legendBoxes[i + 1].style.background = c; });

    // Update title
    if (activeHabitId) {
        const habit = state.habits.find(h => h.id === activeHabitId);
        heatmapTitle.textContent = habit ? `${habit.icon} ${habit.name}` : 'Activity Heatmap';
    } else {
        heatmapTitle.textContent = 'Activity Heatmap';
    }

    // Build grid
    heatmapGrid.innerHTML = '';

    const todayDate = new Date();
    const dayOfWeek = todayDate.getDay(); // 0=Sun

    // Start from (weeks * 7 - 1 + remaining days) ago
    const startOffset = (weeks - 1) * 7 + dayOfWeek;

    // Build month labels
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    heatmapMonths.innerHTML = '';
    let lastMonth = -1;

    for (let w = 0; w < weeks; w++) {
        const weekEl = document.createElement('div');
        weekEl.className = 'heatmap-week';

        for (let d = 0; d < 7; d++) {
            const offset = startOffset - (w * 7 + d);
            if (offset < 0) {
                const empty = document.createElement('div');
                empty.className = 'heatmap-cell';
                empty.style.visibility = 'hidden';
                weekEl.appendChild(empty);
                continue;
            }

            const cellDate = daysAgo(startOffset - w * 7 - d);
            const dk = dateKey(cellDate);

            // Count completions for this day
            let completions = 0;
            let possibleCount = habits.length;
            habits.forEach(h => {
                if (state.log[dk]?.[h.id]) completions++;
            });

            // Calculate level (0-4)
            let level = 0;
            if (possibleCount > 0 && completions > 0) {
                const ratio = completions / possibleCount;
                if (ratio <= 0.25) level = 1;
                else if (ratio <= 0.5) level = 2;
                else if (ratio <= 0.75) level = 3;
                else level = 4;
            }

            const cell = document.createElement('div');
            cell.className = 'heatmap-cell';
            cell.dataset.level = level;
            cell.style.background = level === 0 ? '' : levels[level - 1];
            cell.title = `${formatDate(dk)}: ${completions}/${possibleCount} completed`;

            // Click to toggle today's completion (only for today)
            if (dk === today() && activeHabitId) {
                cell.addEventListener('click', () => {
                    if (!state.log[dk]) state.log[dk] = {};
                    state.log[dk][activeHabitId] = !state.log[dk][activeHabitId];
                    saveState();
                    renderAll();
                });
            }

            weekEl.appendChild(cell);

            // Track month labels
            if (d === 0) {
                const month = cellDate.getMonth();
                if (month !== lastMonth) {
                    const span = document.createElement('span');
                    span.textContent = monthNames[month];
                    span.style.width = '42px';
                    span.style.flexShrink = '0';
                    heatmapMonths.appendChild(span);
                    lastMonth = month;
                } else {
                    const span = document.createElement('span');
                    span.style.width = '16px';
                    span.style.flexShrink = '0';
                    heatmapMonths.appendChild(span);
                }
            }
        }

        heatmapGrid.appendChild(weekEl);
    }
}

// ===== MODAL =====
let selectedColor = '#22c55e';

function openModal(editing = false) {
    editingHabitId = editing ? activeHabitId : null;
    modalTitle.textContent = editing ? 'Edit Habit' : 'Add New Habit';

    if (editing && editingHabitId) {
        const habit = state.habits.find(h => h.id === editingHabitId);
        habitNameInput.value = habit.name;
        habitIconInput.value = habit.icon;
        selectedColor = habit.color;
    } else {
        habitNameInput.value = '';
        habitIconInput.value = '💪';
        selectedColor = '#22c55e';
    }

    updateColorSelection();
    habitModal.classList.remove('hidden');
    setTimeout(() => habitNameInput.focus(), 100);
}

function closeModal() {
    habitModal.classList.add('hidden');
    editingHabitId = null;
}

function updateColorSelection() {
    document.querySelectorAll('.color-option').forEach(opt => {
        opt.classList.toggle('selected', opt.dataset.color === selectedColor);
    });
}

colorPicker.addEventListener('click', (e) => {
    const opt = e.target.closest('.color-option');
    if (!opt) return;
    selectedColor = opt.dataset.color;
    updateColorSelection();
});

btnSaveHabit.addEventListener('click', () => {
    const name = habitNameInput.value.trim();
    if (!name) { habitNameInput.focus(); return; }
    const icon = habitIconInput.value.trim() || '✅';

    if (editingHabitId) {
        const idx = state.habits.findIndex(h => h.id === editingHabitId);
        if (idx !== -1) {
            state.habits[idx] = { ...state.habits[idx], name, color: selectedColor, icon };
        }
    } else {
        state.habits.push({ id: generateId(), name, color: selectedColor, icon });
    }

    saveState();
    closeModal();
    renderAll();
});

btnAddHabit.addEventListener('click', () => openModal(false));
btnCloseModal.addEventListener('click', closeModal);
btnCancelHabit.addEventListener('click', closeModal);
habitModal.addEventListener('click', (e) => { if (e.target === habitModal) closeModal(); });

habitNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') btnSaveHabit.click();
});

// ===== EXPORT / IMPORT =====
btnExportData.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'streakboard-data.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported!');
});

btnImportData.addEventListener('click', () => importInput.click());
importInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
        try {
            const data = JSON.parse(evt.target.result);
            if (data.habits && data.log) {
                state = data;
                saveState();
                renderAll();
                showToast('Data imported!');
            } else {
                showToast('Invalid file format');
            }
        } catch {
            showToast('Failed to parse file');
        }
    };
    reader.readAsText(file);
    importInput.value = '';
});

// ===== TOAST =====
function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    toastEl.classList.add('show');
    setTimeout(() => {
        toastEl.classList.remove('show');
        setTimeout(() => toastEl.classList.add('hidden'), 300);
    }, 1800);
}

// ===== RENDER ALL =====
function renderAll() {
    renderHabitList();
    renderToday();
    renderStats();
    renderHeatmap();
}

// ===== INIT =====
loadState();
renderAll();
