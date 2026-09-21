# Deploying

Static files, no build step. Vercel serves the repo root as-is.

---

## 1. Paste your Web3Forms key first

**Do this before deploying**, or the first real submission is only logged to the console.

1. Go to [web3forms.com](https://web3forms.com) and enter the email address where you
   want her answers to land.
2. They email you an **Access Key** (a UUID).
3. Put it in [`js/config.js`](js/config.js):

   ```js
   export const WEB3FORMS_KEY = 'paste-your-uuid-here';
   ```

The key is visible in page source. That is by design and it is safe — it only permits
submitting to *your* form. **Your actual email address never appears in the code.**

While the key is `''` the app runs in development mode: it skips the network entirely,
logs the payload to the console, and advances to the Sent screen as though it worked.

---

## 2. Push to GitHub

```bash
git init
git add .
git commit -m "Wordle date invite"
git branch -M main
git remote add origin git@github.com:<you>/<repo>.git
git push -u origin main
```

If the repo is public, anyone can read `SECRET_WORD` in `js/config.js`. Use a private
repo if that bothers you — Vercel imports private repos fine.

---

## 3. Import on Vercel

1. [vercel.com/new](https://vercel.com/new) → import the repo.
2. **Framework Preset: `Other`**
3. **Build Command:** leave empty (toggle the override off if it is filled in)
4. **Output Directory:** leave empty — the repo root *is* the site
5. **Install Command:** leave empty
6. Deploy.

There is no `package.json`, so Vercel will not try to run a build. If it ever does,
one of the three fields above got filled in.

---

## 4. Custom domain

Vercel project → **Settings → Domains → Add**.

- **Domain bought at Vercel:** it configures itself.
- **Domain elsewhere:** add the records Vercel shows you at your registrar —
  usually an `A` record for the apex pointing at `76.76.21.21`, and a `CNAME` for
  `www` pointing at `cname.vercel-dns.com`. DNS can take up to an hour.

HTTPS is issued automatically once DNS resolves.

---

## 5. Changing things after launch

Everything tunable is at the top of [`js/config.js`](js/config.js):

| Constant | What it does |
|---|---|
| `SECRET_WORD` | The answer. **Exactly 5 letters, A–Z.** |
| `MAX_GUESSES` | Rows on the grid |
| `RECIPIENT_NAME` | The name used in the two Wordle messages. `''` drops the name and the wording still reads correctly |
| `HERO_IMAGE` | `''` shows the 🐶 emoji; set to `assets/hero.jpg` to use a photo |
| `CONFIRM_MEDIA` | Screen 3's celebration tile — a `.gif`, `.jpg` or `.png` in `assets/`. An animated GIF works as-is; `''` falls back to 🎉 |
| `PLANS` | The six date plans — add or remove freely, the grid follows. Each has an `emojis` array shown on the card |
| `TIME_START` / `TIME_END` / `TIME_STEP` | The time dropdown range |
| `FEE_LABEL` | The joke fee on screen 7 — display text only, nothing is charged |
| `WEB3FORMS_KEY` | Where submissions go |

To change the word:

```bash
# edit SECRET_WORD in js/config.js, then
git add js/config.js && git commit -m "New word" && git push
```

Vercel redeploys on push. If the word is not exactly 5 letters A–Z, the app renders an
error card instead of the game rather than failing silently — so check the live site
after changing it.

**She may have a stale game in progress.** State is cached in `localStorage`, so after
changing the word send her the link with `?reset` on the end once:
`https://your-domain.com/?reset`

---

## Testing before you ship

| URL | What it does |
|---|---|
| `/` | Normal flow, resumes where she left off |
| `/?reset` | Clears saved state and starts over |
| `/?selftest` | Logs the 8 Wordle scoring cases to the console — all must pass |

Locally:

```bash
python3 -m http.server 8000
```

ES modules will not load over `file://`, so you do need the server.

To test on your phone on the same Wi-Fi, find your machine's LAN IP
(`ipconfig getifaddr en0` on macOS) and open `http://<that-ip>:8000`.

---

## A note on the fee

The `₹499 Date Agreement™` on screen 7 is a joke (the amount is `FEE_LABEL` in
`js/config.js` — display text only). It charges nothing, collects nothing,
and touches no payment processor — the button submits the form and moves on. The very
next screen says so in its first line.

There is no card field, no CVV field, no UPI field and no bank field anywhere in this
codebase. Keep it that way.
