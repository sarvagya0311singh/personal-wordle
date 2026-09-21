import { state, mutate } from './state.js';

const screens = new Map();
const order = [];
let currentId = null;
let currentEl = null;
let mount = null;
let busy = false;

const EXIT_MS = 180;  // keep in sync with .screen-exit in base.css

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function init(mountEl) {
  mount = mountEl;
}

/** Registration order is flow order; the first registered screen is the entry point. */
export function register(screen) {
  screens.set(screen.id, screen);
  order.push(screen.id);
}

export function screenOrder() {
  return order.slice();
}

export function hasScreen(id) {
  return screens.has(id);
}

export function go(id) {
  const screen = screens.get(id);
  if (!screen || busy || id === currentId) return;

  const swap = () => {
    if (currentEl) {
      screens.get(currentId)?.onLeave?.(currentEl, state);
      currentEl.remove();
    }

    currentId = id;
    mutate((s) => { s.screen = id; });

    currentEl = screen.render(state);
    if (!reduceMotion()) currentEl.classList.add('screen-enter');
    mount.append(currentEl);

    window.scrollTo({ top: 0, behavior: 'auto' });
    screen.onEnter?.(currentEl, state);
    busy = false;
  };

  if (currentEl && !reduceMotion()) {
    busy = true;
    const leaving = currentEl;
    leaving.classList.remove('screen-enter');
    leaving.classList.add('screen-exit');

    // animationend bubbles, so ignore anything a child (tile flips, pulses)
    // fires mid-exit. And a backgrounded tab freezes CSS animations entirely,
    // so the timeout is what keeps us off a permanent `busy` deadlock.
    let done = false;
    const finish = (e) => {
      if (done || (e && e.target !== leaving)) return;
      done = true;
      leaving.removeEventListener('animationend', finish);
      swap();
    };
    leaving.addEventListener('animationend', finish);
    setTimeout(finish, EXIT_MS + 60);
  } else {
    swap();
  }
}
