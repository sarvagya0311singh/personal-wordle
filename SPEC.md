# SPEC.md — Wordle Date Invite

The full specification. `CLAUDE.md` holds the project rules; this file holds the
behaviour. **This describes the site as built**, not as originally planned — where the
two diverged, the built behaviour won and the reasoning is noted inline.

---

## 1. Flow overview

Eight screens, strictly linear, one visible at a time:

```
1 wordle    → solve (or exhaust 6 guesses) to unlock Continue
2 ask       → "Will you go on a date with me?" YES / runaway NO
3 confirm   → "WAIT YOU ACTUALLY SAID YES??" + confetti
4 schedule  → pick a day + pick a time
5 plan      → pick one of six date plans
6 summary   → recap + "OK I accept"
7 punchline → "One small fee" — ₹499 Date Agreement™ (fake) → submits
8 sent      → "Just kidding — nothing was charged" + confirmation
```

There is no back navigation except a decorative "Go back" link on screen 7, which
returns to screen 6.

---

## 2. Configuration (`js/config.js`)

Everything the owner might reasonably want to change. Screens never hardcode these.

```js
export const SECRET_WORD = 'ADORE';           // 5 letters, A–Z, case-insensitive
export const MAX_GUESSES = 6;
export const RECIPIENT_NAME = 'Sarvagya';     // used in the Wordle messages only
export const HERO_IMAGE = 'assets/hero.jpg';  // '' → 🐶 emoji placeholder
export const CONFIRM_MEDIA = 'assets/dog.gif'; // screen 3 tile; '' → 🎉 emoji
export const WEB3FORMS_KEY = 'f5614309-…';     // set; routes mail by key alone
export const OWNER_EMAIL = 'psarvagyasingh@gmail.com'; // mailto: fallback only
export const FEE_LABEL = '₹499';              // display text only — nothing is charged

export const PLANS = [
  { id: 'painting', label: 'Painting Date',    emojis: ['🎨', '🖌️', '🏞️'] },
  { id: 'gallery',  label: 'Art Gallery Date', emojis: ['🏛️', '🖼️', '🗿'] },
  { id: 'movie',    label: 'Movie Date',       emojis: ['🎬', '🍿', '🎟️'] },
  { id: 'cafe',     label: 'Café Hopping',     emojis: ['☕', '🥐', '🍰'] },
  { id: 'arcade',   label: 'Arcade Date',      emojis: ['🎳', '🎱', '⛸️'] },
  { id: 'cricket',  label: 'Cricket Turf',     emojis: ['🏏', '🏟️', '🏆'] },
];

export const TIME_START = '12:00';            // first slot
export const TIME_END   = '23:00';            // last slot
export const TIME_STEP  = 30;                 // minutes
export const STORAGE_KEY = 'wdi.state.v2';
```

`RECIPIENT_NAME` feeds **only** the two Wordle messages (§6). The Ask heading is
deliberately generic: personalising it makes the string long enough that the
single-line rule (§7) would shrink it to ~13px on a phone.

`validateConfig()` checks `SECRET_WORD` at startup — exactly 5 characters, A–Z only.
If it fails, `main.js` renders an error card instead of the app rather than failing
silently.

---

## 3. State (`js/state.js`)

```js
{
  wordle: {
    guesses: [],        // uppercase 5-letter strings
    solved: false,
    revealed: false,    // ran out of guesses without solving
    unlocked: false,    // Continue is enabled
    emojiGrid: ''       // shareable result block, built for the email
  },
  schedule: { date: null, time: null },   // '2026-10-04', '18:30'
  plan: null,                             // plan id
  note: '',                               // optional free text on the summary
  startedAt: null,                        // ISO string
  submittedAt: null,
  screen: null                            // furthest screen reached — resume point
}
```

Persist to `localStorage` under `STORAGE_KEY` on every mutation. Restore on load and
resume at `screen`. Visiting `?reset` (or `?fresh`) clears storage and starts over.

**Bump the key version on any breaking shape change.** `v1` → `v2` happened when the
cuisine picker became the plan picker: a half-restored `v1` blob would have left her on
a screen id that no longer exists, with a dead selection.

