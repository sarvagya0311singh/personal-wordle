// Every tunable constant lives here. Screens never hardcode these.

export const SECRET_WORD = 'ADORE';   // the answer — 5 letters, A–Z, case-insensitive
export const MAX_GUESSES = 6;         // rows on the Wordle grid
export const RECIPIENT_NAME = 'Avani';  // name in the Wordle messages; '' → generic wording
export const HERO_IMAGE = 'assets/hero.jpg';  // '' → 🐶 emoji placeholder

// Screen 3's celebration tile. Point it at a .gif/.jpg/.png in assets/ — an
// animated GIF works as-is, e.g. 'assets/excited.gif'. '' falls back to 🎉.
export const CONFIRM_MEDIA = 'assets/dog.gif';
export const WEB3FORMS_KEY = 'f5614309-92b3-448e-b5e2-dff999a4af45';  // Web3Forms access key — see DEPLOY.md

/*
 * Where the mailto: fallback is addressed when the network submission fails.
 * Web3Forms does NOT use this — it routes purely by access key, which is why
 * the normal path never exposes an address. This one IS visible in page source.
 */
export const OWNER_EMAIL = 'psarvagyasingh@gmail.com';

// The joke fee on screen 7. Nothing is ever charged — this is display text only.
export const FEE_LABEL = '₹499';

// The six date plans. Add, remove or reorder freely — the picker follows.
// `emojis` fills the top of each card; the first one is used in recaps.
export const PLANS = [
  { id: 'painting', label: 'Painting Date', emojis: ['🎨', '🖌️', '🏞️'] },
  { id: 'gallery', label: 'Art Gallery Date', emojis: ['🏛️', '🖼️', '🗿'] },
  { id: 'movie', label: 'Movie Date', emojis: ['🎬', '🍿', '🎟️'] },
  { id: 'cafe', label: 'Café Hopping', emojis: ['☕', '🥐', '🍰'] },
  { id: 'arcade', label: 'Arcade Date', emojis: ['🎳', '🎱', '⛸️'] },
  { id: 'cricket', label: 'Cricket Turf', emojis: ['🏏', '🏟️', '🏆'] },
];

export const TIME_START = '12:00';    // first slot in the time picker (24h)
export const TIME_END = '23:00';    // last slot in the time picker (24h)
export const TIME_STEP = 30;         // minutes between slots

// v2: the cuisine picker became the date-plan picker, so v1 state is stale.
export const STORAGE_KEY = 'wdi.state.v2';  // localStorage key for persisted state

/**
 * Startup validation. Returns null when the config is usable, otherwise a
 * human-readable reason — main.js renders an error card instead of the app.
 */
export function validateConfig() {
  if (typeof SECRET_WORD !== 'string' || !/^[A-Za-z]{5}$/.test(SECRET_WORD)) {
    return 'SECRET_WORD must be exactly 5 letters, A–Z. Got: ' + JSON.stringify(SECRET_WORD);
  }
  return null;
}
