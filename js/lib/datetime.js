// Date and time helpers. Everything here works in LOCAL time on purpose:
// toISOString() converts to UTC and reports the wrong day for anyone east of
// Greenwich before their UTC offset has elapsed — IST included.

const pad = (n) => String(n).padStart(2, '0');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** A Date → 'YYYY-MM-DD' using its local date parts. */
export function toLocalISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 'YYYY-MM-DD' for today, or today plus `days`. */
export function localDateOffset(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalISODate(d);
}

/** Parse 'YYYY-MM-DD' as a LOCAL date. new Date(str) would read it as UTC. */
export function parseLocalDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** '2026-10-04' → 'Saturday, 4 October 2026' */
export function prettyDate(iso) {
  if (!iso) return '';
  const d = parseLocalDate(iso);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** '2026-10-04' → 'Saturday, 4 October' — the recap voice, no year. */
export function prettyDateShort(iso) {
  if (!iso) return '';
  const d = parseLocalDate(iso);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** '18:30' → '6:30 PM' */
export function prettyTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${h % 12 || 12}:${pad(m)} ${suffix}`;
}

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Every slot from start to end inclusive, as { value: '18:30', label: '6:30 PM' }. */
export function timeSlots(start, end, stepMinutes) {
  const slots = [];
  for (let t = toMinutes(start); t <= toMinutes(end); t += stepMinutes) {
    const value = `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
    slots.push({ value, label: prettyTime(value) });
  }
  return slots;
}
