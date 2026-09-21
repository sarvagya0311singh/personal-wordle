import { CONFIRM_MEDIA } from '../config.js';
import { el } from '../lib/dom.js';
import { go } from '../router.js';
import { burst, clearConfetti } from '../lib/confetti.js';

let timers = [];
let fired = false;

/** A GIF/photo if one is configured, otherwise the emoji stand-in. */
function buildTile() {
  if (CONFIRM_MEDIA) {
    return el('img', {
      class: 'confirm__tile confirm__tile--media',
      src: CONFIRM_MEDIA,
      alt: '',
      width: 132,
      height: 132,
      loading: 'eager',
      // If the file is missing, fall back rather than showing a broken image.
      onerror: (e) => e.target.replaceWith(emojiTile()),
    });
  }
  return emojiTile();
}

function emojiTile() {
  return el('div', { class: 'confirm__tile', 'aria-hidden': 'true', text: '🎉' });
}

export default {
  id: 'confirm',

  render() {
    timers.forEach(clearTimeout);
    timers = [];
    fired = false;

    return el('div', { class: 'card stack card--confirm' }, [
      buildTile(),
      el('h1', { class: 'display confirm__heading', text: 'WAIT YOU ACTUALLY SAID YES?? 😭' }),
      el('p', { class: 'lede italic', text: 'I was so ready for you to say no 😅' }),
      el('button', {
        type: 'button',
        class: 'btn btn--block confirm__go',
        onclick: () => go('schedule'),
      }, ['Okay okay! →']),
    ]);
  },

  onEnter() {
    if (fired) return;   // one celebration per entry, whatever else re-runs
    fired = true;

    const shared = { spread: 70, startVelocity: 38, ticks: 160, origin: { y: 0.28 } };
    burst({ ...shared, particleCount: 90, origin: { x: 0.35, y: 0.28 } });
    timers.push(setTimeout(
      () => burst({ ...shared, particleCount: 70, origin: { x: 0.68, y: 0.26 } }),
      250,
    ));
  },

  onLeave() {
    timers.forEach(clearTimeout);
    timers = [];
    clearConfetti();
    fired = false;
  },
};