Wrap every `localStorage` read and write in `try/catch`. Private browsing can throw,
and the site must work with storage completely unavailable — it just won't resume.

---

## 4. Design tokens (`styles/tokens.css`)

Soft cream-to-blush palette, deep plum ink, magenta accent.

```css
:root {
  --bg-top:    #fdf6f0;
  --bg-bottom: #f7dfe6;
  --card:      #fdfbf7;
  --ink:       #5b2233;
  --ink-soft:  #8a5c69;
  --accent:        #d4416f;
  --accent-strong: #b8325c;
  --tile-correct: #5b9c6b;
  --tile-present: #d9a441;
  --tile-absent:  #b6adb0;
  --tile-empty-border: #e3d3d8;
  --radius-card: 22px;
  --radius-pill: 999px;
  --shadow-card: 0 18px 40px -18px rgba(91, 34, 51, 0.35);
  --font-display: 'Playfair Display', Georgia, serif;
  --font-body: 'Inter', system-ui, -apple-system, sans-serif;
}
```

Load Playfair Display (600, 700) and Inter (400, 500, 600) from Google Fonts with
`display=swap` and a `preconnect`. Keep to those weights — this is a phone-first page.

**Do not add a dark mode.** The design is a single warm light theme by intent.

**Background:** the page gradient plus 12 floating `♥` and `✿` glyphs, absolutely
positioned at randomised offsets, drifting upward on a slow CSS `@keyframes` loop with
staggered delays. `pointer-events: none`, low opacity, removed entirely under
`prefers-reduced-motion` (both in CSS and by `startHearts()` bailing early).

**Card:** every screen is one centred card — `--card` background, `--radius-card`,
`--shadow-card`, `max-width: 34rem`, with `min-height: 100dvh` on the shell and
`env(safe-area-inset-*)` padding.

**Buttons:** pill-shaped, `--accent` fill, white text, no border, subtle press-down
transform. Disabled state at 45% opacity with `cursor: not-allowed`.

### Single-line headings

Three headings are pinned to one line (§7, §8, §14). Each sizes itself against its
**card**, not the viewport:

```css
.card--ask { container-type: inline-size; }
.ask__heading {
  white-space: nowrap;
  font-size: clamp(0.9rem, 4.6vw, 1.85rem);  /* fallback: no container queries */
  font-size: min(5.85cqw, 1.85rem);
}
```

`vw` alone does not work — the card stops growing at `34rem`, so a viewport-relative
size keeps climbing past that and overflows. Each keeps **~7–10% headroom** rather than
a snug fit: Apple Color Emoji renders wider than Chrome's, and `nowrap` cannot recover
from an overflow.

| Heading | Coefficient | Cap |
|---|---|---|
| Ask | `5.85cqw` | `1.85rem` |
| Confirm | `5.4cqw` | `1.7rem` |
| Sent | `5.3cqw` | `1.6rem` |

---

## 5. Router (`js/router.js`)

Registers screens in order. `go(id)` unmounts the current screen (calling `onLeave`),
renders the next, appends it, calls `onEnter`, persists `state.screen`, and scrolls to
top.

Transition: outgoing screen fades out and slides up 8px over 180ms; incoming fades in
and slides up from 8px over 220ms. Under `prefers-reduced-motion`, swap instantly.

Two guards on the exit animation, both load-bearing:

- **`animationend` bubbles.** Ignore events whose `target` is not the leaving card, or
  a child animation (a tile flip, a button pulse) will swap the screen early.
- **A backgrounded tab freezes CSS animations,** so `animationend` may never fire. A
  `setTimeout` races it; whichever fires first wins. Without this the router deadlocks
  with `busy = true` and navigation dies for the rest of the session.

---

## 6. Screen 1 — Wordle

### Layout (top to bottom)

1. Small header: `A Word First 💌`
2. Sub-line: `Guess the word to unlock what I actually wanted to ask`
3. Grid: 6 rows × 5 tiles
4. Message area — **two lines reserved**, so nothing jumps when a message appears
5. On-screen keyboard
6. Continue button — **disabled until unlocked**

The message area reserves two lines, not one: the longest messages wrap at 320px, and
reserving only one line shunts the grid down the moment one appears.

### Grid

