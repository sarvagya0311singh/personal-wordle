import { TIME_START, TIME_END, TIME_STEP } from '../config.js';
import { el } from '../lib/dom.js';
import { go } from '../router.js';
import { mutate } from '../state.js';
import { localDateOffset, timeSlots } from '../lib/datetime.js';

const MAX_DAYS_AHEAD = 90;

export default {
  id: 'schedule',

  render(state) {
    const submit = el('button', {
      type: 'button',
      class: 'btn btn--block',
      disabled: !(state.schedule.date && state.schedule.time),
      onclick: () => go('plan'),
    }, ['Set the date! ♥']);

    const refresh = () => {
      submit.disabled = !(state.schedule.date && state.schedule.time);
    };

    const dateInput = el('input', {
      type: 'date',
      class: 'field',
      id: 'pick-day',
      // Local date parts, never toISOString() — see lib/datetime.js.
      min: localDateOffset(0),
      max: localDateOffset(MAX_DAYS_AHEAD),
      value: state.schedule.date ?? '',
      onchange: (e) => {
        mutate((s) => { s.schedule.date = e.target.value || null; });
        refresh();
      },
    });

    const timeSelect = el('select', {
      class: 'field',
      id: 'pick-time',
      onchange: (e) => {
        mutate((s) => { s.schedule.time = e.target.value || null; });
        refresh();
      },
    }, [
      el('option', {
        value: '',
        disabled: true,
        selected: !state.schedule.time,
        text: 'Select a time…',
      }),
      ...timeSlots(TIME_START, TIME_END, TIME_STEP).map((slot) =>
        el('option', {
          value: slot.value,
          selected: state.schedule.time === slot.value,
          text: slot.label,
        })),
    ]);

    return el('div', { class: 'card stack card--schedule' }, [
      el('h1', { class: 'title', text: 'So… when are you free?' }),
      el('div', { class: 'field-group' }, [
        el('label', { class: 'field-label', for: 'pick-day', text: 'Pick a Day 📅' }),
        dateInput,
      ]),
      el('div', { class: 'field-group' }, [
        el('label', { class: 'field-label', for: 'pick-time', text: 'What Time? ⏰' }),
        timeSelect,
      ]),
      submit,
    ]);
  },
};
