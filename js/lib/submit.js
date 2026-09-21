import { WEB3FORMS_KEY, OWNER_EMAIL, MAX_GUESSES, PLANS } from '../config.js';
import { prettyDate, prettyTime } from './datetime.js';

const ENDPOINT = 'https://api.web3forms.com/submit';
const TIMEOUT_MS = 15000;

export function buildPayload(state) {
  const plan = PLANS.find((p) => p.id === state.plan);
  const date = prettyDate(state.schedule.date);
  const time = prettyTime(state.schedule.time);

  return {
    access_key: WEB3FORMS_KEY,
    subject: `💌 She said yes — ${date} at ${time}`,
    from_name: 'Date Invite',
    botcheck: '',                     // honeypot, must stay empty
    date,
    time,
    plan: plan ? plan.label : '(none)',
    note: state.note || '(none)',
    // Solved on attempt N → 'N/6'. Never solved → 'X/6', the usual notation.
    wordle_solved: state.wordle.solved ? 'Yes' : 'No',
    wordle_attempts: state.wordle.solved
      ? `${state.wordle.guesses.length}/${MAX_GUESSES}`
      : `X/${MAX_GUESSES}`,
    wordle_grid: state.wordle.emojiGrid || '(none)',
    started_at: state.startedAt,
    submitted_at: state.submittedAt,
    user_agent: navigator.userAgent,
  };
}

/** True when there is no key yet — the flow stays testable before one exists. */
export const isDevMode = () => !WEB3FORMS_KEY;

/** ?failsend forces the error path so the retry + mailto UI can be checked. */
const forceFailure = () => new URLSearchParams(location.search).has('failsend');

export async function send(payload) {
  // Checked before dev mode so the failure UI is reachable without a key.
  if (forceFailure()) throw new Error('forced failure (?failsend)');

  // No key yet: skip the network entirely and behave as though it worked.
  // The console call is deliberate and only reachable in this branch.
  if (isDevMode()) {
    console.info('[dev] WEB3FORMS_KEY is empty — payload not sent:', payload);
    return { success: true, dev: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'submit failed');
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Last line of defence: if the network never cooperates, her answers are still
 * recoverable as a pre-filled email rather than lost.
 */
export function mailtoHref(payload) {
  const body = [
    `Day: ${payload.date}`,
    `Time: ${payload.time}`,
    `Plan: ${payload.plan}`,
    `Note: ${payload.note}`,
    '',
    `Wordle solved: ${payload.wordle_solved}`,
    `Wordle attempts: ${payload.wordle_attempts}`,
    payload.wordle_grid,
    '',
    `Started: ${payload.started_at}`,
    `Submitted: ${payload.submitted_at}`,
  ].join('\n');

  return `mailto:${encodeURIComponent(OWNER_EMAIL)}`
    + `?subject=${encodeURIComponent(payload.subject)}`
    + `&body=${encodeURIComponent(body)}`;
}
