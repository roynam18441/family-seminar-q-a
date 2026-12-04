# Family Seminar Q&A — 가정 세미나 Q&A

Real-time anonymous Q&A for the live family seminar
**[가정 세미나 Q&A] 예배의 회복, 가정의 회복 "무엇이든 물어보세요!"**

Attendees submit questions from their phones, the questions appear on the
stage screen within ~2 seconds (polling, no refresh), and a moderator can
search, delete, and clear questions from a PIN-protected admin page.

No build step: this is a static site plus one Cloudflare Pages Function
backed by a D1 database.

## Routes

| Path | What it is |
|---|---|
| `/` | Main projector display — optimized for the 1920×640 stage screen. Dark, high contrast, live counter, card grid, click a card for spotlight mode. |
| `/ask` | Mobile-first question submission page. |
| `/questions` | Same submission page as `/ask` — this is the URL the printed QR code points to (`familyseminar.nfcnyc.org/questions`), so the URL stays `/questions`. |
| `/admin` | Moderation page. Simple PIN gate: **1234** (client-side check in `admin/index.html`, meant as a convenience lock for the live event, not strong security). Search, category filter, per-question delete, and Clear All with a confirmation modal. |
| `/api/questions` | JSON API (Cloudflare Pages Function, D1 binding `DB`). `GET` list · `POST {text, category}` create · `DELETE ?id=…` delete one · `DELETE ?all=1` clear all. |

## Files

```
index.html                  Main display (/)
ask/index.html              Submission page (/ask)
questions/index.html        Submission page (/questions, same as /ask)
admin/index.html            Admin page (/admin)
assets/qna.js               Shared data layer (API + localStorage fallback)
functions/api/questions.js  Pages Function implementing /api/questions
schema.sql                  D1 table schema
wrangler.toml               Cloudflare config + D1 binding placeholder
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
local D1 database: `npx wrangler pages dev .`

## Cloudflare deployment (step by step)

1. **Create the D1 database**
   - Cloudflare dashboard → **Workers & Pages → D1 → Create database**, name it `family-seminar-db`.
   - Or from the CLI: `npx wrangler d1 create family-seminar-db`
   - Note the **database ID** it gives you.

2. **Create the table**
   - In the D1 console for `family-seminar-db`, run the contents of `schema.sql`, or:
     `npx wrangler d1 execute family-seminar-db --file=./schema.sql`
   - (Optional — the API also creates the table automatically on its first request.)

3. **Set the D1 binding**
   - Open `wrangler.toml` and replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` with the real database ID from step 1. Keep `binding = "DB"` and `database_name = "family-seminar-db"`.
   - If you deploy from the Cloudflare dashboard instead of Wrangler, also confirm under the Pages project → **Settings → Functions → D1 database bindings** that variable `DB` points to `family-seminar-db`.

4. **Connect this repo to Cloudflare Pages**
   - Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git** → select `roynam18441/family-seminar-q-a`.
   - Framework preset: **None**. Build command: *(leave empty)*. Build output directory: `/` (root).
   - Deploy. Every push to `main` redeploys automatically.

5. **Add the custom domain**
   - Pages project → **Custom domains → Set up a domain** → `familyseminar.nfcnyc.org`.
   - Cloudflare adds the DNS record automatically if the `nfcnyc.org` zone is in the same account; otherwise add a CNAME for `familyseminar` pointing to the project's `*.pages.dev` hostname.
   - Wait for the certificate to become active, then test:
     - `https://familyseminar.nfcnyc.org/` — stage display
     - `https://familyseminar.nfcnyc.org/questions` — the QR-code URL (phone submission)
     - `https://familyseminar.nfcnyc.org/admin` — moderation (PIN 1234)

6. **Before the event**
   - Submit a test question from `/questions` on a phone and confirm it appears on `/` within a couple of seconds.
   - Delete it from `/admin`, or use **전체 삭제 (Clear All)** to start the session with an empty list.
