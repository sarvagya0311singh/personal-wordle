# Deploying

Static files, no build step. Vercel serves the repo root as-is.

---

## 1. Web3Forms key — already done ✅

The key is set in [`js/config.js`](js/config.js) and a real submission has been
confirmed accepted by the API. Nothing to do here unless you change the destination.

Web3Forms decides where mail goes **from the access key alone** — you cannot put a
destination address in the request. That is deliberate on their side, otherwise anyone
could use it as a spam relay. To send to a different address, create a new key for it
at [web3forms.com](https://web3forms.com) and swap it in:

```js
export const WEB3FORMS_KEY = 'your-new-uuid';
```

If the key is ever blanked, the app falls back to development mode: it skips the
network, logs the payload to the console, and the Sent screen shows a warning that
nothing was emailed. That warning is only visible while the key is missing.

**On the key being public:** it is visible in page source by design. It only permits
submitting to your form — it cannot read anything back. The practical risk is someone
scraping it and pushing junk into your inbox; the honeypot field blocks naive bots, and
you can rotate the key if it ever becomes a problem.

`OWNER_EMAIL` in the same file *is* your real address, and it is also visible in page
source. It is used only to address the `mailto:` fallback when a network send fails.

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
| `WEB3FORMS_KEY` | Where submissions go — the destination is baked into the key |
| `OWNER_EMAIL` | Only used to address the `mailto:` fallback if the network send fails. Visible in page source |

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
| `/?failsend` | Forces the submission to fail, so you can check the Retry button and the `mailto:` fallback. Works with or without a key |

**You do not need to deploy to test the email.** `api.web3forms.com` accepts browser
requests from a `localhost` origin, so once the key is pasted a real submission from
`http://localhost:8000` lands in your inbox (check spam on the first one).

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
