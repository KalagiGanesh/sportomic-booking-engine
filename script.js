/* ═══════════════════════════════════════════════════════════
   SPORTOMIC ARENA BOOKING ENGINE — CORE LOGIC
   ═══════════════════════════════════════════════════════════
   Author:  Ganesh Kalagi
   Version: 2.0.0

   Physical Turf Layout (spatial overlap):
   ┌────────────────────────────────────────────────────────┐
   │                     PHYSICAL TURF                      │
   │  ┌──────────┬──────────┬──────────┐                   │
   │  │  5v5 T1  │  5v5 T2  │  5v5 T3  │                   │
   │  └──────────┴──────────┴──────────┘                   │
   │  ┌────────────────┬────────────────┐                   │
   │  │     7v7 T1     │     7v7 T2    │                   │
   │  └────────────────┴────────────────┘                   │
   └────────────────────────────────────────────────────────┘

   Overlap mapping:
   • 7v7 T1 covers 5v5 T1 + 5v5 T2 space
   • 7v7 T2 covers 5v5 T2 + 5v5 T3 space
   • 5v5 T2 sits in the overlap zone of both 7v7 courts

   Booking Rules Summary:
   • 1 × 5v5 booked  → 1 × 7v7 blocked
   • 2 × 5v5 booked  → Both 7v7 blocked
   • 1 × 7v7 booked  → 2 × overlapping 5v5 blocked
   • 2 × 7v7 booked  → All 5v5 blocked
   ═══════════════════════════════════════════════════════════ */

// ────────────────────────────────────────────────────────
//  SECTION: Court Data Model
//  Each court object contains: id, display name, type
//  (7v7 or 5v5), format description, and live status.
// ────────────────────────────────────────────────────────
const COURTS = [
  { id: '7v7-T1', name: 'T1', type: '7v7', format: 'Large Court (7v7)', status: 'available' },
  { id: '7v7-T2', name: 'T2', type: '7v7', format: 'Large Court (7v7)', status: 'available' },
  { id: '5v5-T1', name: 'T1', type: '5v5', format: 'Small Court (5v5)', status: 'available' },
  { id: '5v5-T2', name: 'T2', type: '5v5', format: 'Small Court (5v5)', status: 'available' },
  { id: '5v5-T3', name: 'T3', type: '5v5', format: 'Small Court (5v5)', status: 'available' },
];

// ────────────────────────────────────────────────────────
//  SECTION: Spatial Overlap Mapping
//  Defines which courts share physical ground space.
//  Key: court id → Value: array of overlapping court ids.
//  Used by the availability engine to determine blocking.
// ────────────────────────────────────────────────────────
const OVERLAP_MAP = {
  '7v7-T1': ['5v5-T1', '5v5-T2'],   // 7v7 T1 covers 5v5 T1+T2 space
  '7v7-T2': ['5v5-T2', '5v5-T3'],   // 7v7 T2 covers 5v5 T2+T3 space
  '5v5-T1': ['7v7-T1'],              // 5v5 T1 only in 7v7 T1 space
  '5v5-T2': ['7v7-T1', '7v7-T2'],   // 5v5 T2 in BOTH 7v7 spaces (middle zone)
  '5v5-T3': ['7v7-T2'],              // 5v5 T3 only in 7v7 T2 space
};

// ────────────────────────────────────────────────────────
//  SECTION: Booking History Log
//  Stores chronological actions (book/reset) with timestamps.
//  Displayed in the Booking History panel.
// ────────────────────────────────────────────────────────
let bookingHistory = [];

// ────────────────────────────────────────────────────────
//  SECTION: localStorage Persistence
//  Court states, history, and theme preference are saved
//  to localStorage so the app survives page reloads.
// ────────────────────────────────────────────────────────
const STORAGE_KEY = 'sportomic_booking_state';
const HISTORY_KEY = 'sportomic_booking_history';
const THEME_KEY   = 'sportomic_theme';

function saveState() {
  const state = COURTS.map(c => ({ id: c.id, status: c.status }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  localStorage.setItem(HISTORY_KEY, JSON.stringify(bookingHistory));
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved)) {
      saved.forEach(s => {
        const court = COURTS.find(c => c.id === s.id);
        if (court) court.status = s.status;
      });
      // Re-derive availability from loaded bookings
      recalculateAvailability();
    }
    const savedHistory = JSON.parse(localStorage.getItem(HISTORY_KEY));
    if (savedHistory && Array.isArray(savedHistory)) {
      bookingHistory = savedHistory;
    }
  } catch (e) {
    console.warn('Failed to load saved state:', e);
  }
}

// ────────────────────────────────────────────────────────
//  SECTION: Theme Management (Dark / Light Mode)
//  Reads/writes theme preference to localStorage and
//  toggles the data-theme attribute on <html>.
// ────────────────────────────────────────────────────────
function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(THEME_KEY, next);
}