```css
--tile: min(14vw, 62px, (100dvh - 366px) / 6);
```

The third term is what actually makes six rows plus a keyboard fit 320×568 — with only
`min(14vw, 62px)` the screen overflows by 20px. `366px` is the measured height of
everything that is not the grid. On any phone larger than 320px the third term never
binds. A `@media (max-height: 620px)` block trims shell and card padding further.

- Square tiles, `aspect-ratio: 1`.
- Empty tile: transparent with `--tile-empty-border`.
- Filled but unsubmitted: darker border, a brief 100ms pop scale on entry.
- Submitted: background colour per result, white text, no border.

### Keyboard

Three rows: `QWERTYUIOP` / `ASDFGHJKL` / `⏎ZXCVBNM ⌫`.

Keys are `<button>` elements, **min 40px tall**, tight gaps. This is the one documented
exception to the 44px tap-target floor in §15 — ten keys cannot be 44px wide on a 320px
screen.

**Keys are tinted** with the best-known status for each letter, using the same tokens as
the tiles. Priority is `correct > present > absent`: a letter once marked green never
downgrades because a later guess placed it badly. Tints are reapplied after each reveal
settles and on restore after a refresh.

Also listen for `keydown` on `document` so desktop users can type: A–Z, `Enter`,
`Backspace`. Ignore events when a modifier key is held. Remove the listener in
`onLeave`.

**No `<input>` element exists on this screen.** See `CLAUDE.md`.

### Input rules

- Letters append to the current row until it holds 5.
- Backspace removes the last letter of the current row.
- Enter submits only when the row holds exactly 5 letters; otherwise shake the row
  and show `5 letters, please 🙂`.
- **No dictionary check.** Any 5 letters are a valid guess, by design.
- Input is locked while the reveal animation plays, and after the game ends.

### Scoring — `js/lib/wordle.js`

This is the highest-risk function in the project. Two passes, exactly:

```js
export function markGuess(guess, answer) {
  guess = guess.toUpperCase();
  answer = answer.toUpperCase();
  const result = new Array(5).fill('absent');
  const pool = answer.split('');

  // Pass 1 — exact matches, and consume that letter from the pool so a
  // duplicate elsewhere in the guess can't also claim it.
  for (let i = 0; i < 5; i++) {
    if (guess[i] === pool[i]) { result[i] = 'correct'; pool[i] = null; }
  }

  // Pass 2 — present-but-misplaced, only against letters still unconsumed.
  for (let i = 0; i < 5; i++) {
    if (result[i] === 'correct') continue;
    const j = pool.indexOf(guess[i]);
    if (j !== -1) { result[i] = 'present'; pool[j] = null; }
  }

  return result;
}
```

A single-pass `answer.includes(letter)` implementation is the classic wrong version:
it paints both Ls yellow in `ALLOY`/`LLAMA`. Do not write that.

**These cases must pass** (G = correct, Y = present, `-` = absent). They pass an
explicit answer to `markGuess`, so they are independent of `SECRET_WORD` and stay valid
whatever the word is set to:

| Answer | Guess | Expected |
|--------|-------|----------|
| SUPER  | SUPER | `GGGGG` |
| SUPER  | PURSE | `YGYYY` |
| SUPER  | EERIE | `Y-Y--` |
| SUPER  | SPEED | `GY-G-` |
| SUPER  | ROUSE | `Y-YYY` |
| SUPER  | ZZZZZ | `-----` |
| ALLOY  | LLAMA | `YGY--` |
| ABBEY  | BABES | `YYGG-` |

`runSelfTest()` runs these only when the URL contains `?selftest`, logging pass/fail per
case. The console calls there are deliberate and unreachable on the normal path.

### Reveal animation

On submit, flip tiles one at a time, 300ms each, 100ms apart — the tile scales to 0 on
the Y axis, swaps to its result colour at the midpoint, scales back. Input stays locked
until the last tile settles. Under reduced motion, apply colours instantly.

### Win

All five correct → message below, brief confetti burst, `wordle.solved = true`,
`wordle.unlocked = true`, Continue enables and gently pulses once.

```
Sarvagya, I think Wordle just described you 🥰
```

### Loss — important

