# Munshi — a voice-first court clerk

**Speak the way you would to your munshi. Munshi drafts court-ready Hindi documents, guards every limitation date in code, and tells each client what happened — in their own language.**

Built for *India Runs on Voice* (Scaler × Wispr Flow).

District-court advocates across Uttar Pradesh, Madhya Pradesh, Bihar, Rajasthan, Haryana and Delhi still draft by dictating to a munshi or a typist, then proof-read every page. The biggest pile is cheque-bounce cases: **43.05 lakh Section 138 complaints are pending** (Lok Sabha, Dec 2024), each on a strict clock, and one wrong date can end a case. Munshi keeps the habit — speaking — and removes the typing, the waiting and the risk.

---

## Run it

```bash
docker compose up --build
```

Open **http://localhost:3000**.

- **No keys and no `.env` are needed.**
- The first build takes a few minutes. It downloads a Postgres image and a ~120 MB multilingual search model.
- The home page is the product site. **Open the demo chamber** creates a private chamber for your browser with 39 cases, today's hearings and five sample Notetaker meetings. There is no sign-up wall.

Without Docker: `npm ci && npm run dev`, with a Postgres + pgvector database at `DATABASE_URL`. If no database is reachable, the app still runs as a browser-only chamber.

### Two modes

The glass pill in the top bar always says which Munshi you are using.

| | **Offline mode** (no keys) | **AI mode** (keys in `.env`) |
|---|---|---|
| Deadlines, sections, court documents | Computed in code | Same code — the AI never decides law |
| Understanding commands | Built-in parser: Hindi, Hinglish, English | Claude: any phrasing, any Indian language |
| Reading a meeting | Rule-based extractor, every fact with its source line | Claude reads any transcript |
| Munshi's voice | Browser voice | Sarvam Bulbul, 11 languages |
| Munshi's own mic (backup to Flow) | Chrome speech recognition | Sarvam Saaras, 22 languages + English |
| Client updates | 13 languages, on-screen phone | 22 languages, real WhatsApp text + voice note |
| Search | Local multilingual embeddings + full text + spelling | Plus written answers with citations |

Copy `.env.example` to `.env` and fill in only what you have. Each key upgrades one feature; none is required.

| Key | What it adds |
|---|---|
| `ANTHROPIC_API_KEY` | Free-form commands in any language, AI meeting intake, answers in Ask Munshi, translation of client updates |
| `SARVAM_API_KEY` | Natural voices (Bulbul) and speech-to-text (Saaras) for the mic and WhatsApp voice notes |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Real client updates on WhatsApp; `WHATSAPP_VERIFY_TOKEN` and `WHATSAPP_APP_SECRET` for the inbound webhook |
| `WISPR_MCP_URL` | Optional default for the Wispr Notetaker server URL (it can also be pasted in the app) |

---

## The demo (about 3 minutes)

Open the demo chamber, then open **Gupta vs Verma**. Hold the Wispr Flow key (`fn` on Mac) and speak into the command bar. You can also hold Space in the empty bar to use Munshi's own mic, or click a suggestion.

1. **Import meeting.** The client meeting from Wispr Notetaker becomes the case card. Every fact links to the line it came from, and the unsure notice date is marked yellow.
2. *"Iska 138 ka complaint bana do, Lucknow CJM court, notice 12 October… nahi, 14 October ko bheja tha, serve 18 ko hua."* The correction 12 → 14 is kept, the dates are read back, and a full complaint appears in court-format Hindi.
3. *"Haan."* The Deadline Guardian stamps **LATE · 4 days** (last date 3 Dec, today 7 Dec) and asks why.
4. *"Client 25 November se 5 December tak hospital mein tha."* The delay-condonation application is drafted in formal Hindi.
5. *"Amount 3 lakh 75 hazaar karo"* → *"Haan."* Every occurrence updates, including the amount in words.
6. *"Print karo."* A Word file in court format downloads. The हिन्दी | English toggle redrafts every document in English.
7. *"Gupta case, agli tareekh 14 January, gawahi."* The diary updates, and the client's phone plays a voice note in Hindi. With WhatsApp keys it is a real message.

Also try:
- *"Sharma case, agli tareekh 22 December"* — there are two Sharma cases, so Munshi asks which one.
- *"420 IPC bhi laga do"* — refused, with the BNS equivalent shown.
- *"Iska vakalatnama bana do"*
- **Ask Munshi:** "PNB Hazratganj wala cheque", "interim compensation kitna mil sakta hai".
- **Meetings → Make a case** on any sample meeting.

The demo date is 7 Dec 2026. You can change it from the date pill in the top bar.

---

## What's inside

