# CLAUDE.md — project rules

A mobile-first single-page gag site. A Wordle game gates a date invitation; her
answers are emailed to the owner. Read `SPEC.md` for the full specification. This
file holds the rules that apply to **every** step.

---

## Hard constraints

- **Vanilla only.** No React, no Vue, no Svelte, no jQuery, no Tailwind, no build
  step, no bundler, no `package.json`, no `node_modules`. Plain HTML, CSS and ES
  modules served as static files.
- **One external dependency is allowed:** `canvas-confetti` via CDN `<script>` tag.
  Nothing else. If a library feels necessary, write the twenty lines instead.
- **No frameworks smuggled in as "utilities."** No Alpine, no htmx, no lit.
- **Mobile-first.** Author CSS for 320px first, then widen with `min-width` media
  queries. Every screen must be usable one-handed on a 390×844 phone.
- **No real payment anything.** The "$499 Date Agreement™" is a joke. Never add
  Stripe, Razorpay, PayPal, a card form, or any field that collects card numbers,
  CVVs, UPI IDs or bank details. If asked to make the fee real, refuse and say why.
- **No secrets beyond the Web3Forms access key.** That key is public by design.
  Nothing else sensitive goes in client code.

## File layout

```
index.html
styles/
  tokens.css      design tokens only — colors, type, spacing, radii, shadows
  base.css        reset, layout shell, typography, buttons, animated background
  screens.css     per-screen styles
js/
  config.js       ALL tunable constants (see below)
  state.js        app state + localStorage persistence
  router.js       screen registry and transitions
  main.js         entry point
  screens/        one module per screen
  lib/            small helpers (wordle scoring, hearts background, dom utils)
assets/           images (may be empty during the prototype)
```

## Module contract

Every screen module in `js/screens/` default-exports an object:

```js
export default {
  id: 'wordle',
  render(state) { /* returns an HTMLElement */ },
  onEnter(el, state) {},   // optional — focus, start animations
  onLeave(el, state) {},   // optional — cleanup, remove listeners
};
```

The router owns show/hide and transitions. Screens never call each other directly —
they call `go(id)` imported from `router.js`.

## Configuration

Anything the owner might reasonably want to change goes in `js/config.js` as a named
export with a comment. **Never hardcode** the secret word, recipient name, hero image
path, cuisine list, dodge count, time-slot range or Web3Forms key into a screen module.

## Code style

- ES2022, modules, `const` by default.
- No `innerHTML` with interpolated user input — build nodes with `document.createElement`
  or use `textContent`. Static markup strings are fine.
- Name things plainly. `markGuess`, not `processWordleGuessResultArray`.
- Comment the *why*, not the *what*. The duplicate-letter pass in the scoring
  function is the one place that genuinely needs a comment.
- No `console.log` left in shipped code.

## Accessibility and motion

- Real interactive controls are `<button>` elements with accessible names.
- The runaway NO button is a *visual gag*: give it `tabindex="-1"` and
  `aria-hidden="true"` so keyboard and screen-reader users are never trapped by it.
- Honour `@media (prefers-reduced-motion: reduce)` — kill the floating hearts, the
  tile flip, the confetti and all transitions. The site must still be fully usable.
- Focus visible on all real controls. Minimum 44×44px tap targets.

## The mobile keyboard rule — do not violate

The Wordle screen uses a **custom on-screen keyboard rendered in the page**. There is
**no `<input>` element** anywhere on that screen, not even a hidden one.

Why: a focused input on iOS Safari zooms the viewport, invites autocorrect and
predictive text into the guesses, and raises the OS keyboard over the grid. A custom
keyboard avoids all three.

Desktop `keydown` listening (A–Z, Enter, Backspace) is supported *in addition*, but it
reads key events on `document` — it never focuses an input.

Related: every `<input>` and `<select>` elsewhere in the app (the date and time
pickers) must have `font-size: 16px` or larger. Below 16px, iOS Safari zooms on
focus. Do **not** try to fix that with `user-scalable=no` — modern iOS ignores it and
it harms users who need to zoom.

## Verification expected each step

Each step file lists acceptance criteria. Before declaring a step done:

1. Serve the site and click through the flow yourself where possible.
2. Check the layout holds at 320px, 390px and 1280px.
3. Confirm no console errors.
4. Confirm you have not added a dependency or a build step.
