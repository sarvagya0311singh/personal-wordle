// Wordle scoring. The two-pass structure below is the whole point of this file.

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

// Best-known status wins: a letter once marked correct never downgrades to
// present or absent because of a later guess.
const RANK = { absent: 0, present: 1, correct: 2 };

/** Map of letter → best status across every guess so far, for the keyboard. */
export function letterStatuses(guesses, answer) {
  const best = new Map();
  for (const guess of guesses) {
    const marks = markGuess(guess, answer);
    guess.toUpperCase().split('').forEach((ch, i) => {
      const next = marks[i];
      const current = best.get(ch);
      if (!current || RANK[next] > RANK[current]) best.set(ch, next);
    });
  }
  return best;
}

const EMOJI = { correct: '🟩', present: '🟨', absent: '⬜' };

export function emojiRow(marks) {
  return marks.map((m) => EMOJI[m]).join('');
}

/** The shareable block stored on state for the step-08 email. */
export function buildEmojiGrid(guesses, answer, maxGuesses, solved) {
  const score = solved ? guesses.length : 'X';
  const rows = guesses.map((g) => emojiRow(markGuess(g, answer)));
  return [`Wordle-ish ${score}/${maxGuesses}`, ...rows].join('\n');
}

// ---------------------------------------------------------------------------
// Self-check — the SPEC §6 table. Runs only for ?selftest, never on the normal
// path, which is why the console calls here are deliberate.

const CASES = [
  ['SUPER', 'SUPER', 'GGGGG'],
  ['SUPER', 'PURSE', 'YGYYY'],
  ['SUPER', 'EERIE', 'Y-Y--'],
  ['SUPER', 'SPEED', 'GY-G-'],
  ['SUPER', 'ROUSE', 'Y-YYY'],
  ['SUPER', 'ZZZZZ', '-----'],
  ['ALLOY', 'LLAMA', 'YGY--'],
  ['ABBEY', 'BABES', 'YYGG-'],
];

const SHORT = { correct: 'G', present: 'Y', absent: '-' };

export function runSelfTest() {
  let passed = 0;
  console.info('markGuess self-test');
  for (const [answer, guess, expected] of CASES) {
    const actual = markGuess(guess, answer).map((m) => SHORT[m]).join('');
    const ok = actual === expected;
    if (ok) passed++;
    const line = `${ok ? 'PASS' : 'FAIL'}  ${answer} / ${guess}  expected ${expected}  got ${actual}`;
    if (ok) console.info(line); else console.error(line);
  }
  console.info(`${passed}/${CASES.length} passing`);
  return { passed, total: CASES.length };
}
