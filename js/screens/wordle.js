import { SECRET_WORD, MAX_GUESSES, RECIPIENT_NAME } from '../config.js';
import { el } from '../lib/dom.js';
import { markGuess, buildEmojiGrid, letterStatuses } from '../lib/wordle.js';
import { burst, clearConfetti } from '../lib/confetti.js';
import { go } from '../router.js';
import { mutate } from '../state.js';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

const FLIP_MS = 300;    // one tile's flip
const STAGGER_MS = 100; // gap between tile flips
const POP_MS = 100;     // letter-entry pop

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Both messages read naturally when RECIPIENT_NAME is left empty.
const WIN_MESSAGE = RECIPIENT_NAME
  ? `${RECIPIENT_NAME}, I think Wordle just described you 🥰`
  : 'I think Wordle just described you 🥰';

const LOSS_MESSAGE = RECIPIENT_NAME
  ? `Okay ${RECIPIENT_NAME}, I'll pretend I didn't see that attempt 😂`
  : "Okay, I'll pretend I didn't see that attempt 😂";

// Only one instance of this screen exists at a time, so per-render state lives here.
let rows = [];        // rows[r][c] → tile element
let current = '';     // the in-progress guess
let locked = false;   // true during a reveal and once the game has ended
let msgEl = null;
let continueBtn = null;
let onKeydown = null;
let timers = [];
let keyButtons = new Map();   // letter → its keyboard button

const after = (ms, fn) => timers.push(setTimeout(fn, ms));

function say(text) {
  msgEl.textContent = text;
}

function buildGrid() {
  rows = [];
  const grid = el('div', { class: 'wg', role: 'group', 'aria-label': 'guess grid' });

  for (let r = 0; r < MAX_GUESSES; r++) {
    const rowEl = el('div', { class: 'wg__row' });
    const tiles = [];
    for (let c = 0; c < 5; c++) {
      const tile = el('div', { class: 'wg__tile' });
      tiles.push(tile);
      rowEl.append(tile);
    }
    rows.push(tiles);
    grid.append(rowEl);
  }
  return grid;
}

/** Repaint the keyboard from every guess made so far. */
function tintKeyboard(state) {
  const statuses = letterStatuses(state.wordle.guesses, SECRET_WORD);
  for (const [letter, btn] of keyButtons) {
    btn.classList.remove('kb__key--correct', 'kb__key--present', 'kb__key--absent');
    const status = statuses.get(letter);
    if (status) btn.classList.add(`kb__key--${status}`);
  }
}

function buildKeyboard(state) {
  keyButtons = new Map();
  const kb = el('div', { class: 'kb' });

  KEY_ROWS.forEach((letters, i) => {
    const rowEl = el('div', { class: 'kb__row' });

    // Enter and Backspace bracket the bottom row.
    if (i === 2) rowEl.append(key('⏎', 'Enter', 'kb__key--wide', state));
    for (const ch of letters) rowEl.append(key(ch, ch, '', state));
    if (i === 2) rowEl.append(key('⌫', 'Backspace', 'kb__key--wide', state));

    kb.append(rowEl);
  });
  return kb;
}

function key(label, value, extra, state) {
  const btn = el('button', {
    type: 'button',
    class: `kb__key ${extra}`.trim(),
    'aria-label': value === 'Enter' ? 'enter' : value === 'Backspace' ? 'backspace' : value,
    onclick: () => handleKey(value, state),
  }, [label]);

  if (/^[A-Z]$/.test(value)) keyButtons.set(value, btn);
  return btn;
}

function rowIndex(state) {
  return state.wordle.guesses.length;
}

function paintRow(r, guess, marks) {
  guess.split('').forEach((ch, c) => {
    const tile = rows[r][c];
    tile.textContent = ch;
    tile.classList.add('wg__tile--filled', `wg__tile--${marks[c]}`);
  });
}

function handleKey(value, state) {
  if (locked) return;

  if (value === 'Enter') return submit(state);

  if (value === 'Backspace') {
    if (!current) return;
    current = current.slice(0, -1);
    const tile = rows[rowIndex(state)][current.length];
    tile.textContent = '';
    tile.classList.remove('wg__tile--filled');
    say('');
    return;
  }

  if (current.length >= 5) return;
  const tile = rows[rowIndex(state)][current.length];
  current += value;
  tile.textContent = value;
  tile.classList.add('wg__tile--filled');
  if (!reduceMotion()) {
    tile.classList.add('wg__tile--pop');
    after(POP_MS, () => tile.classList.remove('wg__tile--pop'));
  }
  say('');
}