After `MAX_GUESSES` failed attempts:

```
Okay Sarvagya, I'll pretend I didn't see that attempt 😂
```

- Set `wordle.revealed = true` and **`wordle.unlocked = true` anyway.**
- Continue label becomes `Let's move on →`
- **The answer is not revealed.** Losing is a joke, not a lesson.

**The date is never blocked behind the game.** Someone who can't guess the word must
still reach the invitation.

Both messages drop the name cleanly when `RECIPIENT_NAME` is `''`
(`I think Wordle just described you 🥰`).

### Emoji grid

Build a shareable result string for the email:

```
Wordle-ish 3/6
⬜⬜⬜⬜⬜
⬜⬜⬜⬜⬜
🟩🟩🟩🟩🟩
```

`correct` → 🟩, `present` → 🟨, `absent` → ⬜. The header is `N/6` when solved and
`X/6` when not. Stored on `state.wordle.emojiGrid`.

---

## 7. Screen 2 — The Ask

### Content

- Hero: if `HERO_IMAGE` is set, an `<img>` at 120×120, `border-radius: 18px`,
  `object-fit: cover`. If empty, a 🐶 emoji at ~72px inside a matching rounded tile.
- Heading (`--font-display`): `🌸 Will you go on a date with me? 🌸` — always this,
  on **one line** (§4). It does not use `RECIPIENT_NAME`.
- Two buttons, **YES above NO**, both styled identically.

### The two buttons

YES and NO share one class and one appearance — same fill, size, radius, weight. The
choice has to look genuinely even right up until she reaches for it. Their widths are
matched at runtime so the stack is a clean column.

Both are `position: absolute` inside a `position: relative` playfield with an explicit
height (264px, 300px at ≥420px), so the layout never reflows as NO moves.

The pair sits **high** in the playfield, not centred. Now that NO is full button width,
the keep-out band around YES spans the whole field, so everything below YES is the only
room NO has to run in — centring the pair would halve it.

### The runaway NO button

**Desktop — proximity dodge.** Listen for `mousemove` on the playfield. When the cursor
comes within 90px of the button's centre, move it. Proximity beats `mouseenter` because
it never lets the cursor land on the button at all.

**Mobile — teleport on touch.** Listen for `touchstart` on the button with
`{ passive: false }` and call `preventDefault()`, then move it. Because `preventDefault`
on `touchstart` suppresses the synthesised `click`, the tap lands on nothing and the
button is already elsewhere. Tap where it went, and it jumps again.

Also bind `click` as a final safety net: if a click ever does land, move instead of
acting.

**Track the position in a variable.** Never read it back with `offsetLeft` — that
reports the *rendered* position, which lags the target mid-transition. A stale origin
breaks both the proximity test and the minimum-jump test, and makes a single mouse
sweep re-trigger every frame of the flight.

A cooldown equal to the move duration keeps one gesture to one dodge.

**Choosing the new position:**

1. Candidate = random point inside the playfield, inset by the button's own size so it
   can never clip outside.
2. Reject if the resulting rect overlaps the YES button's rect plus a 12px margin —
   it must never cover the real control.
3. Reject if it's within 90px of the previous position — the jump must be visibly large.
4. Try up to 30 candidates; if none passes, take the furthest valid corner. If no corner
   is valid either, stay put rather than land on YES.

Transition: 160ms `cubic-bezier(.2,.8,.2,1)` on `left`/`top`. Instant under reduced
motion.

**It never gives up.** There is no dodge limit and the button is never removed — it
runs forever. (An earlier draft removed it after five dodges; that was cut.)

**Accessibility:** `tabindex="-1"` and `aria-hidden="true"` on the NO button. It is
decoration. YES is the only real control and must be reachable by keyboard.

Clicking YES advances to screen 3.

---

## 8. Screen 3 — Confirm

- Confetti burst on enter (`canvas-confetti`, two bursts ~250ms apart, pinks and creams,
  `disableForReducedMotion: true`). Fires once per entry, guarded by a flag.
- A celebration tile at the top from `CONFIRM_MEDIA` — a GIF, JPG or PNG at 132×132,
  `border-radius: 22px`, `object-fit: cover`, with a spring-in "cheer" animation. Falls
  back to a 🎉 emoji tile if the constant is empty **or the file fails to load**, so a
  typo'd filename never shows a broken image.
