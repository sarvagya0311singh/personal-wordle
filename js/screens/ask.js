import { HERO_IMAGE } from '../config.js';
import { el } from '../lib/dom.js';
import { go } from '../router.js';

const PROXIMITY = 90;   // cursor gets this close to NO's centre and it bolts
const MIN_JUMP = 90;    // a shorter move would read as a glitch, not a dodge
const YES_MARGIN = 12;  // keep-out band around the real control
const PAIR_GAP = 16;    // space between YES and NO in their starting pose
const TRIES = 30;
const MOVE_MS = 160;

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let timers = [];
let listeners = [];
let noBtn = null;
// The button's logical position. Never read it back from layout: offsetLeft
// reports the *rendered* position, which lags the target mid-transition, and
// a stale origin breaks both the proximity test and the minimum-jump test.
let pos = { x: 0, y: 0 };
let cooling = false;

const after = (ms, fn) => timers.push(setTimeout(fn, ms));

function on(target, type, handler, options) {
  target.addEventListener(type, handler, options);
  listeners.push([target, type, handler, options]);
}

function buildHero() {
  // Swapping in a real photo is a one-line config change — no markup edits.
  if (HERO_IMAGE) {
    return el('img', {
      class: 'ask__hero',
      src: HERO_IMAGE,
      alt: '',
      width: 120,
      height: 120,
      loading: 'eager',
    });
  }
  return el('div', { class: 'ask__hero ask__hero--emoji', 'aria-hidden': 'true', text: '🐶' });
}

function overlapsYes(x, y, bw, bh, yesRect, fieldRect) {
  const left = fieldRect.left + x;
  const top = fieldRect.top + y;
  return !(
    left + bw < yesRect.left - YES_MARGIN ||
    left > yesRect.right + YES_MARGIN ||
    top + bh < yesRect.top - YES_MARGIN ||
    top > yesRect.bottom + YES_MARGIN
  );
}

/** Random point inside the playfield, inset by the button's own size. */
function pickSpot(field, yesBtn) {
  const fieldRect = field.getBoundingClientRect();
  const yesRect = yesBtn.getBoundingClientRect();
  const bw = noBtn.offsetWidth;
  const bh = noBtn.offsetHeight;
  const maxX = Math.max(0, field.clientWidth - bw);
  const maxY = Math.max(0, field.clientHeight - bh);
  const from = pos;

  for (let i = 0; i < TRIES; i++) {
    const x = Math.random() * maxX;
    const y = Math.random() * maxY;
    if (overlapsYes(x, y, bw, bh, yesRect, fieldRect)) continue;
    if (Math.hypot(x - from.x, y - from.y) < MIN_JUMP) continue;
    return { x, y };
  }

  // Nothing random worked — take the furthest corner that still clears YES.
  const corners = [
    { x: 0, y: 0 }, { x: maxX, y: 0 }, { x: 0, y: maxY }, { x: maxX, y: maxY },
  ].filter((c) => !overlapsYes(c.x, c.y, bw, bh, yesRect, fieldRect));

  if (!corners.length) return from;  // stay put rather than land on YES
  return corners.reduce((best, c) =>
    Math.hypot(c.x - from.x, c.y - from.y) > Math.hypot(best.x - from.x, best.y - from.y) ? c : best);
}

// It never gives up: there is no dodge limit and the button is never removed.
function dodge(field, yesBtn) {
  if (!noBtn || cooling) return;
  // One dodge per gesture: without this a single mouse sweep re-triggers every
  // frame of the flight and fires a burst of jumps.
  cooling = true;
  after(MOVE_MS, () => { cooling = false; });

  const { x, y } = pickSpot(field, yesBtn);
  pos = { x, y };
  noBtn.style.transition = reduceMotion()
    ? 'none'
    : `left ${MOVE_MS}ms cubic-bezier(.2,.8,.2,1), top ${MOVE_MS}ms cubic-bezier(.2,.8,.2,1)`;
  noBtn.style.left = `${x}px`;
  noBtn.style.top = `${y}px`;
}

export default {
  id: 'ask',

  render() {
    listeners.forEach(([t, type, fn, opts]) => t.removeEventListener(type, fn, opts));
    listeners = [];
    timers.forEach(clearTimeout);
    timers = [];
    cooling = false;
    pos = { x: 0, y: 0 };

    // Both wear the same classes: the choice has to look genuinely even.
    const yesBtn = el('button', {
      type: 'button',
      class: 'btn ask__choice ask__yes',
      onclick: () => go('confirm'),
    }, ['YES ♥']);

    // Decoration only: keyboard and screen-reader users never reach it.
    noBtn = el('button', {
      type: 'button',
      class: 'btn ask__choice ask__no',
      tabindex: '-1',
      'aria-hidden': 'true',
    }, ['NO 😢']);

    const field = el('div', { class: 'ask__field' }, [yesBtn, noBtn]);

    return el('div', { class: 'card stack card--ask' }, [
      buildHero(),
      el('h1', { class: 'display ask__heading', text: '🌸 Will you go on a date with me? 🌸' }),
      field,
    ]);
  },

  onEnter(card) {
    const field = card.querySelector('.ask__field');
    const yesBtn = card.querySelector('.ask__yes');

    /*
     * Starting pose: YES on top, NO directly beneath it, same width, both
     * centred — the choice has to read as a fair one right up until she
     * reaches for it. Both are absolute, so nothing reflows once NO runs.
     *
     * The pair sits high in the playfield on purpose: the keep-out band around
     * YES spans the full width, so everything below it is the room NO has to
     * run in. Centring the pair would halve that.
     */
    const place = () => {
      if (!noBtn) return;
      const fieldW = field.clientWidth;

      // Match widths so the stack is a clean column rather than two odd shapes.
      noBtn.style.width = '';
      yesBtn.style.width = '';
      const w = Math.ceil(Math.max(yesBtn.offsetWidth, noBtn.offsetWidth));
      yesBtn.style.width = `${w}px`;
      noBtn.style.width = `${w}px`;

      const x = Math.max(0, (fieldW - w) / 2);
      const yesY = 8;

      yesBtn.style.left = `${x}px`;
      yesBtn.style.top = `${yesY}px`;

      pos = {
        x,
        y: Math.min(yesY + yesBtn.offsetHeight + PAIR_GAP,
                    Math.max(0, field.clientHeight - noBtn.offsetHeight)),
      };
      noBtn.style.left = `${pos.x}px`;
      noBtn.style.top = `${pos.y}px`;
    };
    place();
    on(window, 'resize', place);

    // Desktop: proximity beats mouseenter — the cursor never lands on it at all.
    on(field, 'mousemove', (e) => {
      if (!noBtn) return;
      const fr = field.getBoundingClientRect();
      const cx = fr.left + pos.x + noBtn.offsetWidth / 2;
      const cy = fr.top + pos.y + noBtn.offsetHeight / 2;
      if (Math.hypot(e.clientX - cx, e.clientY - cy) < PROXIMITY) dodge(field, yesBtn);
    });

    // Mobile: preventDefault on touchstart suppresses the synthesised click, so
    // the tap lands on nothing and the button is already somewhere else.
    on(noBtn, 'touchstart', (e) => {
      e.preventDefault();
      dodge(field, yesBtn);
    }, { passive: false });

    // Safety net: if a click ever does land, move instead of acting.
    on(noBtn, 'click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dodge(field, yesBtn);
    });
  },

  onLeave() {
    listeners.forEach(([t, type, fn, opts]) => t.removeEventListener(type, fn, opts));
    listeners = [];
    timers.forEach(clearTimeout);
    timers = [];
    noBtn = null;
  },
};
