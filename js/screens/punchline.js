import { FEE_LABEL } from '../config.js';
import { el } from '../lib/dom.js';
import { go } from '../router.js';
import { mutate } from '../state.js';
import { buildPayload, send, mailtoHref } from '../lib/submit.js';

let inFlight = false;
let done = false;

export default {
  id: 'punchline',

  render(state) {
    inFlight = false;
    done = false;

    const status = el('div', { class: 'pay__status', role: 'status', 'aria-live': 'polite' });

    /*
     * Honeypot. Positioned off-screen rather than display:none, which bots
     * detect and skip. Never focusable, never announced.
     */
    const honeypot = el('input', {
      type: 'text',
      name: 'botcheck',
      class: 'honeypot',
      tabindex: '-1',
      autocomplete: 'off',
      'aria-hidden': 'true',
    });

    const payBtn = el('button', {
      type: 'button',
      class: 'btn btn--block pay__btn',
      onclick: () => pay(),
    }, [`Pay ${FEE_LABEL} & confirm 💸`]);

    const setIdle = (label) => {
      payBtn.textContent = label;
      payBtn.disabled = false;
    };

    async function pay() {
      // Ignore repeat clicks while a request is in flight, and after success.
      if (inFlight || done) return;
      if (honeypot.value) { done = true; go('sent'); return; }  // a bot filled it: silently succeed

      inFlight = true;
      payBtn.disabled = true;
      payBtn.replaceChildren(el('span', { class: 'spinner', 'aria-hidden': 'true' }), 'Sending… 💌');
      status.replaceChildren();

      mutate((s) => { s.submittedAt = new Date().toISOString(); });
      const payload = buildPayload(state);

      try {
        await send(payload);
        done = true;
        go('sent');
      } catch {
        inFlight = false;
        setIdle(`Pay ${FEE_LABEL} & confirm 💸`);
        // Her answers stay in localStorage — nothing is cleared on failure.
        status.replaceChildren(
          el('p', { class: 'pay__error', text: "Hmm, that didn't send. Try again?" }),
          el('button', { type: 'button', class: 'btn btn--secondary', onclick: () => pay() }, ['Retry']),
          el('a', { class: 'link pay__mailto', href: mailtoHref(payload), text: 'Or send it as an email instead' }),
        );
      }
    }

    return el('div', { class: 'card stack card--pay' }, [
      el('h1', { class: 'display', text: 'One small fee' }),
      el('p', {
        class: 'fine pay__body',
        text: 'To confirm your acceptance of this date, please complete the following transaction. Totally normal.',
      }),

      el('div', { class: 'pay__line' }, [
        el('span', { class: 'pay__item', text: 'Date Agreement™' }),
        el('span', { class: 'pay__price', text: FEE_LABEL }),
      ]),
      el('p', { class: 'pay__terms', text: 'One-time fee · non-refundable · absolutely worth it' }),

      honeypot,
      payBtn,
      status,
      el('button', { type: 'button', class: 'link', onclick: () => go('summary') }, ['Go back']),
    ]);
  },
};
