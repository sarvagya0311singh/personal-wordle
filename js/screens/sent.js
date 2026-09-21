import { PLANS, FEE_LABEL } from '../config.js';
import { isDevMode } from '../lib/submit.js';
import { el } from '../lib/dom.js';
import { prettyDateShort, prettyTime } from '../lib/datetime.js';

export default {
  id: 'sent',

  render(state) {
    const plan = PLANS.find((p) => p.id === state.plan);

    return el('div', { class: 'card stack card--sent' }, [
      el('div', { class: 'sent__mark', 'aria-hidden': 'true', text: '💌' }),

      // The reveal has to land immediately — this is the first line she reads.
      el('h1', { class: 'display', text: 'Just kidding — nothing was charged 😭' }),

      el('p', {
        class: 'lede',
        text: `Your ${FEE_LABEL} has been generously waived. See you ${prettyDateShort(state.schedule.date)} at ${prettyTime(state.schedule.time)} — ${plan ? plan.label : 'our date'} 🎉`,
      }),
      el('p', { class: 'fine italic', text: '(I got your answers. See you soon.)' }),

      /*
       * Without a key the app only pretends to send, so the line above is not
       * true. Say so plainly rather than letting it look like it worked — this
       * disappears the moment WEB3FORMS_KEY is filled in.
       */
      isDevMode() && el('p', { class: 'dev-notice' }, [
        '⚠️ Nothing was actually emailed — ',
        el('code', { text: 'WEB3FORMS_KEY' }),
        ' is empty in js/config.js. Only you can see this notice.',
      ]),
    ]);
  },
};