- Heading: `WAIT YOU ACTUALLY SAID YES?? 😭` — one line (§4)
- Sub-line, italic: `I was so ready for you to say no 😅`
- Button: `Okay okay! →`

`onLeave` clears pending timers and calls `confetti.reset()` so no canvas or scheduled
burst leaks into the next screen.

---

## 9. Screen 4 — Schedule

- Heading: `So… when are you free?`
- **Pick a Day 📅** — `<input type="date">`, `min` set to today's local date,
  `max` at today + 90 days.
- **What Time? ⏰** — `<select>` built from `TIME_START`/`TIME_END`/`TIME_STEP`.
  Values are 24-hour (`18:30`), labels are 12-hour (`6:30 PM`).
  First option: `Select a time…`, disabled and selected by default.
- Button `Set the date! ♥` — disabled until both are chosen.

Both controls need `font-size: 16px` minimum and full-width, 48px-tall touch targets.
Use the **native** pickers — the OS date and time wheels are genuinely better than
anything custom here.

### The UTC trap — `js/lib/datetime.js`

Every date helper works in **local** time on purpose. `toISOString()` converts to UTC
and reports the wrong day for anyone east of Greenwich before their offset has elapsed.
In IST (UTC+5:30) at 00:30 local on 2026-09-21:

- `toISOString().slice(0,10)` → `2026-09-20` ✗ — today becomes unselectable
- `toLocalISODate()` → `2026-09-21` ✓

`parseLocalDate()` exists for the same reason in reverse: `new Date('2026-10-04')`
parses as UTC midnight, which shifts the day west of Greenwich.

---

## 10. Screen 5 — Date plan

- Heading: `What should we do? ✨`
- Sub-line: `Pick your vibe`
- Grid from `PLANS`: 2 columns on phones, 3 at ≥560px.
- Each card is a `<button>` split **70 / 30** (`grid-template-rows: 7fr 3fr`): the emoji
  cluster fills the top, the label sits in a fixed band beneath, so cards stay aligned
  whatever the label's length. Minimum height 116px.
- Every card shows its full `emojis` array, sized to fit the card width.
- Single select. Selected card gets a 2px `--accent` border, a soft accent-tinted
  background and a 2px lift. `aria-pressed` conveys selection to assistive tech.
- Button `Looks good →` — disabled until one is chosen.

Adding or removing a `PLANS` entry must require no other edit.

---

## 11. Screen 6 — Summary

- Heading, on **exactly three lines at every width**:

  ```
  Glad you didn't say no.
  Be ready by <time>,
  I'm coming to get you 🚗
  ```

  The breaks are `<br>` elements in the markup, not CSS wrapping, so the phrasing is
  identical on a phone and on a wide desktop card. The time also sits in a `nowrap`
  span so it can never split across a line.
- Italic P.S.: `Normal people text. I made a website for you. No big deal.`
- A recap block listing the chosen day, time and plan — built with `textContent`, never
  interpolated HTML.
- Optional free-text field: `Anything I should know? (optional)` — a `<textarea>`,
  3 rows, `maxlength="300"`, bound to `state.note`. `font-size: 16px`.
- A row of five ♥ glyphs.
- Button: `OK I accept 😍`

---

## 12. Screen 7 — Punchline

- Heading (`--font-display`): `One small fee`
- Body, small and deadpan: `To confirm your acceptance of this date, please complete
  the following transaction. Totally normal.`
- A bordered line-item row: left `Date Agreement™`, right `FEE_LABEL` in accent colour.
  Beneath, tiny: `One-time fee · non-refundable · absolutely worth it`
- Primary button: `Pay ₹499 & confirm 💸`
- Below it, a small muted `Go back` link → screen 6.

**What the button actually does:** nothing financial. No card form, no redirect, no
processor. It sets `state.submittedAt`, POSTs the collected data to Web3Forms, and
advances to screen 8. See §13.

Button states: idle → `Sending… 💌` with the button disabled and a small spinner →
success (advance) or error (see below).

---

## 13. Submission — Web3Forms

