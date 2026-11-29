# Munshi — a voice-first court clerk

**Speak the way you would to your munshi. Munshi drafts court-ready Hindi documents, guards every limitation date, and keeps your clients informed in their own language.**

Built for *India Runs on Voice* (Scaler × Wispr Flow).

District-court advocates across Uttar Pradesh, Madhya Pradesh, Bihar, Rajasthan and Haryana still draft by dictating to a munshi or a typist, then proof-read every page. The biggest pile is cheque-bounce cases: **43 lakh Section 138 complaints are pending**, each with strict deadlines, and one wrong date can sink a case. Munshi keeps the habit (speaking) and removes the typing, the waiting and the risk.

---

## Run it

```bash
docker compose up --build
```

Open **http://localhost:3000**. No keys and no `.env` file are needed: the app starts on its main screen with a working demo.

Without Docker: `npm ci && npm run dev`, then open http://localhost:3000.

### Optional keys

Copy `.env.example` to `.env` and fill in what you have. Each one upgrades a feature; none is required.

| Key | Adds | Without it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Understands any free-form Hindi, Hinglish or English command; extracts facts from any meeting transcript | Built-in offline parser handles the core commands |
| `SARVAM_API_KEY` | Natural Indian voices in 11 languages for Munshi and client voice notes | The browser's own voice |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Client updates sent on WhatsApp (text plus voice note) | Updates play on the in-app phone preview |

The status chips in the top bar show which services are active.

---

## Try the demo (about 3 minutes)

Hold the Wispr Flow key (`fn` on Mac) and speak into the command bar, or click a "Try saying" chip.

1. **Import meeting.** The client meeting recorded on Wispr Notetaker becomes a case card. Every fact shows the transcript line it came from; an unsure fact is marked yellow.
2. *"Iska 138 ka complaint bana do, Lucknow CJM court, notice 12 October… nahi, 14 October ko bheja tha, serve 18 ko hua."* The self-correction is kept (12 → 14 Oct), the dates are read back for confirmation, and a full complaint appears in court-format Hindi.
3. *"Haan."* The Deadline Guardian stamps **LATE · 4 days** (last date 3 Dec, today 7 Dec) and Munshi asks why.
4. *"Client 25 November se 5 December tak hospital mein tha."* A delay-condonation application is drafted with that reason in formal Hindi.
5. *"Amount 3 lakh 75 hazaar karo."* It is read back, then every occurrence updates, including the amount in words.
6. *"Print karo."* A Word file in court format (A4, Hindi font).
7. *"Gupta case, agli tareekh 14 January, gawahi."* The diary updates, and after "haan" the client's phone plays the voice note in Hindi.

Also try: *"Sharma case, agli tareekh 22 December"* (two Sharma cases, so Munshi asks which), *"420 IPC bhi laga do"* (refused, with the new BNS section shown), *"hmm"* (noise, so it asks again).

The demo date is 7 Dec 2026 and can be changed from the date chip in the top bar.

---

## What makes it trustworthy

**The law lives in code; the AI only writes language.**

- **Deadline Guardian** (`lib/law/limitation.ts`). Pure functions, unit-tested:
  - cheque validity (3 months)
  - demand notice within 30 days of the bank's information (S.138(b))
  - 15 days to pay (S.138(c))
  - cause of action
  - complaint within one month, first day excluded (S.142(1)(b); *Econ Antri v. Rom Industries*)
  - premature filing
  - Sundays and court holidays (S.10 General Clauses Act)
  - territorial jurisdiction (S.142(2)(a))
- **Citation guard** (`lib/law/sections.ts`). Only whitelisted sections can appear; anything else is flagged and blocks approval. Old law is mapped to new (CrPC 200 → BNSS 223).
- **Templates** (`lib/templates/`). The fixed legal text is code. AI-written narrative uses placeholders, so a changed amount or date updates every document consistently.
- **Read-back.** Amounts, dates and cheque numbers are read back before they are saved. Relative dates ("parso", "agle somvaar") are converted and confirmed.
- **Ask, never guess.** A missing fact becomes a question. Noise and fragments get "dobara boliye", not an action.

---

## How voice is used

| Step | Voice |
|---|---|
| Client meeting | Wispr Notetaker records it; the transcript becomes the case card |
| Instructions and edits | Wispr Flow dictation (Hindi / Hinglish / English) into the command bar; dictation bursts are detected and can auto-send |
| Munshi replies | Spoken Hindi (Sarvam Bulbul, or the browser's voice) |
| Client updates | A voice note in the client's language: Hindi, Bengali, or any of 11 languages with a Sarvam key |

---

## Stack

- **App:** Next.js (App Router, TypeScript), Tailwind CSS, Motion; Zustand for state (saved in the browser)
- **Rules:** pure TypeScript with Vitest
- **AI:** Anthropic API with structured outputs, used only when a key is set
- **Voice out:** Sarvam Bulbul text-to-speech
- **Messaging:** WhatsApp Cloud API
- **Export:** `docx` for Word, and print CSS for PDF
- **Fonts:** self-hosted (Geist, Instrument Serif, Noto Serif/Sans Devanagari), so the Docker build needs no font downloads

```
app/                 page + API routes (status, ai/command, ai/intake, tts, whatsapp)
components/          workspace UI: case file, court paper, deadline guardian, command dock, phone
lib/law/             limitation engine, Hindi numbers and dates, spoken-date parser, citation guard
lib/templates/       complaint (S.138), delay condonation, legal notice
lib/commands/        offline parser, intent schema, client updates, suggestions
lib/ai/              lazy client + prompts (inactive without a key)
tests/               limitation, Hindi, parser
```

```bash
npm test     # 52 tests: deadlines, Hindi amounts and dates, parser (Hinglish and Devanagari), citation guard
```

---

*Munshi is a drafting assistant. Every document is a draft for the advocate's approval, and the advocate files it.*
