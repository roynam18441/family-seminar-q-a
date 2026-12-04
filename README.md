# Family Seminar Q&A — 가정 세미나 Q&A

Real-time anonymous Q&A for the live family seminar
**[가정 세미나 Q&A] 예배의 회복, 가정의 회복 "무엇이든 물어보세요!"**

Attendees submit questions from their phones, the questions appear on the
stage screen within ~2 seconds (polling, no refresh), and a moderator can
search, delete, and clear questions from a PIN-protected admin page.

No build step: this is a static site served by one Cloudflare Worker
(`src/worker.js`, static assets + `/api/questions`) backed by a D1 database.
The original Pages Function (`functions/api/questions.js`) is kept as an
alternative implementation of the same API.

## Routes

| Path | What it is |
|---|---|
| `/` | Main projector display — optimized for the 1920×640 stage screen. Dark, high contrast, live counter, card grid, click a card for spotlight mode. |
| `/ask` | Mobile-first question submission page. |
| `/questions` | Same submission page as `/ask` — this is the URL the printed QR code points to (`familyseminar.nfcnyc.org/questions`), so the URL stays `/questions`. |
| `/admin` | Moderation page. Simple PIN gate: **1234** (client-side check in `admin/index.html`, meant as a convenience lock for the live event, not strong security). Search, category filter, per-question delete, and Clear All with a confirmation modal. |
| `/api/questions` | JSON API (Cloudflare Worker `src/worker.js`, D1 binding `DB`). `GET` list · `POST {text, category}` create · `DELETE ?id=…` delete one · `DELETE ?all=1` clear all. |

## Files

```
index.html                  Main display (/)
ask/index.html              Submission page (/ask)
questions/index.html        Submission page (/questions, same as /ask)
admin/index.html            Admin page (/admin)
assets/qna.js               Shared data layer (API + localStorage fallback)
src/worker.js               Worker entry point: /api/questions + static assets
functions/api/questions.js  Pages Function version of /api/questions (alternative)
schema.sql                  D1 table schema
wrangler.toml               Cloudflare config: Worker, assets, and D1 binding
```

If the API is unreachable (plain GitHub Pages preview, local file, etc.),
the pages fall back to `localStorage` so the design can be tested on a
single device. With the API live, every open screen polls every ~2 seconds
and stays in sync.

## Local preview

Any static server works, e.g.:

```bash
npx serve .
# or
python3 -m http.server 8080
```

Then open `/`, `/ask` (or `/questions`), and `/admin`. Without the
Cloudflare backend the pages use the localStorage fallback.

For a full local run including the API, use Wrangler (see below) with a
local D1 database: `npx wrangler dev`

## Cloudflare deployment (step by step)

This repo deploys as a **Cloudflare Worker with static assets** — the
project's deploy command is `npx wrangler deploy`. (Do not create it as a
Pages project; a Pages-layout deploy is what produced the
"Missing entry-point to Worker script" build error on 2026-12-04.)

1. **D1 database** — `family-seminar-db` is already created and its ID is
   already set in `wrangler.toml` (binding `DB`). Nothing to do here.

2. **Create the table** (optional)
   - In the D1 console for `family-seminar-db`, run the contents of
     `schema.sql`, or: `npx wrangler d1 execute family-seminar-db --file=./schema.sql`
   - The API also creates the table automatically on its first request.

3. **Connect this repo to Cloudflare Workers**
   - Cloudflare dashboard → **Workers & Pages → Create → Worker →
     Connect to Git** (Import a repository) → select
     `roynam18441/family-seminar-q-a`.
   - Build command: *(leave empty)*. Deploy command: `npx wrangler deploy`.
   - Deploy. Every push to `main` redeploys automatically.

4. **Add the custom domain**
   - Worker → **Settings → Domains & Routes → Add → Custom domain** →
     `familyseminar.nfcnyc.org`.
   - Cloudflare adds the DNS record automatically if the `nfcnyc.org`
     zone is in the same account.
   - Wait for the certificate to become active, then test:
     - `https://familyseminar.nfcnyc.org/` — stage display
     - `https://familyseminar.nfcnyc.org/questions` — the QR-code URL (phone submission)
     - `https://familyseminar.nfcnyc.org/admin` — moderation (PIN 1234)

5. **Before the event**
   - Submit a test question from `/questions` on a phone and confirm it appears on `/` within a couple of seconds.
   - Delete it from `/admin`, or use **전체 삭제 (Clear All)** to start the session with an empty list.