```js
const payload = {
  access_key: WEB3FORMS_KEY,
  subject: `💌 She said yes — ${prettyDate} at ${prettyTime}`,
  from_name: 'Date Invite',
  botcheck: '',                     // honeypot, must stay empty
  date: prettyDate,                 // 'Saturday, 3 October 2026'
  time: prettyTime,                 // '8:30 PM'
  plan: planLabel,                  // 'Movie Date'
  note: state.note || '(none)',
  wordle_solved: state.wordle.solved ? 'Yes' : 'No',
  wordle_attempts: state.wordle.solved
    ? `${state.wordle.guesses.length}/${MAX_GUESSES}`   // '3/6'
    : `X/${MAX_GUESSES}`,                               // 'X/6'
  wordle_grid: emojiGrid,
  started_at: state.startedAt,
  submitted_at: state.submittedAt,
  user_agent: navigator.userAgent,
};

const res = await fetch('https://api.web3forms.com/submit', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify(payload),
  signal: controller.signal,
});
const data = await res.json();
if (!data.success) throw new Error(data.message || 'submit failed');
```

The Wordle result is split across two fields on purpose: a plain Yes/No, and the attempt
count in standard Wordle notation (`3/6` solved on the third guess, `X/6` never solved).

Also include a hidden honeypot `<input name="botcheck">` styled off-screen (not
`display:none`, which some bots detect). If it's ever non-empty, silently succeed
without sending.

**Guards:**

- Ignore repeat clicks while a request is in flight, and after a successful send.
- 15-second timeout via `AbortController`.

**Failure handling — do not lose her answers.** On error:

- Keep state in `localStorage`.
- Show: `Hmm, that didn't send. Try again?` with a **Retry** button.
- Also offer a `mailto:` fallback link addressed to `OWNER_EMAIL`, with subject and
  body pre-filled from the same data, so the information survives even if the network
  never cooperates.

`OWNER_EMAIL` is used **only** for that fallback. Web3Forms routes by access key alone
and rejects any destination in the payload — that is what keeps the address out of the
normal send path. The fallback necessarily exposes it in page source.

**If `WEB3FORMS_KEY` is empty:** skip the network call, log the payload to the console,
and advance to screen 8 as if it succeeded. This keeps the flow testable before the key
exists.

---

## 14. Screen 8 — Sent

- A 💌 tile
- Heading: `Just kidding — nothing was charged 😭` — one line (§4)
- Body: `Your ₹499 has been generously waived. See you <day> at <time> — <plan> 🎉`
- Small italic line: `(I got your answers. See you soon.)`
- No further buttons. This is the end.

The em dash before the plan is deliberate: `for Cricket Turf` reads badly, and no single
preposition works for all six labels.

The "nothing was charged" line is **not optional**. The fake fee is a joke and the
punchline needs to land immediately, in the same breath.

---

## 15. Mobile and responsive requirements

- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`
  — **without** `user-scalable=no` or `maximum-scale`. Prevent input zoom with
  `font-size: 16px` on controls instead.
- Use `100dvh`, not `100vh`, for the full-height shell.
- `env(safe-area-inset-*)` padding on the shell, so nothing hides behind the notch or
  home indicator.
- `-webkit-tap-highlight-color: transparent` and `touch-action: manipulation` on
  buttons to kill the 300ms delay and the grey flash.
- `overscroll-behavior-y: none` on the shell to stop rubber-banding.
- Every tap target ≥ 44×44px, **except the Wordle keyboard keys** at 40px tall — ten
  keys cannot be 44px wide on a 320px screen (§6).
- Must be verified at: **320×568** (smallest realistic), **390×844** (iPhone),
  **430×932** (large phone), **768** (tablet), **1280** (desktop).
- The Wordle screen must fit at 320×568 **without vertical scrolling** — it's the
  tightest layout in the project.

---

## 16. Out of scope

Do not build any of these unless explicitly asked later:

- Dictionary validation of guesses
- Daily rotating words, streaks, or statistics
- Dark mode
- Back navigation between screens (beyond the one decorative link on screen 7)
- Analytics, cookies, or any tracking
- A backend, database, or serverless function
- Real payments of any kind
