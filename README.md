# 🔥 Streakboard — Habit Tracker with Heatmap

Track your daily habits with a beautiful GitHub-style contribution heatmap. See streaks, stats, and your progress over time.

![Streakboard](https://img.shields.io/badge/Made%20With-HTML%2FCSS%2FJS-blue?style=flat-square) ![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## ✨ Features

- **GitHub-Style Heatmap** — Visualize your habit completions over the past year
- **Multiple Habits** — Track as many habits as you want, each with custom color & emoji
- **Streak Tracking** — Current streak, longest streak, total completions, and completion rate
- **Filter by Habit** — Click a habit in the sidebar to see its individual heatmap & stats
- **One-Click Complete** — Check off today's habits with a single click
- **Import/Export** — Export your data as JSON and import it on another device
- **100% Client-Side** — All data stored in localStorage. No accounts, no servers
- **Dark Theme** — Easy on the eyes, beautiful by default

## 🚀 Getting Started

Open `index.html` in your browser. That's it!

The app comes with 3 demo habits and pre-filled data so you can see how it looks right away.

## 🛠️ Tech Stack

- **HTML5** + **CSS3** + **Vanilla JavaScript**
- Google Fonts (Inter, JetBrains Mono)
- No frameworks, no build step

## 📂 Data

All data is stored in your browser's `localStorage`. Use the **Export JSON** button to back up your data.

### Data Format

```json
{
  "habits": [
    { "id": "h1", "name": "Exercise", "color": "#22c55e", "icon": "💪" }
  ],
  "log": {
    "2026-06-01": { "h1": true }
  }
}
```

## 📄 License

MIT — free for personal and commercial use.