function submit(state) {
  const r = rowIndex(state);

  if (current.length < 5) {
    say('5 letters, please 🙂');
    if (!reduceMotion()) {
      const rowEl = rows[r][0].parentElement;
      rowEl.classList.add('wg__row--shake');
      after(400, () => rowEl.classList.remove('wg__row--shake'));
    }
    return;
  }

  // No dictionary check, by design — any five letters are a valid guess.
  const guess = current;
  const marks = markGuess(guess, SECRET_WORD);
  const solved = marks.every((m) => m === 'correct');

  mutate((s) => {
    s.wordle.guesses.push(guess);
    if (solved) { s.wordle.solved = true; s.wordle.unlocked = true; }
    s.wordle.emojiGrid = buildEmojiGrid(s.wordle.guesses, SECRET_WORD, MAX_GUESSES, s.wordle.solved);
  });

  current = '';
  locked = true;
  reveal(r, guess, marks, () => finishTurn(state, solved));
}

function reveal(r, guess, marks, done) {
  if (reduceMotion()) {
    paintRow(r, guess, marks);
    done();
    return;
  }

  guess.split('').forEach((ch, c) => {
    const tile = rows[r][c];
    tile.textContent = ch;
    after(c * STAGGER_MS, () => tile.classList.add('wg__tile--flip'));
    // Swap colour at the midpoint of the flip, while the tile is edge-on.
    after(c * STAGGER_MS + FLIP_MS / 2, () => {
      tile.classList.add('wg__tile--filled', `wg__tile--${marks[c]}`);
    });
  });

  after((guess.length - 1) * STAGGER_MS + FLIP_MS, done);
}

function finishTurn(state, solved) {
  tintKeyboard(state);

  if (solved) {
    say(WIN_MESSAGE);
    unlock(state);
    burst({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
    return;
  }

  if (state.wordle.guesses.length >= MAX_GUESSES) {
    say(LOSS_MESSAGE);
    mutate((s) => { s.wordle.revealed = true; s.wordle.unlocked = true; });
    unlock(state);
    return;
  }

  locked = false;
}

/** The invitation is never blocked behind the game — this runs on a loss too. */
function unlock(state) {
  locked = true; // the game is over either way
  continueBtn.disabled = false;
  continueBtn.textContent = state.wordle.revealed ? "Let's move on →" : 'Continue →';
  if (!reduceMotion()) {
    continueBtn.classList.add('btn--pulse');
    after(900, () => continueBtn.classList.remove('btn--pulse'));
  }
}

export default {
  id: 'wordle',

  render(state) {
    timers.forEach(clearTimeout);
    timers = [];
    current = '';

    const w = state.wordle;
    const over = w.solved || w.guesses.length >= MAX_GUESSES;
    locked = over;

    const grid = buildGrid();
    msgEl = el('p', { class: 'wg__msg', role: 'status', 'aria-live': 'polite' });

    continueBtn = el('button', {
      type: 'button',
      class: 'btn btn--block',
      disabled: !w.unlocked,
      onclick: () => go('ask'),
    }, [w.revealed ? "Let's move on →" : 'Continue →']);

    const card = el('div', { class: 'card card--wordle' }, [
      el('h1', { class: 'wg__header', text: 'A Word First 💌' }),
      el('p', { class: 'wg__sub', text: 'Guess the word to unlock what I actually wanted to ask' }),
      grid,
      msgEl,
      buildKeyboard(state),
      continueBtn,
    ]);

    // Repaint any guesses made before a refresh, without re-animating them.
    w.guesses.forEach((guess, r) => paintRow(r, guess, markGuess(guess, SECRET_WORD)));
    tintKeyboard(state);
    if (w.solved) say(WIN_MESSAGE);
    else if (w.revealed) say(LOSS_MESSAGE);

    return card;
  },

  onEnter(el_, state) {
    // Desktop typing. Reads key events on document — there is no input to focus.
    onKeydown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') { e.preventDefault(); handleKey('Enter', state); }
      else if (e.key === 'Backspace') { e.preventDefault(); handleKey('Backspace', state); }
      else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase(), state);
    };
    document.addEventListener('keydown', onKeydown);
  },

  onLeave() {
    document.removeEventListener('keydown', onKeydown);
    onKeydown = null;
    timers.forEach(clearTimeout);
    timers = [];
    clearConfetti();  // don't let the win burst rain onto the next screen
  },
};
