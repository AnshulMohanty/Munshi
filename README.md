<p align="center">
  <img src="app/icon.svg" width="72" alt="Munshi logo" />
</p>

<h1 align="center">Munshi</h1>

<p align="center">
  <b>The voice-first court clerk for India's district-court advocates.</b><br />
  Speak in Hindi, Hinglish or English. Munshi drafts the court-ready Hindi complaint, checks every limitation date in code,<br />
  and tells the client what happened — in their own language.
</p>

<p align="center">
  <img alt="Runs with no API keys" src="https://img.shields.io/badge/runs%20with-no%20API%20keys-42d392?style=flat-square" />
  <img alt="Docker" src="https://img.shields.io/badge/docker%20compose-up-2496ED?style=flat-square&logo=docker&logoColor=white" />
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000?style=flat-square&logo=nextdotjs" />
  <img alt="Postgres + pgvector" src="https://img.shields.io/badge/Postgres-pgvector-336791?style=flat-square&logo=postgresql&logoColor=white" />
  <img alt="Tests" src="https://img.shields.io/badge/tests-523%20passing-d6ad62?style=flat-square" />
  <img alt="Languages" src="https://img.shields.io/badge/languages-22%20%2B%20English-ff5b3a?style=flat-square" />
</p>

<p align="center"><i>Built for <b>India Runs on Voice</b> (Scaler × Wispr Flow) · built on Wispr Flow and Wispr Notetaker</i></p>

<p align="center">
  <img src="docs/screens/landing.jpg" alt="Munshi website: a fountain pen writes a Section 138 complaint in Hindi while the spoken Hinglish command types out below it" width="100%" />
</p>

---

## Contents

