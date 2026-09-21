import { validateConfig } from './config.js';
import { state, load } from './state.js';
import { init, register, go, hasScreen, screenOrder } from './router.js';
import { el } from './lib/dom.js';
import { startHearts } from './lib/hearts.js';
import { runSelfTest } from './lib/wordle.js';

import wordle from './screens/wordle.js';
import ask from './screens/ask.js';
import confirm from './screens/confirm.js';
import schedule from './screens/schedule.js';
import plan from './screens/plan.js';
import summary from './screens/summary.js';
import punchline from './screens/punchline.js';
import sent from './screens/sent.js';

const mount = document.getElementById('app');

const configError = validateConfig();
if (configError) {
  mount.append(el('div', { class: 'card config-error' }, [
    el('p', { class: 'eyebrow', text: 'configuration problem' }),
    el('h1', { class: 'title', text: 'This page is misconfigured.' }),
    el('p', { class: 'lede', text: configError }),
    el('p', { class: 'fine' }, ['Fix it in ', el('code', { text: 'js/config.js' }), '.']),
  ]));
} else {
  if (new URLSearchParams(location.search).has('selftest')) runSelfTest();

  startHearts();
  load();

  init(mount);
  [wordle, ask, confirm, schedule, plan, summary, punchline, sent].forEach(register);

  // Resume at the furthest screen reached; fall back to the first one.
  const resume = state.screen && hasScreen(state.screen) ? state.screen : screenOrder()[0];
  go(resume);
}