// ────────────────────────────────────────────────────────
//  SECTION: Utility Helpers
// ────────────────────────────────────────────────────────
function getCourt(id) {
  return COURTS.find(c => c.id === id);
}

// ── Core: Count Booked Courts by Type ────────────────────
function countBooked(type) {
  return COURTS.filter(c => c.type === type && c.status === 'booked');
}

// ────────────────────────────────────────────────────────
//  SECTION: Availability Engine (Core Logic)
//  This is the heart of the booking system. It derives
//  "blocked" states from "booked" states using spatial
//  overlap rules. Called after every book/reset action.
//
//  Algorithm:
//  1. Reset all non-booked courts to "available"
//  2. Block 5v5 courts based on 7v7 bookings
//  3. Block 7v7 courts based on 5v5 bookings
// ────────────────────────────────────────────────────────
function recalculateAvailability() {
  // Step 1: Reset all non-booked courts to "available"
  COURTS.forEach(c => {
    if (c.status !== 'booked') c.status = 'available';
  });

  const booked7v7 = countBooked('7v7');
  const booked5v5 = countBooked('5v5');
  const n7 = booked7v7.length;
  const n5 = booked5v5.length;

  // Step 2: Block 5v5 courts based on 7v7 bookings
  // Rule: 1 × 7v7 booked → 2 overlapping 5v5 blocked
  // Rule: 2 × 7v7 booked → ALL 5v5 blocked
  if (n7 === 1) {
    const bookedId = booked7v7[0].id;
    const overlapping = OVERLAP_MAP[bookedId] || [];
    overlapping.forEach(ovId => {
      const c = getCourt(ovId);
      if (c && c.status === 'available') c.status = 'blocked';
    });
  } else if (n7 >= 2) {
    COURTS.filter(c => c.type === '5v5' && c.status === 'available').forEach(c => {
      c.status = 'blocked';
    });
  }

  // Step 3: Block 7v7 courts based on 5v5 bookings
  // Rule: 1 × 5v5 booked → 1 overlapping 7v7 blocked
  // Rule: 2+ × 5v5 booked → BOTH 7v7 blocked
  if (n5 === 1) {
    const bookedId = booked5v5[0].id;
    const overlapping7v7 = (OVERLAP_MAP[bookedId] || []).filter(id => id.startsWith('7v7'));
    // Block the first available overlapping 7v7 court
    for (const ovId of overlapping7v7) {
      const c = getCourt(ovId);
      if (c && c.status === 'available') {
        c.status = 'blocked';
        break;
      }
    }
  } else if (n5 >= 2) {
    COURTS.filter(c => c.type === '7v7' && c.status === 'available').forEach(c => {
      c.status = 'blocked';
    });
  }
}

// ────────────────────────────────────────────────────────
//  SECTION: Booking Actions
//  bookCourt() — validates and applies a court booking
//  resetAll()  — clears all bookings and resets courts
// ────────────────────────────────────────────────────────
function bookCourt(courtId) {
  const court = getCourt(courtId);
  if (!court) return;

  // Guard: can't book if already booked
  if (court.status === 'booked') {
    showToast(`${court.type} ${court.name} is already booked.`, 'error');
    return;
  }

  // Guard: can't book if blocked
  if (court.status === 'blocked') {
    showToast(`${court.type} ${court.name} is blocked by an overlapping booking.`, 'error');
    return;
  }

  // Apply booking
  court.status = 'booked';

  // Add to history
  addHistoryEntry(`Booked ${court.type} ${court.name}`, 'book');

  // Recalculate blocked courts
  recalculateAvailability();

  // Show toast
  showToast(`${court.type} ${court.name} booked successfully!`, 'book');

  // Save and re-render
  saveState();
  renderAll();
}

// ── Core: Reset All Bookings ─────────────────────────────
function resetAll() {
  COURTS.forEach(c => { c.status = 'available'; });
  addHistoryEntry('All bookings reset', 'reset');
  recalculateAvailability();
  showToast('All bookings have been reset.', 'reset');
  saveState();
  renderAll();
}

// ────────────────────────────────────────────────────────
//  SECTION: History Management
//  Adds timestamped entries to the booking history log.
//  Each entry includes action text, type, and formatted time.
// ────────────────────────────────────────────────────────
function addHistoryEntry(text, type) {
  const now = new Date();
  const timestamp = now.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
  });
  bookingHistory.unshift({ text, type, timestamp });
  if (bookingHistory.length > 50) bookingHistory.pop(); // keep last 50
}

// ────────────────────────────────────────────────────────
//  SECTION: Toast Notification System
//  Displays animated, auto-dismissing toast messages
//  for booking confirmations, resets, and errors.
// ────────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span>${type === 'book' ? '✓' : type === 'reset' ? '↺' : type === 'error' ? '⚠' : 'ℹ'}</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ────────────────────────────────────────────────────────
//  SECTION: DOM Rendering Functions
//  Each function updates a specific UI section from the
//  current court state. renderAll() orchestrates all.
// ────────────────────────────────────────────────────────

