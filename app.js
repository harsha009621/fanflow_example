// app.js
// DOM wiring only. All decision logic lives in logic.js and is unit
// tested there. This file's job is: read the DOM, call pure functions,
// write the DOM back safely (no innerHTML with unescaped input).

import {
  sanitizeChatInput,
  getQuickResponse,
  computeGateStatus,
  statusColor,
  formatWaitTime,
  normalizeSeverity,
  nextCyclicIndex,
  RECOMMENDATIONS,
  VOLUNTEER_BRIEFINGS,
} from './logic.js';

// Live gate data. In production this would come from the turnstile /
// crowd-sensor API; the pulse map and AI advisory both derive from it,
// so the two can never visually disagree.
const GATES = [
  { id: 'sec1', label: 'A', waitMinutes: 4 },
  { id: 'sec2', label: 'B', waitMinutes: 18 },
  { id: 'sec3', label: 'C', waitMinutes: 12 },
  { id: 'sec4', label: 'D', waitMinutes: 5 },
  { id: 'sec5', label: 'E', waitMinutes: 6 },
  { id: 'sec6', label: 'F', waitMinutes: 4 },
];

function initLensToggle() {
  const fanBtn = document.getElementById('btn-fan');
  const opsBtn = document.getElementById('btn-ops');
  const fanPanel = document.getElementById('lens-fan');
  const opsPanel = document.getElementById('lens-ops');

  function setLens(which) {
    const showFan = which === 'fan';
    fanPanel.hidden = !showFan;
    opsPanel.hidden = showFan;
    fanBtn.setAttribute('aria-pressed', String(showFan));
    opsBtn.setAttribute('aria-pressed', String(!showFan));
  }

  fanBtn.addEventListener('click', () => setLens('fan'));
  opsBtn.addEventListener('click', () => setLens('ops'));
}

function renderGatePulse() {
  GATES.forEach((gate) => {
    const el = document.getElementById(gate.id);
    if (!el) return;
    const status = computeGateStatus(gate.waitMinutes);
    el.setAttribute('fill', statusColor(status));
    el.setAttribute('data-status', status);
    const labelEl = document.getElementById(gate.id + '-label');
    if (labelEl) {
      labelEl.setAttribute('fill', statusColor(status));
    }
  });

  const busiest = GATES.reduce((a, b) => (a.waitMinutes > b.waitMinutes ? a : b));
  const clearest = GATES.reduce((a, b) => (a.waitMinutes < b.waitMinutes ? a : b));
  const note = document.getElementById('ai-advisory-text');
  if (note) {
    note.textContent =
      `Gate ${busiest.label} queue is ${formatWaitTime(busiest.waitMinutes)} and rising. ` +
      `Fans nearby are being rerouted to Gate ${clearest.label} (${formatWaitTime(clearest.waitMinutes)} wait). ` +
      `Signage and push notifications updated automatically.`;
  }
}

/**
 * Append a chat bubble using safe DOM construction — never innerHTML
 * with interpolated user text, which is the classic stored-XSS bug.
 */
function appendBubble(text, role) {
  const body = document.getElementById('chat-body');
  const bubble = document.createElement('div');
  bubble.className = 'bubble ' + (role === 'user' ? 'user' : 'ai');

  if (role === 'ai') {
    const label = document.createElement('b');
    label.textContent = 'FanFlow: ';
    bubble.appendChild(label);
    bubble.appendChild(document.createTextNode(text));
  } else {
    bubble.textContent = text;
  }

  body.appendChild(bubble);
  body.scrollTop = body.scrollHeight;
}

function initChat() {
  const input = document.getElementById('chat-in');
  const sendBtn = document.getElementById('chat-send');

  function send() {
    const clean = sanitizeChatInput(input.value);
    if (!clean) return;
    appendBubble(clean, 'user');
    input.value = '';
    window.setTimeout(() => {
      appendBubble(
        'Got it — pulling the latest gate, transit, and accessibility data for that now. Your route has been updated on your device.',
        'ai'
      );
    }, 350);
  }

  sendBtn.addEventListener('click', send);
  input.addEventListener('keydown', (evt) => {
    if (evt.key === 'Enter') {
      evt.preventDefault();
      send();
    }
  });

  document.querySelectorAll('[data-quick-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const entry = getQuickResponse(btn.getAttribute('data-quick-action'));
      if (!entry) return;
      appendBubble(entry.label, 'user');
      window.setTimeout(() => appendBubble(entry.response, 'ai'), 300);
    });
  });

  document.querySelectorAll('[data-lang]').forEach((chip) => {
    chip.addEventListener('click', () => {
      document
        .querySelectorAll('[data-lang]')
        .forEach((c) => c.setAttribute('aria-pressed', 'false'));
      chip.setAttribute('aria-pressed', 'true');
    });
  });
}

function renderCard(container, entry) {
  container.textContent = '';
  const tag = document.createElement('span');
  tag.className = 'rec-tag';
  tag.textContent = entry.tag;
  container.appendChild(tag);
  container.appendChild(document.createTextNode(entry.body));
  container.classList.add('show');
}

function initOpsGenerators() {
  const recBtn = document.getElementById('gen-rec-btn');
  const recCard = document.getElementById('rec-card');
  let recIndex = -1;
  recBtn.addEventListener('click', () => {
    recIndex = nextCyclicIndex(recIndex + 1, RECOMMENDATIONS.length);
    renderCard(recCard, RECOMMENDATIONS[recIndex]);
  });

  const briefBtn = document.getElementById('gen-brief-btn');
  const briefCard = document.getElementById('brief-card');
  let briefIndex = -1;
  briefBtn.addEventListener('click', () => {
    briefIndex = nextCyclicIndex(briefIndex + 1, VOLUNTEER_BRIEFINGS.length);
    renderCard(briefCard, VOLUNTEER_BRIEFINGS[briefIndex]);
  });
}

function renderFeedSeverities() {
  document.querySelectorAll('[data-severity]').forEach((el) => {
    const normalized = normalizeSeverity(el.getAttribute('data-severity'));
    el.classList.add('sev-' + normalized);
    el.textContent = normalized === 'medium' ? 'Medium' : normalized === 'high' ? 'High' : 'Low';
  });
}

function init() {
  initLensToggle();
  renderGatePulse();
  initChat();
  initOpsGenerators();
  renderFeedSeverities();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