- [The problem](#the-problem)
- [What Munshi does](#what-munshi-does)
- [How it works](#how-it-works)
- [Screenshots](#screenshots)
- [Run it](#run-it)
- [Offline mode and AI mode](#offline-mode-and-ai-mode)
- [Architecture](#architecture)
- [The 3-minute demo](#the-3-minute-demo)
- [Project structure and tests](#project-structure-and-tests)
- [Connecting the real services](#connecting-the-real-services)
- [Roadmap: what is built and what is next](#roadmap-what-is-built-and-what-is-next)
- [Stack](#stack)

---

## The problem

| | |
|---|---|
| **43,05,000** | cheque-bounce (Section 138 NI Act) cases are pending in India's courts — Lok Sabha reply, Dec 2024 |
| **~1,326 days** | is how long an average case takes to end — DAKSH |
| **1 day late** | and the complaint needs a condonation the court may refuse — S.142(1)(b) |
| **Dictation** | is still how district-court drafting works: the advocate speaks, the munshi writes, a typist retypes |

Advocates in Hindi-medium district courts (UP, MP, Bihar, Rajasthan, Haryana, Delhi) already work by voice. What hurts is everything after the voice: the typing, the waiting, the proof-reading, the date arithmetic, and the client who keeps calling *"vakeel sahab, kya hua?"*.

## What Munshi does

| | |
|---|---|
| 🎙️ **Listens** | Hold `fn` and speak — Wispr Flow types into Munshi from anywhere on the page. Client meetings recorded on Wispr Notetaker become case files, and every fact keeps the line it was said in. |
| 📜 **Drafts** | Six court documents — S.138 complaint, delay condonation, legal notice, S.143A interim compensation, S.145 affidavit, vakalatnama — in court-format Hindi or English, exported to Word and PDF. |
| ⚖️ **Guards** | The Section 138 clock is TypeScript, unit-tested rule by rule. A model never decides a deadline. Citations are whitelisted; old law maps to new (CrPC 200 → BNSS 223). |
| 📲 **Informs** | After every hearing the client gets a WhatsApp text and voice note in their own language — 13 languages offline, all 22 scheduled languages with a key. |
| 🔎 **Finds** | *"Wo PNB Hazratganj wala cheque"* finds Gupta vs Verma. Hybrid search by meaning, words and spelling over every meeting, draft, the NI Act and 14 Supreme Court judgments. |

## How it works

<p align="center">
  <img src="docs/screens/how-it-works.jpg" alt="How it works in three steps: you speak, Munshi checks the law, paper and client done" width="100%" />
</p>

**One sentence, start to finish:**

```mermaid
flowchart LR
    A["🎙️ What you said<br/><i>Iska 138 ka complaint bana do,<br/>notice 12 October… nahi, 14 October,<br/>serve 18 ko hua</i>"]
    B["🧩 What Munshi heard<br/>Complaint · S.138<br/>Court: Lucknow CJM<br/>Notice sent: 14 Oct <b>(12 → 14)</b><br/>Served: 18 Oct"]
    C["✅ Read back<br/><i>14 October, sahi hai?</i>"]
    D["⚖️ What the law says<br/>Cause of action: 3 Nov<br/>Last date: 3 Dec<br/>Today: 7 Dec → <b>LATE · 4 days</b>"]
    E["📄 What you get<br/>परिवाद पत्र (complaint)<br/>Delay-condonation application<br/>Client voice note"]
    A --> B --> C --> D --> E
    style D fill:#2a1410,stroke:#ff5b3a,color:#fff
    style E fill:#0f2219,stroke:#42d392,color:#fff
```

**The Section 138 clock — every arrow is a unit-tested rule:**

```mermaid
flowchart LR
    Q["Cheque date<br/>10 Sep"] -->|"≤ 3 months<br/>S.138(a)"| P["Presented<br/>2 Oct"]
    P -->|bounces| M["Bank memo<br/>5 Oct"]
    M -->|"≤ 30 days<br/>S.138(b)"| N["Notice sent<br/>14 Oct"]
    N -->|delivered| S["Served<br/>18 Oct"]
    S -->|"+15 days to pay<br/>S.138(c)"| C["Cause of action<br/>3 Nov"]
    C -->|"+1 month, first day excluded<br/>S.142(1)(b) · Econ Antri"| L["Last date to file<br/>3 Dec"]
    L -->|"filed after"| X["LATE → condonation<br/>application drafted"]
    C -.->|"filed before"| PR["Premature<br/>Yogendra Pratap Singh"]
    style L fill:#2a1410,stroke:#ff5b3a,color:#fff
    style X fill:#2a1410,stroke:#ff5b3a,color:#fff
```

Also in code: a last day on a Sunday or court holiday moves to the next working day (S.10 General Clauses Act), and the court is where the payee's bank branch is (S.142(2)(a)). Missing dates become questions, never guesses.

## Screenshots

| | |
|---|---|
| <img src="docs/screens/today.jpg" alt="Today: today's peshi, deadlines that need you, cases in motion, and a new-client-meeting shortcut, all on one screen" /> | <img src="docs/screens/dock.jpg" alt="Ask Munshi opened from the button at the bottom centre: Talk and Search tabs, conversation, suggestions and the voice bar" /> |
| **Today** — the day on one screen: peshi, deadlines, cases in motion, and a one-click new client meeting. | **Ask Munshi** — a button at the bottom centre that opens into Talk (voice commands) and Search. |
| <img src="docs/screens/case-imported.jpg" alt="Case file imported from a Wispr Notetaker meeting; each fact links to the transcript line" /> | <img src="docs/screens/complaint-readback.jpg" alt="The Section 138 complaint drafted in court Hindi, with the dates read back for confirmation" /> |
| **Meeting → case file** — every fact keeps its source line; unsure facts are marked, not trusted. | **Dictate the complaint** — the self-correction 12 → 14 is kept and read back before saving. |
| <img src="docs/screens/deadline-late.jpg" alt="Deadline Guardian showing a red LATE · 4 days stamp" /> | <img src="docs/screens/condonation.jpg" alt="Delay-condonation application drafted in formal Hindi" /> |
| **Deadline Guardian** — computed in code: last date 3 Dec, today 7 Dec, *late by 4 days*. | **Condonation** — *"Client hospital mein tha"* becomes a S.142 application. |
| <img src="docs/screens/client-voice-note.jpg" alt="Phone preview playing the client's WhatsApp voice note in Hindi" /> | <img src="docs/screens/search.jpg" alt="Search results for PNB Hazratganj wala cheque with Gupta vs Verma at the top" /> |
| **The client is told** — the next date as a WhatsApp voice note, in their language. | **Search** — by meaning, words and spelling, across Hindi and English. |
| <img src="docs/screens/cases.jpg" alt="Cases list with filters, and new meetings waiting to become cases in a side panel" /> | <img src="docs/screens/meetings.jpg" alt="Meetings: Wispr Notetaker connection and paste or upload a transcript" /> |
| **Cases** — every matter with its status; new meetings wait in the side panel. | **Meetings** — Wispr Notetaker over MCP, or paste / upload any transcript. |

## Run it

```bash
git clone https://github.com/AnshulMohanty/Munshi.git && cd Munshi
docker compose up --build
```

Open **http://localhost:3000** and choose **Open the demo chamber**.

- **No keys and no `.env` are needed.** The app starts on its main screen with none.
- The first build takes a few minutes: it pulls Postgres (pgvector) and a ~120 MB multilingual search model.
- The demo chamber has 39 cases, today's hearings and five sample Notetaker meetings. There is no sign-up wall.
- The demo date is **7 December 2026**; change it from the date pill in the top bar.

**To turn on AI mode**, put your keys in a `.env` next to `docker-compose.yml` and restart — no rebuild:

```bash
cp .env.example .env     # then fill in only the keys you have
docker compose up -d
```

| Key | What it adds |
|---|---|
| `ANTHROPIC_API_KEY` | Free-form commands in any language, AI meeting intake, written answers in Search, translation of client updates |
| `SARVAM_API_KEY` | Natural voices (Bulbul, 11 languages) and speech-to-text (Saaras, 22 languages) |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Real client updates on WhatsApp; `WHATSAPP_VERIFY_TOKEN` and `WHATSAPP_APP_SECRET` for the inbound webhook |
| `WISPR_MCP_URL` | Optional default for the Wispr Notetaker server (it can also be pasted in the app) |
| `APP_URL` | Public address when running behind a tunnel or proxy (Wispr sign-in, WhatsApp webhook) |

<details>
<summary>Without Docker</summary>

```bash
npm ci
DATABASE_URL=postgres://user:pass@localhost:5432/munshi npm run dev
```

The database needs the `vector` and `pg_trgm` extensions. If no database is reachable, Munshi still runs as a browser-only chamber (this is what the public demo link uses).
</details>

## Offline mode and AI mode

The glass pill in the top bar always says which Munshi you are using, and opens to show what each key adds.

| | **Offline mode** — no keys | **AI mode** — keys in `.env` |
|---|---|---|
| Deadlines, sections, court documents | Computed in code | Same code — the AI never decides law |
| Understanding commands | Built-in parser: Hindi, Hinglish, English | Claude: any phrasing, any Indian language |
| Reading a meeting | Rule-based extractor, every fact with its source line | Claude reads any transcript |
| Munshi's voice | Browser voice | Sarvam Bulbul, 11 languages |
| Munshi's own mic (backup to Flow) | Chrome speech recognition | Sarvam Saaras, 22 languages + English |
| Client updates | 13 languages, on-screen phone | 22 languages, real WhatsApp text + voice note |
| Search | Local multilingual embeddings + full text + spelling | Plus written answers that cite their sources |

| Where it runs | What you get |
|---|---|
| **Your machine** (`docker compose up`) | Everything: Postgres, accounts, search, Wispr Notetaker sign-in, WhatsApp webhook, and AI mode once keys are in `.env` |
| **The public demo link** | The full demo chamber in the browser, offline mode. Live Wispr Notetaker and search show a *"Runs on your own copy"* card with these same three steps |

## Architecture

```mermaid
flowchart TB
    subgraph Voice["Voice in"]
        FLOW["Wispr Flow<br/>hold fn · any app"]
        NOTE["Wispr Notetaker<br/>client meetings"]
        MIC["Munshi's mic<br/>Sarvam Saaras · browser"]
        WAIN["WhatsApp voice note<br/>from the advocate"]
    end

    subgraph Browser["Browser — Next.js 16 · React 19"]
        SITE["Website<br/>three.js hero, archive, ink reveal"]
        APP["Chamber<br/>Today · Cases · Case workspace · Meetings"]
        DOCK["Ask Munshi dock<br/>Talk · Search"]
        STORE["Zustand store<br/>+ write-behind sync"]
    end

    subgraph Server["Next.js server — API routes"]
        PARSE["Understanding<br/>offline parser | Claude"]
        LAW["Law engine<br/>limitation · citation guard"]
        TPL["Templates<br/>6 documents · Hindi | English"]
        INTAKE["Meeting reader<br/>rules | Claude · quotes kept"]
        SEARCH["Hybrid search<br/>meaning + words + spelling → RRF"]
        EMB["multilingual-e5-small<br/>ONNX, on the server"]
        MCP["Wispr MCP client<br/>OAuth · PKCE · read-only"]
    end

    subgraph Data["Data"]
        PG[("Postgres 17<br/>pgvector · pg_trgm")]
    end

    subgraph Optional["Optional services — only with keys"]
        CLAUDE["Anthropic Claude"]
        SARVAM["Sarvam<br/>Bulbul · Saaras"]
        WA["WhatsApp Cloud API"]
    end

    FLOW --> DOCK
    MIC --> DOCK
    DOCK --> STORE --> PARSE
    NOTE --> MCP --> INTAKE
    WAIN --> WA
    PARSE --> LAW --> TPL
    INTAKE --> PG
    TPL --> PG
    SEARCH --> EMB
    SEARCH --> PG
    PARSE -.-> CLAUDE
    INTAKE -.-> CLAUDE
    STORE -.-> SARVAM
    LAW --> WA
    APP --> STORE
```

**A voice command, step by step:**

```mermaid
sequenceDiagram
    autonumber
    actor Adv as Advocate
    participant Flow as Wispr Flow
    participant Dock as Ask Munshi dock
    participant Parser as Parser (offline | Claude)
    participant Law as Law engine
    participant Doc as Court paper
    participant Client as Client (WhatsApp)

    Adv->>Flow: holds fn and speaks Hinglish
    Flow->>Dock: types the text (paste caught anywhere on the page)
    Dock->>Parser: one typed intent
    Parser-->>Dock: amount / dates / court, with self-corrections kept
    Dock->>Adv: reads critical values back — "14 October, sahi hai?"
    Adv->>Dock: "Haan"
    Dock->>Law: facts
    Law-->>Doc: limitation verdict, allowed sections
    Doc-->>Adv: complaint in court Hindi · LATE · 4 days
    Adv->>Dock: "Gupta case, agli tareekh 14 January"
    Dock->>Client: voice note in the client's language
```

**Search (RAG):**

```mermaid
flowchart LR
    Q["Question<br/>Hindi · Hinglish · English"] --> E["Meaning<br/>e5 embeddings"]
    Q --> F["Words<br/>Postgres full text<br/>+ abbreviations (PNB → Punjab National Bank)"]
    Q --> T["Spelling<br/>trigrams on romanised keys"]
    E --> R["Reciprocal-rank fusion"]
    F --> R
    T --> R
    R --> P["Passages<br/>meetings · case cards · drafts · NI Act · 14 judgments"]
    P -.->|with a key| A["Answer from these sources only, with [n] citations"]
```

**Design rules**

- **Law lives in code; the AI only writes language.** Deadlines, sections, amounts and format are deterministic and tested.
- **Every key is optional.** API clients are created only when their key exists, never at import or build time.
- **Nothing is guessed.** A missing fact becomes a question; amounts, dates and cheque numbers are read back; noise gets *"dobara boliye"*, not an action.
- **Every value has a source.** Each fact on the court paper links to the transcript line it came from.
- **No secret key needed to run.** Sessions are hashed random tokens in Postgres.

## The 3-minute demo

Open the demo chamber → **Cases** → *Ramesh Gupta · cheque bounce* → **Open & import** → **Import meeting**. Then open **Ask Munshi** (bottom centre, or ⌘K), hold `fn` and speak — or hold Space in the empty bar for Munshi's own mic, or type.

1. *"Iska 138 ka complaint bana do, Lucknow CJM court, notice 12 October… nahi, 14 October ko bheja tha, serve 18 ko hua."* — the 12 → 14 correction is kept, the dates are read back, and the complaint appears in court-format Hindi.
2. *"Haan."* — the **Deadline** tab stamps **LATE · 4 days** and asks why.
3. *"Client 25 November se 5 December tak hospital mein tha."* — the delay-condonation application is drafted.
4. *"Amount 3 lakh 75 hazaar karo"* → *"Haan."* — every occurrence changes, including the amount in words.
5. *"Print karo."* — a Word file in court format downloads. The हिन्दी | English toggle redrafts in English.
6. *"Gupta case, agli tareekh 14 January, gawahi"* → *"Haan."* — the diary updates and the client's phone plays a Hindi voice note.
7. **Search:** *"PNB Hazratganj wala cheque"* → Gupta vs Verma first.
8. *"420 IPC bhi laga do"* — refused, with the BNS equivalent shown.

Also try *"Sharma case, agli tareekh 22 December"* (two Sharmas — Munshi asks which), *"Iska vakalatnama bana do"*, and **Make a case** on any sample meeting.

## Project structure and tests

```
app/(site)/          website: home, how it works, languages, impact, sign in
app/app/             the chamber: today, cases, case workspace, meetings, settings
app/api/             auth, cases, meetings, search, ask, stt, tts, whatsapp, wispr, status
components/site/     WebGL scenes (hero, archive fly-through, ink reveal), sections, explainers
components/app/      shell, rail, glass top bar, diary popover, pages
components/command/  the Ask Munshi dock and its reply cards
lib/law/             limitation engine, Hindi numbers and dates, spoken-date parser, citation guard
lib/templates/       six court documents, Hindi and English
lib/commands/        offline parser, intent schema, client updates, suggestions
lib/intake/          transcript parser and offline meeting extractor
lib/i18n/            22 languages + English; transliteration
lib/library/         NI Act ch. XVII and BNSS 223 (verbatim), 14 judgments
lib/server/          Postgres, migrations, sessions, indexer, hybrid search, Sarvam, WhatsApp
lib/wispr/           MCP client with OAuth for Wispr Notetaker
tests/               523 tests
```

```bash
npm test    # deadlines, documents, parser, extractor, transliteration, languages, WhatsApp, Wispr, library, seed data
```

## Connecting the real services

These need your own copy (`docker compose up`), because they store sign-ins and receive webhooks.

<details>
<summary><b>Wispr Notetaker</b></summary>

1. In Wispr Flow, open Settings → MCP and copy the Server URL (`https://api.wisprflow.ai/connect/mcp`).
2. In Munshi, open **Meetings**, paste the URL and choose **Connect Wispr**.
3. Sign in to Wispr. Access is read-only. Choose **Add to Cases** on any meeting.
</details>

<details>
<summary><b>WhatsApp</b></summary>

1. Create an app at developers.facebook.com, add WhatsApp, and note the test number's Phone number ID and an access token. Put them in `.env`.
2. Add and verify your phone as a recipient, then send any message from it to the test number (this opens Meta's 24-hour window).
3. In Munshi **Settings**, enter your number and choose **Send a test message**.
4. To talk to Munshi on WhatsApp: expose the app over HTTPS, set `APP_URL`, point Meta's webhook to `https://…/api/whatsapp/webhook` with your `WHATSAPP_VERIFY_TOKEN`, and subscribe to `messages`.
</details>

## Roadmap: what is built and what is next

**Built in this prototype**

- [x] Voice commands through Wispr Flow, Munshi's own mic, and WhatsApp voice notes
- [x] Wispr Notetaker import over MCP (OAuth, read-only); paste or upload any transcript
- [x] Six court documents in Hindi and English; Word and PDF export
- [x] Section 138 limitation engine, citation guard, old-law → new-law mapping
- [x] Client updates in 22 languages; real WhatsApp text and voice notes
- [x] Hybrid search (RAG) over every file, the NI Act and 14 judgments
- [x] Email + password chambers and an instant demo chamber on self-hosted Munshi
- [x] Runs fully offline with no keys; AI mode with keys

**To be done**

- [ ] **Accounts and your own chamber on the hosted link** — sign-up, sign-in and a private chamber for every advocate on the public site, not only on self-hosted copies
- [ ] **Always-on AI mode on the hosted link** — server-side keys with per-chamber usage limits, so every visitor gets Claude understanding and Sarvam voices without running Docker
- [ ] **Live Wispr Notetaker on the hosted link** — connect once from the public site; new meetings arrive in Cases automatically, without a refresh
- [ ] **WhatsApp for every chamber** — a verified business number per chamber and approved templates for updates outside the 24-hour window
- [ ] **Court calendars** — holiday lists per district court, and case status from e-Courts (CNR)
- [ ] **More case types with strict clocks** — Order 37 summary suits, motor accident claims, rent; more templates
- [ ] **Review** — templates checked by practising advocates; translations by native speakers
- [ ] **Munshi on the phone** — an installable app that works offline in court corridors

## Stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router), React 19.3, Tailwind CSS 4, Motion, Zustand, TypeScript |
| Website | three.js with React Three Fiber, postprocessing, GSAP ScrollTrigger, Lenis; self-hosted Gloock, Rozha One, Tiro Devanagari Hindi, Kalam, Geist and Noto scripts |
| Data | Postgres 17 with pgvector and pg_trgm; postgres.js |
| Search | multilingual-e5-small through transformers.js (ONNX) on the server; full text; trigrams; reciprocal-rank fusion |
| AI (optional) | Anthropic API, `claude-opus-5-5`, structured outputs — only when a key is set |
| Voice | Wispr Flow; Sarvam Bulbul (TTS) and Saaras (STT); browser speech as the fallback |
| Meetings | Wispr remote MCP via `@modelcontextprotocol/sdk` (OAuth with PKCE and dynamic client registration) |
| Messaging | WhatsApp Cloud API (Graph v27) |
| Export | `docx` for Word (Mangal / Times New Roman); print CSS for PDF |
| Ship | Multi-stage Dockerfile (Next.js standalone) + docker-compose with Postgres |

---

<sub>Munshi is a drafting assistant. Every document is a draft for the advocate's approval, and the advocate files it. Templates and translations written for this prototype should be reviewed by a practising advocate and native speakers before real use.</sub>
