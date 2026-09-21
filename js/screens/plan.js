import { PLANS } from '../config.js';
import { el } from '../lib/dom.js';
import { go } from '../router.js';
import { mutate } from '../state.js';

export default {
  id: 'plan',

  render(state) {
    const submit = el('button', {
      type: 'button',
      class: 'btn btn--block',
      disabled: !state.plan,
      onclick: () => go('summary'),
    }, ['Looks good →']);

    const cards = PLANS.map((p) =>
      el('button', {
        type: 'button',
        class: 'plan__card',
        'aria-pressed': String(state.plan === p.id),
        dataset: { id: p.id },
        onclick: () => select(p.id),
      }, [
        // Decorative: the label underneath is what gets announced.
        el('span', { class: 'plan__emojis', 'aria-hidden': 'true' },
          p.emojis.map((e) => el('span', { class: 'plan__emoji', text: e }))),
        el('span', { class: 'plan__label', text: p.label }),
      ]));

    function select(id) {
      mutate((s) => { s.plan = id; });
      // Single select: aria-pressed carries the state, the styling follows it.
      cards.forEach((card) => card.setAttribute('aria-pressed', String(card.dataset.id === id)));
      submit.disabled = false;
    }

    return el('div', { class: 'card stack card--plan' }, [
      el('h1', { class: 'title', text: 'What should we do? ✨' }),
      el('p', { class: 'lede', text: 'Pick your vibe' }),
      el('div', { class: 'plan__grid', role: 'group', 'aria-label': 'date plan' }, cards),
      submit,
    ]);
  },
};