// Build a single court card HTML
function renderCourtCard(court) {
  const statusClass = `status-${court.status}`;
  const badgeClass = `badge-${court.status}`;
  const statusLabel = court.status.charAt(0).toUpperCase() + court.status.slice(1);
  const isBookable = court.status === 'available';

  return `
    <div class="court-card ${statusClass}" data-id="${court.id}">
      <div class="court-info">
        <span class="court-name">${court.type} ${court.name}</span>
        <span class="court-format">${court.format}</span>
      </div>
      <span class="court-status-badge ${badgeClass}">
        <span class="badge-dot"></span>
        ${statusLabel}
      </span>
      <div class="court-actions">
        <button
          class="btn-book"
          onclick="bookCourt('${court.id}')"
          ${!isBookable ? 'disabled' : ''}
        >
          ${court.status === 'booked' ? 'Booked' : court.status === 'blocked' ? 'Blocked' : 'Book'}
        </button>
      </div>
    </div>
  `;
}

// Render all court cards into the DOM
function renderCourts() {
  const courts7v7 = COURTS.filter(c => c.type === '7v7');
  const courts5v5 = COURTS.filter(c => c.type === '5v5');

  document.getElementById('courts7v7').innerHTML = courts7v7.map(renderCourtCard).join('');
  document.getElementById('courts5v5').innerHTML = courts5v5.map(renderCourtCard).join('');
}

// Update statistics bar
function renderStats() {
  const available = COURTS.filter(c => c.status === 'available').length;
  const booked    = COURTS.filter(c => c.status === 'booked').length;
  const blocked   = COURTS.filter(c => c.status === 'blocked').length;

  document.getElementById('statAvailable').textContent = available;
  document.getElementById('statBooked').textContent    = booked;
  document.getElementById('statBlocked').textContent   = blocked;
  document.getElementById('statTotal').textContent     = COURTS.length;
}

// Update occupancy visualization
function renderOccupancy() {
  const zones = COURTS.map(c => {
    const zoneClass = `zone-${c.status}`;
    return `<div class="turf-zone ${zoneClass}">${c.type} ${c.name}<br><small>${c.status}</small></div>`;
  });
  document.getElementById('turfZones').innerHTML = zones.join('');

  const bookedCount  = COURTS.filter(c => c.status === 'booked').length;
  const blockedCount = COURTS.filter(c => c.status === 'blocked').length;
  const usedCount    = bookedCount + blockedCount;
  const pct          = Math.round((usedCount / COURTS.length) * 100);

  document.getElementById('occupancyFill').style.width = pct + '%';
  document.getElementById('occupancyPercent').textContent = pct + '%';
}

// Update booking summary panel
function renderSummary() {
  const el = document.getElementById('bookingSummary');
  const booked = COURTS.filter(c => c.status === 'booked');

  if (booked.length === 0) {
    el.innerHTML = `
      <div class="empty-state">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <p>No bookings yet. Click a court's <strong>Book</strong> button to get started.</p>
      </div>`;
    return;
  }

  const items = booked.map(c => `
    <div class="summary-item">
      <span class="summary-item-name">${c.type} ${c.name}</span>
      <span class="court-status-badge badge-booked">
        <span class="badge-dot"></span>
        Booked
      </span>
    </div>
  `);

  // Also show blocked courts for context
  const blocked = COURTS.filter(c => c.status === 'blocked');
  const blockedItems = blocked.map(c => `
    <div class="summary-item">
      <span class="summary-item-name">${c.type} ${c.name}</span>
      <span class="court-status-badge badge-blocked">
        <span class="badge-dot"></span>
        Blocked
      </span>
    </div>
  `);

  el.innerHTML = `<div class="summary-list">${items.join('')}${blockedItems.join('')}</div>`;
}

// Update booking history panel
function renderHistory() {
  const el = document.getElementById('bookingHistory');

  if (bookingHistory.length === 0) {
    el.innerHTML = `
      <div class="empty-state">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.4">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
        <p>Booking actions will appear here with timestamps.</p>
      </div>`;
    return;
  }

  const items = bookingHistory.map(h => `
    <div class="history-item">
      <span class="history-dot action-${h.type}"></span>
      <span class="history-text">${h.text}</span>
      <span class="history-time">${h.timestamp}</span>
    </div>
  `);

  el.innerHTML = `<div class="history-list">${items.join('')}</div>`;
}

// Master render function
function renderAll() {
  renderCourts();
  renderStats();
  renderOccupancy();
  renderSummary();
  renderHistory();
}

// ────────────────────────────────────────────────────────
//  SECTION: Application Initialization
//  Runs on DOMContentLoaded — loads persisted state,
//  applies theme, renders UI, and binds event listeners.
// ────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  loadState();
  renderAll();

  // Bind event listeners
  document.getElementById('resetBtn').addEventListener('click', resetAll);
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);

  // Set dynamic footer year
  const yearEl = document.getElementById('footerYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
