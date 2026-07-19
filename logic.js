// logic.js
// Pure functions only. Nothing in this file touches the DOM, so every
// function here can be unit tested directly under Node (see app.test.js)
// and reused unchanged in the browser.

/**
 * Escape a string for safe insertion into HTML.
 * Prevents stored/reflected XSS when user-typed text is rendered.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Trim, cap length, and escape a raw chat message before it is ever
 * rendered or sent anywhere. Defends against XSS and unbounded input.
 * @param {string} raw
 * @param {number} [maxLength=300]
 * @returns {string}
 */
export function sanitizeChatInput(raw, maxLength = 300) {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  const capped = trimmed.slice(0, maxLength);
  return escapeHtml(capped);
}

// Canned concierge responses for the quick-action tiles. Kept as data,
// not scattered through DOM code, so it's easy to test and extend.
export const QUICK_ACTIONS = {
  nav: {
    label: "Where's my seat from here?",
    response:
      'Section 214, Row 12 is fastest from Gate F. Enter, take the north escalator, then Concourse D — 6 min from here, avoiding the Gate B queue entirely.',
  },
  access: {
    label: 'I need a step-free, quiet route.',
    response:
      'Step-free path from Gate F via the accessible lift at Concourse D. There is a sensory-friendly quiet room near Section 130 if you need a break before kickoff.',
  },
  transit: {
    label: "How's transit looking right now?",
    response:
      'Metro Line 2 is running 8 min behind schedule. NJ Transit rail is on time and less crowded right now. Rideshare pickup is fastest from Lot C, zone 2.',
  },
  green: {
    label: "What's the greenest way to get in?",
    response:
      'Lowest-carbon option from your location: NJ Transit rail plus a 6-min walk. That is roughly 4.2 kg CO2 saved versus driving alone today.',
  },
};

/**
 * Look up a quick-action response by key.
 * @param {string} key
 * @returns {{label: string, response: string} | null}
 */
export function getQuickResponse(key) {
  return Object.prototype.hasOwnProperty.call(QUICK_ACTIONS, key)
    ? QUICK_ACTIONS[key]
    : null;
}

/**
 * Classify a gate's wait time into a status bucket used to color the
 * stadium pulse map. Thresholds are named constants, not magic numbers.
 * @param {number} waitMinutes
 * @returns {'clear'|'building'|'congested'|'unknown'}
 */
export const GATE_THRESHOLDS = { CLEAR_MAX: 9, BUILDING_MAX: 16 };

export function computeGateStatus(waitMinutes) {
  if (typeof waitMinutes !== 'number' || Number.isNaN(waitMinutes) || waitMinutes < 0) {
    return 'unknown';
  }
  if (waitMinutes <= GATE_THRESHOLDS.CLEAR_MAX) return 'clear';
  if (waitMinutes <= GATE_THRESHOLDS.BUILDING_MAX) return 'building';
  return 'congested';
}

/** Map a gate status to a display color (kept in one place, not duplicated in CSS/JS). */
export const STATUS_COLOR = {
  clear: '#7FD1A6',
  building: '#E8B923',
  congested: '#F19794',
  unknown: '#8A8F92',
};

export function statusColor(status) {
  return STATUS_COLOR[status] || STATUS_COLOR.unknown;
}

/**
 * Format a wait time for display, guarding against bad input.
 * @param {number} minutes
 * @returns {string}
 */
export function formatWaitTime(minutes) {
  if (typeof minutes !== 'number' || Number.isNaN(minutes) || minutes < 0) {
    return 'unknown';
  }
  const rounded = Math.round(minutes);
  return `${rounded} min`;
}

/**
 * Normalize a free-text severity into one of three known levels.
 * Unknown input safely falls back to "low" rather than throwing.
 * @param {string} severity
 * @returns {'high'|'medium'|'low'}
 */
export function normalizeSeverity(severity) {
  const s = String(severity || '').toLowerCase();
  if (s === 'high') return 'high';
  if (s === 'medium' || s === 'med') return 'medium';
  return 'low';
}

/**
 * Advance a cyclic index into an array of a given length.
 * Used to cycle through canned AI recommendation / briefing cards
 * without repeating DOM-lookup logic in multiple handlers.
 * @param {number} currentIndex
 * @param {number} length
 * @returns {number}
 */
export function nextCyclicIndex(currentIndex, length) {
  if (!Number.isInteger(length) || length <= 0) return 0;
  const safeCurrent = Number.isInteger(currentIndex) ? currentIndex : 0;
  return ((safeCurrent % length) + length) % length;
}

// Ops decision-support scenarios. Data, not markup — the DOM layer is
// responsible for turning this into safe HTML.
export const RECOMMENDATIONS = [
  {
    tag: 'Scenario · Gate congestion',
    body:
      'Open auxiliary Gate H and reassign 4 stewards from Lot C (currently at 40% capacity). Projected to cut Gate B wait from 18 to under 9 minutes within 12 minutes of action.',
  },
  {
    tag: 'Scenario · Weather shift',
    body:
      'Forecast shows rain arriving at 19:15, overlapping the halftime concourse surge. Recommend pre-positioning umbrellas at merchandise stands now and pushing a 15-minute-early halftime advisory to concession staff.',
  },
  {
    tag: 'Scenario · Post-match egress',
    body:
      "68% of ticket-holders are parked in Lot C. Recommend staggering gate release by section (upper bowl first) to prevent a Lot C bottleneck matching last week's 35-minute egress delay.",
  },
];

export const VOLUNTEER_BRIEFINGS = [
  {
    tag: 'Shift briefing · Gate F volunteers, 18:00',
    body:
      'Expect elevated arrivals as Gate B traffic reroutes here — stay alert for step-free requests. Quiet room near Section 130 is open. Most-asked question today: nearest accessible restroom (Concourse D ramp).',
  },
  {
    tag: 'Shift briefing · Concourse B team, 18:00',
    body:
      'Stand 12 queue is trending long at this kickoff time — flag if it blocks the walkway. Rideshare pickup zone 2 is now the fastest option; direct fans there if asked about post-match transport.',
  },
];
