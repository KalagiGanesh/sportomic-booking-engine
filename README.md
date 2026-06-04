# ⚽ Sportomic Arena Booking Engine

> A modern, production-quality turf booking availability engine with real-time overlap-aware court scheduling.

![Status](https://img.shields.io/badge/status-production--ready-success)
![Tech](https://img.shields.io/badge/stack-HTML%20%7C%20CSS%20%7C%20JS-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Author](https://img.shields.io/badge/author-Ganesh%20Kalagi-indigo)

---

## 📋 Overview

**Sportomic Arena Booking Engine** is a front-end web application that simulates a real-world multi-format turf booking system. A single physical ground can be configured as either **2 large 7v7 courts** or **3 smaller 5v5 courts**, and the booking engine dynamically manages overlapping court availability using spatial mapping logic.

Built entirely with **HTML, CSS, and Vanilla JavaScript** — no frameworks, no backend, no database.

---

## 🎯 Problem Statement

Multi-format sports arenas face a unique scheduling challenge: the same physical turf must accommodate different court configurations. When courts of different sizes share physical space, booking one court must automatically block overlapping courts to prevent double-booking conflicts.

This application solves that problem with a **deterministic availability engine** that:

- Tracks court bookings in real time
- Calculates spatial overlaps between court configurations
- Blocks conflicting courts automatically
- Prevents invalid booking states
- Maintains state consistency across all interactions

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🌗 Dark / Light Mode | Theme toggle with `localStorage` persistence |
| 📊 Real-time Statistics | Live counts for Available, Booked, Blocked, Total courts |
| 🗺 Occupancy Visualization | Animated turf diagram + occupancy rate progress bar |
| 🔔 Toast Notifications | Animated feedback for bookings, resets, and errors |
| 📜 Booking History | Timestamped activity log with scrollable panel |
| 💾 State Persistence | Court states & history survive page reloads via `localStorage` |
| 🛡 Edge Case Handling | Duplicate prevention, blocked court guards, reset consistency |
| 📱 Responsive Design | Optimized for mobile, tablet, and desktop screens |
| 🎨 Modern UI | Glassmorphism, gradients, smooth animations, rounded cards |
| ⚡ Zero Dependencies | Pure HTML/CSS/JS — no build tools or frameworks required |

---

## 🔀 Booking Logic Explanation

### Physical Turf Layout

```
PHYSICAL TURF GROUND
┌──────────────────────────────────────────┐
│  ┌──────────┬──────────┬──────────┐     │
│  │  5v5 T1  │  5v5 T2  │  5v5 T3  │     │  ← 3 small courts
│  └──────────┴──────────┴──────────┘     │
│  ┌────────────────┬────────────────┐     │
│  │     7v7 T1     │     7v7 T2    │     │  ← 2 large courts
│  └────────────────┴────────────────┘     │
└──────────────────────────────────────────┘
```

### Spatial Overlap Mapping

| Court | Physically Overlaps With | Reason |
|-------|-------------------------|--------|
| **7v7 T1** | 5v5 T1, 5v5 T2 | Large court covers left + middle zones |
| **7v7 T2** | 5v5 T2, 5v5 T3 | Large court covers middle + right zones |
| **5v5 T1** | 7v7 T1 | Small court is inside left large court area |
| **5v5 T2** | 7v7 T1, 7v7 T2 | Middle small court overlaps **both** large courts |
| **5v5 T3** | 7v7 T2 | Small court is inside right large court area |

### Overlap Rules

| # | Scenario | Effect |
|---|----------|--------|
| 1 | **1 × 5v5** court booked | 1 × 7v7 court blocked; remaining 2 × 5v5 + 1 × 7v7 available |
| 2 | **2 × 5v5** courts booked | Both 7v7 courts blocked; remaining 1 × 5v5 available |
| 3 | **1 × 7v7** court booked | 2 overlapping 5v5 courts blocked; remaining 1 × 5v5 + 1 × 7v7 available |
| 4 | **2 × 7v7** courts booked | All 5v5 courts blocked; no additional arenas available |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Structure** | HTML5 (semantic markup, SVG icons) |
| **Styling** | CSS3 (custom properties, glassmorphism, keyframe animations, responsive grids) |
| **Logic** | Vanilla JavaScript (ES6+, modular architecture, JSDoc-style comments) |
| **Persistence** | Browser `localStorage` API |
| **Typography** | Google Fonts — Inter (300–900 weights) |

**No frameworks, libraries, bundlers, or backend services are used.**

---

## 📁 Folder Structure

```
Sportomic Arena Booking Engine/
├── screenshots/
│   └── README.md          # Screenshot placement guide
├── index.html             # Main HTML structure (navbar, courts, panels, footer)
├── style.css              # Complete stylesheet (dark/light themes, animations)
├── script.js              # Booking engine, overlap logic, rendering, persistence
└── README.md              # This file
```

---

## 🚀 How to Run Locally

### Option 1 — Open Directly
Double-click `index.html` in any modern browser (Chrome, Firefox, Edge, Safari).

### Option 2 — Local Server (Recommended)

```bash
# Python 3
python -m http.server 8000

# Node.js
npx serve .

# VS Code: Install "Live Server" extension → click "Go Live"
```

Then open: **http://localhost:8000**

---

## 📖 Usage Instructions

1. **Book a court** — Click the **Book** button on any court showing "Available" status.
2. **Observe overlap effects** — Watch how related courts automatically become "Blocked".
3. **Check statistics** — The stats bar updates in real time with current availability counts.
4. **View occupancy** — The arena visualization shows which zones are booked/blocked/available.
5. **Review history** — The booking history panel logs every action with a timestamp.
6. **Reset** — Click **Reset All Bookings** to clear all bookings and restore full availability.
7. **Toggle theme** — Click the sun/moon icon in the navbar to switch between dark and light modes.

---

## 🧪 Test Cases

| # | Action | 7v7 T1 | 7v7 T2 | 5v5 T1 | 5v5 T2 | 5v5 T3 |
|---|--------|--------|--------|--------|--------|--------|
| 1 | Book 5v5 T1 | 🔴 Blocked | 🟢 Available | 🟣 Booked | 🟢 Available | 🟢 Available |
| 2 | Book 5v5 T1 + T2 | 🔴 Blocked | 🔴 Blocked | 🟣 Booked | 🟣 Booked | 🟢 Available |
| 3 | Book 7v7 T1 | 🟣 Booked | 🟢 Available | 🔴 Blocked | 🔴 Blocked | 🟢 Available |
| 4 | Book 7v7 T1 + T2 | 🟣 Booked | 🟣 Booked | 🔴 Blocked | 🔴 Blocked | 🔴 Blocked |
| 5 | Book 5v5 T1 + 7v7 T2 | 🔴 Blocked | 🟣 Booked | 🟣 Booked | 🔴 Blocked | 🔴 Blocked |
| 6 | Reset All | 🟢 Available | 🟢 Available | 🟢 Available | 🟢 Available | 🟢 Available |

### Expected Behavior Summary

| Scenario | Expected Result |
|----------|----------------|
| 1 small court booked | 1 large court blocked |
| 2 small courts booked | Both large courts blocked |
| 1 large court booked | 2 small courts blocked |
| 2 large courts booked | All small courts blocked |
| Reset clicked | All courts become available |

---

## 🛡 Edge Cases Handled

| Edge Case | Handling |
|-----------|----------|
| **Duplicate booking** | Rejected with error toast; state unchanged |
| **Blocked court booking** | Button disabled; click shows informative error toast |
| **Dynamic recalculation** | Full availability matrix recalculated after every action |
| **Reset consistency** | All 5 courts restored to "Available"; stats, visuals, and history updated |
| **Overlap conflicts** | Mixed bookings resolved via spatial mapping; booked states never overwritten by blocked |
| **localStorage corruption** | `try-catch` fallback ensures graceful degradation to default state |
| **Rapid interactions** | Synchronous state updates prevent race conditions |
| **Page reload recovery** | Court states and history restored from `localStorage` |

---

## 📸 Screenshots

Place screenshots in the `/screenshots` folder:

| Filename | Description |
|----------|-------------|
| `dashboard.png` | Main dashboard with all courts available |
| `booking-example.png` | Active booking showing booked/blocked/available states |
| `mobile-view.png` | Responsive mobile layout |
| `edge-cases.png` | Mixed booking edge case demonstration |

The application automatically displays these images in the **Project Screenshots** section when present.

---

## 🔮 Future Improvements

- [ ] Backend API integration for real booking persistence
- [ ] User authentication and role-based access (admin vs. user)
- [ ] Time-slot-based booking with calendar picker
- [ ] Email/SMS booking confirmations
- [ ] Multi-turf support (manage several grounds simultaneously)
- [ ] Payment gateway integration
- [ ] Admin analytics dashboard with usage charts
- [ ] Progressive Web App (PWA) with offline support
- [ ] Unit test suite with comprehensive coverage
- [ ] CI/CD pipeline with automated testing

---

## 👤 Author

**Ganesh Kalagi**

- 🐙 GitHub: [github.com/](https://github.com/)
- 💼 LinkedIn: [linkedin.com/in/](https://linkedin.com/in/)

---

## 📄 License

This project is open source and available under the [MIT License](https://opensource.org/licenses/MIT).

---

<div align="center">
  <sub>Built with ❤️ using HTML, CSS & Vanilla JavaScript — No frameworks harmed in the process.</sub>
</div>
