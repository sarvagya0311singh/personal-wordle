import { PLANS } from '../config.js';
import { el } from '../lib/dom.js';
import { go } from '../router.js';
import { mutate } from '../state.js';
import { prettyDateShort, prettyTime } from '../lib/datetime.js';

const NOTE_MAX = 300;

/** One "label / value" line of the recap. Built as nodes, never interpolated HTML. */
function recapRow(label, value) {
  return el('div', { class: 'recap__row' }, [
    el('span', { class: 'recap__label', text: label }),
    el('span', { class: 'recap__value', text: value }),
  ]);
}

export default {
  id: 'summary',

  render(state) {
    const plan = PLANS.find((p) => p.id === state.plan);
    const time = prettyTime(state.schedule.time);

    const note = el('textarea', {
      class: 'field field--note',
      id: 'note',
      rows: 3,
      maxlength: String(NOTE_MAX),
      placeholder: 'Totally optional…',
      value: state.note ?? '',
      oninput: (e) => mutate((s) => { s.note = e.target.value; }),
    });

    return el('div', { class: 'card stack card--summary' }, [
      /*
       * Three fixed lines at every width. The breaks are in the markup rather
       * than left to CSS wrapping, so the phrasing is identical on a phone and
       * on a wide desktop card — and the time can never split across a line.
       */
      el('h1', { class: 'title' }, [
        `Glad you didn't say no.`,
        el('br'),
        el('span', { class: 'nowrap', text: `Be ready by ${time},` }),
        el('br'),
        `I'm coming to get you 🚗`,
      ]),
      el('p', {
        class: 'lede italic',
        text: 'Normal people text. I made a website for you. No big deal.',
      }),

      el('div', { class: 'recap' }, [
        recapRow('Day', prettyDateShort(state.schedule.date)),
        recapRow('Time', time),
        recapRow('Plan', plan ? `${plan.emojis[0]} ${plan.label}` : '—'),
      ]),

      el('div', { class: 'field-group' }, [
        el('label', { class: 'field-label', for: 'note', text: 'Anything I should know? (optional)' }),
        note,
      ]),

      el('p', { class: 'hearts-row', 'aria-hidden': 'true', text: '♥ ♥ ♥ ♥ ♥' }),

      el('button', {
        type: 'button',
        class: 'btn btn--block',
        onclick: () => go('punchline'),
      }, ['OK I accept 😍']),
    ]);
  },
};
