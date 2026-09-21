import { STORAGE_KEY } from './config.js';

/** The shape described in SPEC §3, plus `screen` so a refresh can resume. */
function blankState() {
  return {
    wordle: {
      guesses: [],      // uppercase 5-letter strings
      solved: false,
      revealed: false,  // ran out of guesses and we showed the answer
      unlocked: false,  // Continue is enabled
      emojiGrid: '',    // shareable result block, built for the step-08 email
    },
    schedule: { date: null, time: null },  // '2026-10-04', '18:30'
    plan: null,                            // date plan id
    note: '',                              // optional free text on the summary
    startedAt: null,                       // ISO string
    submittedAt: null,
    screen: null,                          // furthest screen reached — resume point
  };
}

/** True when the URL asks for a clean slate (?reset / ?fresh). */
function wantsReset() {
  const q = new URLSearchParams(location.search);
  return q.has('reset') || q.has('fresh');
}

// Private browsing can throw on both read and write, so every call is guarded.
function readStorage() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* storage unavailable — the app still works, it just won't resume */
  }
}

function clearStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to do */
  }
}

export const state = blankState();

/** Shallow-merge a persisted blob over the blank shape, keeping the shape intact. */
function hydrate(saved) {
  if (!saved || typeof saved !== 'object') return;
  Object.assign(state.wordle, saved.wordle);
  Object.assign(state.schedule, saved.schedule);
  if (typeof saved.plan === 'string') state.plan = saved.plan;
  if (typeof saved.note === 'string') state.note = saved.note;
  if (typeof saved.startedAt === 'string') state.startedAt = saved.startedAt;
  if (typeof saved.submittedAt === 'string') state.submittedAt = saved.submittedAt;
  if (typeof saved.screen === 'string') state.screen = saved.screen;
}

export function load() {
  if (wantsReset()) {
    clearStorage();
  } else {
    const raw = readStorage();
    if (raw) {
      try {
        hydrate(JSON.parse(raw));
      } catch {
        clearStorage();
      }
    }
  }

  if (!state.startedAt) {
    state.startedAt = new Date().toISOString();
    save();
  }
  return state;
}

export function save() {
  writeStorage(JSON.stringify(state));
}

export function reset() {
  clearStorage();
  Object.assign(state, blankState());
  state.startedAt = new Date().toISOString();
  save();
  return state;
}

/** Apply a change and persist it. `mutate(s => { s.plan = 'movie'; })` */
export function mutate(fn) {
  fn(state);
  save();
  return state;
}