| Area | Highlights |
|---|---|
| **Voice** | Wispr Flow text is caught anywhere on the page; Munshi's mic; read-back of critical values; self-corrections; noise handling |
| **Meetings** | Wispr Notetaker over Wispr's remote MCP (OAuth, read-only); paste or upload VTT/SRT/text/JSON; facts keep their source line |
| **Law engine** | Cheque validity, 30-day notice, 15-day payment window, cause of action, one-month limitation (first day excluded), premature filing, Sundays and holidays, jurisdiction |
| **Documents** | Complaint (S.138), delay condonation, legal notice, S.143A interim compensation, S.145 evidence affidavit, vakalatnama — each in Hindi and English, exported to Word or PDF |
| **Citation guard** | Only whitelisted sections can appear; old law is mapped to new (CrPC 200 → BNSS 223) |
| **Search (RAG)** | Postgres + pgvector. Hybrid retrieval: local multilingual embeddings, full text and trigram spelling, merged by reciprocal-rank fusion. Covers every meeting, case card, draft and update, plus the verified NI Act text and 14 Supreme Court judgments |
| **Clients** | Hearing updates in 13 languages offline and all 22 scheduled languages with a key; WhatsApp text and voice notes |
| **WhatsApp in** | The advocate sends Munshi a voice note — *"Gupta case, agli tareekh 14 January"* — and the diary updates and the client is told |
| **Accounts** | Email + password chambers, or an instant private demo chamber; sessions are random tokens in Postgres, so no secret key is needed |

```
app/(site)/          website: home, how it works, languages, impact, sign in
app/app/             the chamber: today, cases, case workspace, meetings, diary, ask, settings
app/api/             auth, cases, meetings, search, ask, stt, tts, whatsapp, wispr, status
components/site/     WebGL scenes (hero, archive fly-through, ink reveal), sections, diagrams
components/app/      shell, rail, glass top bar, pages
lib/law/             limitation engine, Hindi numbers and dates, spoken-date parser, citation guard
lib/templates/       six court documents, Hindi and English
lib/commands/        offline parser, intent schema, client updates, suggestions
lib/intake/          transcript parser and offline meeting extractor
lib/i18n/            22 languages + English; transliteration
lib/library/         NI Act ch. XVII and BNSS 223 (verbatim), 14 judgments
lib/server/          Postgres, migrations, sessions, indexer, hybrid search, Sarvam, WhatsApp
lib/wispr/           MCP client with OAuth for Wispr Notetaker
tests/               522 tests
```

```bash
npm test     # 522 tests: deadlines, documents, parser, extractor, transliteration, languages, WhatsApp, Wispr, library, seed data
```

---

## Connecting the real services

- **Wispr Notetaker:**
  1. In Wispr Flow, go to Settings → MCP and copy the Server URL.
  2. In Munshi, open Meetings, paste the URL, and choose **Connect Wispr**.
  3. Sign in to Wispr. Access is read-only.
- **WhatsApp:**
  1. Create an app at developers.facebook.com, add WhatsApp, and note the test number's Phone number ID and an access token.
  2. Add and verify your phone as a recipient.
  3. Send any message from your phone to the test number. This opens Meta's 24-hour window.
  4. In Munshi Settings, enter your number, then choose **Send a test message**.
- **Talking to Munshi on WhatsApp:**
  1. Expose the app over HTTPS (a tunnel or the live link) and set `APP_URL`.
  2. In Meta's webhook settings, set the callback to `https://…/api/whatsapp/webhook`, enter your `WHATSAPP_VERIFY_TOKEN`, and subscribe to `messages`.

---

## Stack

- **App:** Next.js 16 (App Router), React 19.3, Tailwind CSS 4, Motion, Zustand
- **Website:** three.js with React Three Fiber, postprocessing, GSAP ScrollTrigger and Lenis. Fonts: Gloock, Rozha One, Tiro Devanagari Hindi, Kalam, Geist, Noto scripts, all self-hosted.
- **Data:** Postgres 17 with pgvector and pg_trgm; postgres.js
- **Search:** multilingual-e5-small through transformers.js (ONNX), run on the server
- **AI:** Anthropic API (`claude-opus-5-5`) with structured outputs, used only when a key is set
- **Voice:** Wispr Flow; Sarvam Bulbul (TTS) and Saaras (STT); browser speech as the fallback
- **Messaging:** WhatsApp Cloud API (Graph v27)
- **Meetings:** Wispr remote MCP via `@modelcontextprotocol/sdk` (OAuth with PKCE and dynamic client registration)
- **Export:** `docx` for Word (Mangal / Times New Roman), print CSS for PDF

---

*Munshi is a drafting assistant. Every document is a draft for the advocate's approval, and the advocate files it. Templates and translations written for this prototype should be reviewed by a practising advocate and native speakers before real use.*
