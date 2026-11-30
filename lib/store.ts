"use client";
import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import { parseOffline, type PendingKind } from "./commands/offline";
import { emptyIntent, type FieldUpdate, type Intent } from "./commands/intent";
import { formalDelayReason } from "./commands/reason";
import { clientUpdate, needsTranslation, PURPOSE_HI } from "./commands/client-update";
import { EXAMPLES } from "./commands/suggest";
import { addDays, fmtHi, fmtShort, fmtSpoken, HI_WEEKDAYS, EN_WEEKDAYS, weekday, type ISODate } from "./law/dates";
import { amountToHindiWords, formatINR } from "./law/hindi";
import { mapOldSection } from "./law/sections";
import { limitationFor } from "./derive";
import { ADVOCATE, DEFAULT_AS_OF, GUPTA_IMPORTED, seedCases } from "./seed";
import { chamberCases } from "./seed/chamber";
import { DOC_LABEL } from "./templates";
import { FIELD_META, FIELDS, LANG_LABEL, type CaseFile, type DocKind, type DocLang, type Facts, type FieldKey } from "./types";
import { speak, stopSpeaking } from "./voice/speak";

/* ------------------------------------------------------------------ types */

export interface ReadbackItem {
  field: FieldKey;
  label: string;
  display: string;
  sub?: string;
  previous?: string;
}

export type FeedCard =
  | { type: "readback"; items: ReadbackItem[]; warn?: string }
  | { type: "examples"; items: string[] }
  | { type: "choices"; options: { id: string; label: string; sub: string }[] }
  | { type: "note"; caseId: string; noteId: string }
  | { type: "law"; from: string; to: string; topic: string; blocked: boolean }
  | { type: "action"; label: string; action: "import" };

export interface FeedItem {
  id: string;
  role: "user" | "munshi" | "divider";
  text: string;
  tone?: "info" | "ok" | "warn" | "alert";
  card?: FeedCard;
  via?: "voice" | "typed" | "chip";
  at: number;
  resolved?: boolean;
}

export interface Pending {
  kind: PendingKind;
  field?: FieldKey;
  updates?: FieldUpdate[];
  provisional?: boolean;
  afterConfirm?: "deadline" | null;
  action?: "import";
  caseId?: string;
  options?: { id: string; label: string }[];
  intent?: Intent;
  noteId?: string;
  feedId?: string;
}

export interface Integrations {
  ai: boolean;
  tts: boolean;
  whatsapp: boolean;
  checked: boolean;
}

export interface ChamberUser {
  id: string;
  name: string;
  nameHi: string | null;
  kind: "demo" | "advocate";
  email: string | null;
}

interface State {
  /** remote: cases live in Postgres; local: browser only (no database reachable) */
  mode: "remote" | "local";
  ready: boolean;
  user: ChamberUser | null;
  nav: ((path: string) => void) | null;
  autoSend: boolean;
  asOf: ISODate;
  cases: CaseFile[];
  activeId: string;
  activeDoc: DocKind | null;
  feed: FeedItem[];
  pending: Pending | null;
  busy: boolean;
  importing: string | null;
  lastChange: { fields: FieldKey[]; at: number } | null;
  freshDoc: { caseId: string; kind: DocKind } | null;
  integrations: Integrations;
  muted: boolean;
  speaking: boolean;
  phone: { open: boolean; caseId: string | null; noteId: string | null; autoplay: number };
  focusField: FieldKey | null;

  hydrate: (p: { mode: "remote" | "local"; cases: CaseFile[]; asOf?: ISODate; user?: ChamberUser | null }) => void;
  setNav: (fn: ((path: string) => void) | null) => void;
  setAutoSend: (v: boolean) => void;
  setDocLang: (lang: DocLang) => void;
  addCase: (c: CaseFile, open?: boolean) => void;
  setAsOf: (d: ISODate) => void;
  selectCase: (id: string) => void;
  setActiveDoc: (k: DocKind) => void;
  setIntegrations: (i: Partial<Integrations>) => void;
  setMuted: (m: boolean) => void;
  setFocusField: (f: FieldKey | null) => void;
  importMeeting: (caseId?: string) => void;
  submit: (text: string, via?: FeedItem["via"]) => Promise<void>;
  exportDoc: (format: "docx" | "pdf") => Promise<void>;
  openPhone: (caseId: string, noteId: string) => void;
  closePhone: () => void;
  markPlayed: (caseId: string, noteId: string) => void;
  say: (text: string, spoken: string | null, extra?: Partial<FeedItem>) => string;
  reset: () => void;
}

/* --------------------------------------------------------------- helpers */

const uid = () => Math.random().toString(36).slice(2, 10);

const IMPORT_ORDER: FieldKey[] = [
  "complainantName", "accusedName", "debtNature", "amount", "chequeNo", "chequeDate", "draweeBank",
  "presentedDate", "payeeBank", "payeeDistrict", "memoDate", "dishonourReason", "memoReceivedDate",
  "noticeSentDate", "accusedAddress", "accusedFather", "complainantFather", "complainantAddress",
];

function displayValue(field: FieldKey, value: string): { display: string; sub?: string } {
  const kind = FIELD_META[field].kind;
  if (kind === "date") return { display: fmtShort(value), sub: fmtHi(value) };
  if (kind === "money") return { display: `₹${formatINR(Number(value))}`, sub: amountToHindiWords(Number(value)) };
  return { display: value };
}

function readback(updates: FieldUpdate[]): ReadbackItem[] {
  return updates
    .filter((u) => FIELD_META[u.field].critical || u.field === "court")
    .map((u) => {
      const d = displayValue(u.field, u.value);
      return {
        field: u.field,
        label: FIELD_META[u.field].label,
        display: d.display,
        sub: d.sub,
        previous: u.previous ? displayValue(u.field, u.previous).display : undefined,
      };
    });
}

function spokenUpdates(updates: FieldUpdate[]): { text: string; hi: string } {
  const t: string[] = [];
  const h: string[] = [];
  for (const u of updates) {
    switch (u.field) {
      case "noticeSentDate":
        t.push(`notice ${fmtSpoken(u.value)} ko bheja`);
        h.push(`नोटिस ${fmtHi(u.value, false)} को भेजा`);
        break;
      case "noticeServedDate":
        t.push(`${fmtSpoken(u.value)} ko serve hua`);
        h.push(`${fmtHi(u.value, false)} को तामील हुआ`);
        break;
      case "presentedDate":
        t.push(`cheque ${fmtSpoken(u.value)} ko lagaya`);
        h.push(`चेक ${fmtHi(u.value, false)} को लगाया`);
        break;
      case "memoDate":
        t.push(`cheque ${fmtSpoken(u.value)} ko lauta`);
        h.push(`चेक ${fmtHi(u.value, false)} को लौटा`);
        break;
      case "memoReceivedDate":
        t.push(`memo ${fmtSpoken(u.value)} ko mila`);
        h.push(`मेमो ${fmtHi(u.value, false)} को मिला`);
        break;
      case "chequeDate":
        t.push(`cheque ki tareekh ${fmtSpoken(u.value)}`);
        h.push(`चेक की तारीख ${fmtHi(u.value, false)}`);
        break;
      case "amount":
        t.push(`rakam ₹${formatINR(Number(u.value))}`);
        h.push(amountToHindiWords(Number(u.value)).replace(" मात्र", ""));
        break;
      case "chequeNo":
        t.push(`cheque number ${u.value}`);
        h.push(`चेक नंबर ${u.value.split("").join(" ")}`);
        break;
    }
  }
  return { text: t.join(", "), hi: h.join(", ") };
}

const memoryStorage = (() => {
  const mem = new Map<string, string>();
  const safe: StateStorage = {
    getItem: (k) => {
      try {
        return window.localStorage.getItem(k);
      } catch {
        return mem.get(k) ?? null;
      }
    },
    setItem: (k, v) => {
      try {
        window.localStorage.setItem(k, v);
      } catch {
        mem.set(k, v);
      }
    },
    removeItem: (k) => {
      try {
        window.localStorage.removeItem(k);
      } catch {
        mem.delete(k);
      }
    },
  };
  return safe;
})();

function greeting(cases: CaseFile[], user: ChamberUser | null) {
  const first = (user?.name || "Anjali").replace(/^Adv\.?\s*/, "").split(/\s+/)[0];
  const waiting = cases.find((c) => !c.imported && (c.extracted || c.id === "gupta"));
  if (waiting) {
    return {
      feed: [
        {
          id: "hello",
          role: "munshi" as const,
          text: `Namaste ${first} ji. ${waiting.clientName} ki client meeting Wispr Notetaker se aa gayi hai. Import kar doon?`,
          tone: "info" as const,
          card: { type: "action" as const, label: "Import meeting", action: "import" as const },
          at: 0,
        },
      ],
      pending: { kind: "confirm" as PendingKind, action: "import" as const, caseId: waiting.id, feedId: "hello" } as Pending | null,
      activeId: waiting.id,
    };
  }
  return {
    feed: [{ id: "hello", role: "munshi" as const, text: `Namaste ${first} ji. Aaj kya karna hai? Case ka naam boliye ya kaam bataiye.`, tone: "info" as const, at: 0 }],
    pending: null as Pending | null,
    activeId: cases[0]?.id ?? "",
  };
}

function initial() {
  return {
    mode: "local" as "remote" | "local",
    ready: false,
    user: null as ChamberUser | null,
    asOf: DEFAULT_AS_OF,
    cases: [] as CaseFile[],
    activeId: "",
    activeDoc: null as DocKind | null,
    feed: [] as FeedItem[],
    pending: null as Pending | null,
    busy: false,
    importing: null,
    lastChange: null,
    freshDoc: null as { caseId: string; kind: DocKind } | null,
    muted: false,
    speaking: false,
    phone: { open: false, caseId: null, noteId: null, autoplay: 0 },
    focusField: null,
  };
}

/** The browser-only chamber, used when no database is reachable. */
export function localChamber(): CaseFile[] {
  return [...seedCases().map((c) => (c.id === "gupta" ? { ...c, extracted: GUPTA_IMPORTED } : c)), ...chamberCases()];
}

/* ----------------------------------------------------------------- store */

export const useMunshi = create<State>()(
  persist(
    (set, get) => {
      const active = () => get().cases.find((c) => c.id === get().activeId) ?? get().cases[0];

      const patchCase = (id: string, fn: (c: CaseFile) => CaseFile) =>
        set((s) => ({ cases: s.cases.map((c) => (c.id === id ? fn(c) : c)) }));

      /** highlight changed fields for a few seconds, then let the highlight go */
      const flash = (fields: FieldKey[]) => {
        const at = Date.now();
        set({ lastChange: { fields, at } });
        setTimeout(() => {
          if (get().lastChange?.at === at) set({ lastChange: null });
        }, 4500);
      };

      /** a just-drafted document animates in paragraph by paragraph */
      const markFresh = (caseId: string, kind: DocKind) => {
        set({ freshDoc: { caseId, kind } });
        setTimeout(() => {
          const f = get().freshDoc;
          if (f?.caseId === caseId && f.kind === kind) set({ freshDoc: null });
        }, 4000);
      };

      const resolvePending = () => {
        const p = get().pending;
        if (p?.feedId) set((s) => ({ feed: s.feed.map((f) => (f.id === p.feedId ? { ...f, resolved: true } : f)) }));
        set({ pending: null });
      };

      const voice = (spoken: string | null) => {
        if (!spoken || get().muted) return;
        void speak(spoken, {
          lang: "hi-IN",
          server: get().integrations.tts,
          onStart: () => set({ speaking: true }),
          onEnd: () => set({ speaking: false }),
        });
      };

      const say: State["say"] = (text, spoken, extra = {}) => {
        const id = uid();
        const item: FeedItem = { id, role: "munshi", text, at: Date.now(), ...extra };
        set((s) => ({ feed: [...s.feed, item].slice(-60) }));
        voice(spoken);
        return id;
      };

      const applyUpdates = (
        caseId: string,
        updates: FieldUpdate[],
        confidence: "high" | "low" | ((u: FieldUpdate) => "high" | "low"),
      ) => {
        const now = Date.now();
        patchCase(caseId, (c) => {
          const facts = { ...c.facts };
          for (const u of updates) {
            const before = facts[u.field];
            facts[u.field] = {
              value: u.value,
              confidence: typeof confidence === "function" ? confidence(u) : confidence,
              evidence: before.evidence && before.value === u.value ? before.evidence : { quote: "Dictated by advocate", at: "now" },
              prev: u.previous ?? (before.value !== u.value ? before.value : before.prev ?? null),
              changedAt: now,
            };
          }
          return { ...c, facts };
        });
        flash(updates.map((u) => u.field));
      };

      const revertUpdates = (caseId: string, updates: FieldUpdate[]) => {
        patchCase(caseId, (c) => {
          const facts = { ...c.facts };
          for (const u of updates) {
            const f = facts[u.field];
            facts[u.field] = { ...f, value: f.prev ?? null, prev: null, confidence: "low", changedAt: Date.now() };
          }
          return { ...c, facts };
        });
      };

      const announceDeadline = () => {
        const c = active();
        const lim = limitationFor(c, get().asOf);
        const v = lim.verdict;
        if (v.state === "late") {
          const last = lim.effectiveLastDate!;
          const id = say(
            `Sir, filing ki aakhri tareekh ${fmtSpoken(last)} thi. Aaj ${v.days} din late hai. Condonation application lagani padegi. Deri ka kaaran bataiye.`,
            `सर, फ़ाइलिंग की आख़िरी तारीख ${fmtHi(last, false)} थी। आज ${v.days} दिन की देरी है। देरी का कारण बताइए।`,
            { tone: "alert" },
          );
          set({ pending: { kind: "delay_reason", caseId: c.id, feedId: id } });
        } else if (v.state === "on_time") {
          say(
            `Filing samay par hai: ${v.days} din baaki, aakhri tareekh ${fmtSpoken(lim.effectiveLastDate!)}.`,
            `फ़ाइलिंग समय पर है। ${v.days} दिन बाक़ी हैं।`,
            { tone: "ok" },
          );
        } else if (v.state === "premature") {
          say(
            `Ruk jaiye. Abhi complaint premature hai. ${fmtSpoken(lim.causeOfAction!)} ke baad file karein.`,
            `रुक जाइए। अभी परिवाद समय से पहले है। ${fmtHi(lim.causeOfAction!, false)} के बाद दाख़िल करें।`,
            { tone: "warn" },
          );
        } else if (v.state === "blocked") {
          say(v.sub, "यह मामला अभी धारा 138 में नहीं चलेगा। विवरण स्क्रीन पर है।", { tone: "alert" });
        } else if (lim.missing[0]) {
          const q = lim.missing[0];
          const id = say(q.askHi, null, { tone: "info" });
          set({ pending: { kind: "field", field: q.field, caseId: c.id, feedId: id } });
        }
      };

      const findCases = (ref: string | null) => {
        if (!ref) return [];
        const r = ref.toLowerCase();
        return get().cases.filter((c) => c.aliases.some((a) => a.toLowerCase() === r) || c.title.toLowerCase().includes(r));
      };

      /** With an AI key, a client whose language has no offline template gets the update translated. */
      const translateNote = (caseId: string, noteId: string) => {
        const c = get().cases.find((x) => x.id === caseId);
        const note = c?.notes.find((n) => n.id === noteId);
        if (!c || !note || !get().integrations.ai || !needsTranslation(c.clientLang)) return;
        fetch("/api/ai/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: note.text, lang: c.clientLang }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d: { text?: string } | null) => {
            if (!d?.text) return;
            patchCase(caseId, (x) => ({ ...x, notes: x.notes.map((n) => (n.id === noteId ? { ...n, text: d.text!, lang: x.clientLang } : n)) }));
          })
          .catch(() => {});
      };

      const addHearing = (caseId: string, date: ISODate, purpose: string) => {
        const h = { id: uid(), date, purpose, purposeHi: PURPOSE_HI[purpose] ?? "सुनवाई", createdAt: Date.now() };
        const c = get().cases.find((x) => x.id === caseId)!;
        const upd = clientUpdate(c, h, ADVOCATE);
        const note = { id: uid(), lang: upd.lang, text: upd.text, createdAt: Date.now(), status: "draft" as const, channel: "preview" as const };
        patchCase(caseId, (x) => ({ ...x, hearings: [...x.hearings, h].sort((a, b) => a.date.localeCompare(b.date)), notes: [...x.notes, note] }));
        if (get().activeId !== caseId) set({ activeId: caseId });
        const wd = weekday(date);
        const id = say(
          `Diary mein likh diya: ${c.title}, ${fmtSpoken(date)} (${EN_WEEKDAYS[wd]}), ${purpose.toLowerCase()}. ${c.clientName} ko ${LANG_LABEL[c.clientLang]} mein update bhej doon?`,
          `डायरी में लिख दिया। ${fmtHi(date, false)}, ${HI_WEEKDAYS[wd]}, ${h.purposeHi}। क्लाइंट को अपडेट भेज दूँ?`,
          { tone: "info", card: { type: "note", caseId, noteId: note.id } },
        );
        set({ pending: { kind: "send_note", caseId, noteId: note.id, feedId: id } });
        translateNote(caseId, note.id);
      };

      const run = async (intent: Intent) => {
        const s = get();
        const c = active();
        const p = s.pending;

        switch (intent.type) {
          case "confirm": {
            if (!p) {
              say("Kis baat ke liye haan? Kaam bataiye.", "किस बात के लिए हाँ? काम बताइए।", { card: { type: "examples", items: EXAMPLES } });
              return;
            }
            if (p.action === "import") {
              resolvePending();
              get().importMeeting();
              return;
            }
            if (p.kind === "confirm" && p.updates) {
              const caseId = p.caseId ?? c.id;
              resolvePending();
              applyUpdates(caseId, p.updates, "high");
              if (p.afterConfirm === "deadline") {
                announceDeadline();
              } else {
                const docs = c.docs.length;
                say(
                  docs ? `Ho gaya. ${docs > 1 ? "Sabhi" : "Document mein"} ${docs > 1 ? `${docs} documents mein` : ""} badal diya.`.replace(/\s+/g, " ") : "Ho gaya. Case card update kar diya.",
                  "हो गया। बदल दिया।",
                  { tone: "ok" },
                );
                const touchesDates = p.updates.some((u) => FIELD_META[u.field].kind === "date");
                if (touchesDates) announceDeadline();
              }
              return;
            }
            if (p.kind === "send_note" && p.caseId && p.noteId) {
              const caseId = p.caseId;
              const noteId = p.noteId;
              resolvePending();
              const target = get().cases.find((x) => x.id === caseId)!;
              const note = target.notes.find((n) => n.id === noteId)!;
              const wa = get().integrations.whatsapp;
              patchCase(caseId, (x) => ({
                ...x,
                notes: x.notes.map((n) => (n.id === noteId ? { ...n, status: "sent", channel: wa ? "whatsapp" : "preview" } : n)),
              }));
              get().openPhone(caseId, noteId);
              if (!wa) {
                say(
                  `Bhej diya — ${target.clientName} ke phone par voice note (preview). WhatsApp jodne par asli message jayega.`,
                  null,
                  { tone: "ok" },
                );
                return;
              }
              say(`${target.clientName} ko WhatsApp par bhej raha hoon…`, null, { tone: "info" });
              fetch("/api/whatsapp/send", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ caseId, noteId, to: target.clientPhone, text: note.text, lang: note.lang, title: target.title }),
              })
                .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }))
                .then(({ ok, d }) => {
                  if (ok && d.ok) {
                    say(
                      `WhatsApp par chala gaya: text${d.voice ? " aur voice note" : ""}, ${d.to ? `+${d.to}` : target.clientName} ko.`,
                      "व्हाट्सऐप पर भेज दिया।",
                      { tone: "ok" },
                    );
                  } else {
                    say(`WhatsApp ne mana kiya: ${d.message ?? "error"}. ${d.hint ?? ""}`.trim(), null, { tone: "warn" });
                  }
                })
                .catch(() => say("WhatsApp tak nahi pahuncha. Internet dekhiye.", null, { tone: "warn" }));
              return;
            }
            say("Theek hai. Ab bataiye.", null);
            return;
          }

          case "deny": {
            if (p?.action === "import") {
              resolvePending();
              say("Theek hai. Jab chahein, Import dabaiye.", null);
              return;
            }
            if (p?.kind === "confirm" && p.updates) {
              const caseId = p.caseId ?? c.id;
              resolvePending();
              if (p.provisional) revertUpdates(caseId, p.updates);
              const first = p.updates.find((u) => FIELD_META[u.field].kind === "date") ?? p.updates[0];
              const id = say(
                `Theek hai, wapas kar diya. Sahi ${FIELD_META[first.field].label.toLowerCase()} bataiye.`,
                "ठीक है, वापस कर दिया। सही जानकारी बताइए।",
                { tone: "warn" },
              );
              set({ pending: { kind: "field", field: first.field, caseId, feedId: id } });
              return;
            }
            if (p?.kind === "send_note") {
              resolvePending();
              say("Theek hai, nahi bheja. Update draft mein rakha hai.", "ठीक है, नहीं भेजा।");
              return;
            }
            resolvePending();
            say("Theek hai.", null);
            return;
          }

          case "draft": {
            if (!c.imported) {
              say("Pehle client meeting import kijiye, phir draft banata hoon.", "पहले क्लाइंट मीटिंग इम्पोर्ट कीजिए।", {
                tone: "warn",
                card: { type: "action", label: "Import meeting", action: "import" },
              });
              set({ pending: { kind: "confirm", action: "import", caseId: c.id } });
              return;
            }
            const kind = intent.doc ?? "complaint";
            resolvePending();
            // dates and money stay provisional until read back; everything else is taken as said
            const needsReadback = (u: FieldUpdate) => FIELD_META[u.field].kind === "date" || u.field === "amount";
            if (intent.updates.length) applyUpdates(c.id, intent.updates, (u) => (needsReadback(u) ? "low" : "high"));
            const lim = limitationFor(active(), get().asOf);
            if (kind === "condonation" && lim.verdict.state !== "late") {
              say("Filing samay par hai, condonation ki zarurat nahi.", "फ़ाइलिंग समय पर है, विलंब क्षमा की ज़रूरत नहीं।", { tone: "ok" });
              return;
            }
            patchCase(c.id, (x) => ({
              ...x,
              docs: x.docs.some((d) => d.kind === kind) ? x.docs : [...x.docs, { kind, createdAt: Date.now() }],
            }));
            set({ activeDoc: kind });
            markFresh(c.id, kind);
            const label = DOC_LABEL[kind].en;
            const labelHi = DOC_LABEL[kind].hi;
            const toCheck = intent.updates.filter(needsReadback);
            if (toCheck.length) {
              const sp = spokenUpdates(toCheck);
              const id = say(
                `${label} taiyaar hai. Ek baar pakka kar lein: ${sp.text}. Sahi hai?`,
                `${labelHi} तैयार है। ${sp.hi}। सही है?`,
                { tone: "info", card: { type: "readback", items: readback(intent.updates) } },
              );
              set({ pending: { kind: "confirm", updates: toCheck, provisional: true, afterConfirm: "deadline", caseId: c.id, feedId: id } });
            } else if (kind === "notice" && lim.noticeDeadline) {
              const left = Math.max(0, Math.round((Date.parse(lim.noticeDeadline) - Date.parse(get().asOf)) / 86_400_000));
              say(
                `Legal notice taiyaar hai. Ise ${fmtSpoken(lim.noticeDeadline)} tak bhejna zaroori hai: ${left} din baaki. Speed post se bhejiye aur tracking report sambhaal ke rakhiye.`,
                `विधिक नोटिस तैयार है। इसे ${fmtHi(lim.noticeDeadline, false)} तक भेजना ज़रूरी है।`,
                { tone: left <= 5 ? "warn" : "ok" },
              );
            } else {
              say(`${label} taiyaar hai.`, `${labelHi} तैयार है।`, { tone: "ok" });
              if (kind === "complaint") announceDeadline();
            }
            return;
          }

          case "set_fields": {
            if (!intent.updates.length) return;
            const items = readback(intent.updates);
            let warn: string | undefined;
            const amt = intent.updates.find((u) => u.field === "amount");
            const old = Number(c.facts.amount.value ?? 0);
            if (amt && old) {
              const ratio = Number(amt.value) / old;
              if (ratio >= 10 || ratio <= 0.1) warn = `Yeh purani rakam ₹${formatINR(old)} se das guna alag hai. Kahin "${formatINR(Number(amt.value))}" galat to nahi suna?`;
            }
            const rel = intent.updates.some((u) => u.relative);
            const sp = spokenUpdates(intent.updates);
            const id = say(
              `${sp.text ? sp.text.charAt(0).toUpperCase() + sp.text.slice(1) : "Badlav"}${rel ? " (relative tareekh ko calendar date mein badla)" : ""}. Sahi hai?`,
              `${sp.hi || "बदलाव"}। सही है?`,
              { tone: warn ? "warn" : "info", card: { type: "readback", items, warn } },
            );
            set({ pending: { kind: "confirm", updates: intent.updates, provisional: false, afterConfirm: null, caseId: c.id, feedId: id } });
            return;
          }

          case "delay_reason": {
            const said = intent.reasonText ?? "";
            const hi = intent.reasonHi ?? formalDelayReason(said, get().asOf);
            resolvePending();
            const lim = limitationFor(c, get().asOf);
            patchCase(c.id, (x) => ({ ...x, delayReason: { said, hi } }));
            if (lim.verdict.state !== "late") {
              say("Note kar liya. Filing abhi samay par hai, condonation ki zarurat nahi.", "नोट कर लिया।", { tone: "ok" });
              return;
            }
            patchCase(c.id, (x) => ({
              ...x,
              docs: x.docs.some((d) => d.kind === "condonation") ? x.docs : [...x.docs, { kind: "condonation", createdAt: Date.now() }],
            }));
            set({ activeDoc: "condonation" });
            markFresh(c.id, "condonation");
            say(
              `Delay condonation application taiyaar hai, ${lim.verdict.days} din ki deri ke liye, dhara 142(1)(b) ke proviso mein. Complaint ke saath lagegi. Discharge summary saath rakhiyega.`,
              `विलंब क्षमा प्रार्थना पत्र तैयार है। परिवाद के साथ लगेगा।`,
              { tone: "ok" },
            );
            return;
          }

          case "add_hearing": {
            let matches = intent.caseRef ? findCases(intent.caseRef) : [c];
            if (!matches.length) matches = [c];
            if (!intent.date) {
              say("Agli tareekh kya hai? Jaise: \"agli tareekh 14 January\".", "अगली तारीख क्या है?", { tone: "warn" });
              return;
            }
            if (matches.length > 1) {
              const options = matches.map((m) => ({ id: m.id, label: m.clientName, sub: m.title }));
              const ref = intent.caseRef ?? "";
              const id = say(
                `${matches.length} ${ref.charAt(0).toUpperCase() + ref.slice(1)} case hain: ${options.map((o) => o.label).join(" ya ")}?`,
                `${options.map((o) => o.label).join(" या ")}?`,
                { tone: "warn", card: { type: "choices", options } },
              );
              set({ pending: { kind: "pick_case", options, intent, feedId: id } });
              return;
            }
            resolvePending();
            addHearing(matches[0].id, intent.date, intent.purpose ?? "Hearing");
            return;
          }

          case "switch_case": {
            const ref = intent.caseRef;
            if (p?.kind === "pick_case" && p.options) {
              const pick =
                p.options.find((o) => ref && (o.label.toLowerCase().includes(ref.toLowerCase()) || o.id === ref)) ??
                null;
              if (!pick) {
                say("Kaunsa? Naam boliye.", "कौन सा? नाम बोलिए।", { tone: "warn" });
                return;
              }
              const saved = p.intent;
              resolvePending();
              if (saved?.type === "add_hearing" && saved.date) addHearing(pick.id, saved.date, saved.purpose ?? "Hearing");
              else {
                set({ activeId: pick.id, activeDoc: null });
                get().nav?.(`/app/case/${pick.id}`);
              }
              return;
            }
            const m = findCases(ref);
            if (m.length === 1) {
              set({ activeId: m[0].id, activeDoc: m[0].docs[0]?.kind ?? null });
              get().nav?.(`/app/case/${m[0].id}`);
              say(`${m[0].title} khol diya.`, null);
            } else if (m.length > 1) {
              const options = m.map((x) => ({ id: x.id, label: x.clientName, sub: x.title }));
              const id = say(`Kaunsa: ${options.map((o) => o.label).join(" ya ")}?`, null, { card: { type: "choices", options } });
              set({ pending: { kind: "pick_case", options, intent: emptyIntent("switch_case"), feedId: id } });
            } else {
              say("Yeh case nahi mila.", "यह केस नहीं मिला।", { tone: "warn" });
            }
            return;
          }

          case "send_update": {
            const target = (intent.caseRef && findCases(intent.caseRef)[0]) || c;
            const h = [...target.hearings].reverse()[0];
            if (!h) {
              say("Is case mein abhi koi agli tareekh nahi hai. Pehle tareekh bataiye.", "अभी कोई अगली तारीख नहीं है।", { tone: "warn" });
              return;
            }
            const upd = clientUpdate(target, h, ADVOCATE);
            const note = { id: uid(), lang: upd.lang, text: upd.text, createdAt: Date.now(), status: "draft" as const, channel: "preview" as const };
            patchCase(target.id, (x) => ({ ...x, notes: [...x.notes, note] }));
            const id = say(`${target.clientName} ke liye update taiyaar. Bhej doon?`, "अपडेट तैयार है। भेज दूँ?", {
              card: { type: "note", caseId: target.id, noteId: note.id },
            });
            set({ pending: { kind: "send_note", caseId: target.id, noteId: note.id, feedId: id } });
            return;
          }

          case "export": {
            if (!c.docs.length) {
              say("Abhi koi document nahi bana. Pehle draft banwaiye.", "अभी कोई दस्तावेज़ नहीं बना।", { tone: "warn" });
              return;
            }
            await get().exportDoc(intent.format ?? "docx");
            return;
          }

          case "ask": {
            if (intent.topic === "last_date" || intent.topic === "status") {
              const lim = limitationFor(c, get().asOf);
              if (!lim.effectiveLastDate) {
                say(`Abhi gin nahi sakta. ${lim.missing[0]?.askHi ?? "Notice ki tareekhein chahiye."}`, null, { tone: "warn" });
                return;
              }
              const v = lim.verdict;
              say(
                `Aakhri tareekh ${fmtSpoken(lim.effectiveLastDate)} ${v.state === "late" ? `thi, ${v.days} din late` : `hai, ${v.days} din baaki`}. Cause of action ${fmtSpoken(lim.causeOfAction!)} ko bana.`,
                `आख़िरी तारीख ${fmtHi(lim.effectiveLastDate, false)} ${v.state === "late" ? "थी" : "है"}।`,
                { tone: v.state === "late" ? "alert" : "ok" },
              );
              return;
            }
            const day = intent.topic === "hearings_tomorrow" ? addDays(get().asOf, 1) : get().asOf;
            const list = get().cases.flatMap((x) => x.hearings.filter((h) => h.date === day).map((h) => ({ x, h })));
            const when = intent.topic === "hearings_tomorrow" ? "Kal" : "Aaj";
            if (!list.length) {
              say(`${when} koi peshi nahi hai.`, `${when === "Kal" ? "कल" : "आज"} कोई पेशी नहीं है।`, { tone: "ok" });
            } else {
              say(
                `${when} ${list.length} peshi: ${list.map(({ x, h }) => `${x.title} (${h.purpose.toLowerCase()})`).join(", ")}.`,
                `${when === "Kal" ? "कल" : "आज"} ${list.length} पेशी है।`,
                { tone: "info" },
              );
            }
            return;
          }

          case "add_section": {
            const num = (intent.section ?? "").toUpperCase();
            const act = (intent.act ?? "").toUpperCase().replace("NI ACT", "NI");
            const mapped = act === "IPC" || act === "CRPC" ? mapOldSection(act === "CRPC" ? "CrPC" : "IPC", num) : null;
            say(
              mapped
                ? `${mapped.from} ab ${mapped.to} hai (1 July 2024 se). Lekin yeh Section 138 complaint mein nahi lagti, isliye maine nahi joda. Cheating ka alag FIR/complaint banta hai.`
                : `Dhara ${num} meri verified suchi mein nahi hai, isliye nahi joda. Main bina source ke koi dhara nahi likhta.`,
              "यह धारा इस परिवाद में नहीं लगती, इसलिए नहीं जोड़ी।",
              { tone: "warn", card: mapped ? { type: "law", from: mapped.from, to: mapped.to, topic: mapped.topic, blocked: true } : undefined },
            );
            return;
          }

          case "unknown": {
            say(
              intent.unknownReason === "too_short"
                ? "Shor ki wajah se samajh nahi aaya. Dobara boliye, jaise:"
                : "Yeh samajh nahi aaya. Main yeh kar sakta hoon:",
              intent.unknownReason === "too_short" ? "शोर की वजह से समझ नहीं आया, दोबारा बोलिए।" : "यह समझ नहीं आया।",
              { tone: "warn", card: { type: "examples", items: EXAMPLES } },
            );
            return;
          }
        }
      };

      return {
        ...initial(),
        nav: null,
        autoSend: true,
        integrations: { ai: false, tts: false, whatsapp: false, checked: false },

        hydrate: ({ mode, cases, asOf, user }) => {
          const prev = get();
          const keepActive = cases.some((c) => c.id === prev.activeId) ? prev.activeId : null;
          const g = greeting(cases, user ?? null);
          set({
            mode,
            ready: true,
            user: user ?? null,
            cases,
            asOf: asOf ?? prev.asOf ?? DEFAULT_AS_OF,
            ...(prev.feed.length && keepActive ? { activeId: keepActive } : g),
          });
        },
        setNav: (fn) => set({ nav: fn }),
        setAutoSend: (v) => set({ autoSend: v }),
        setDocLang: (lang) => {
          const c = active();
          if (!c) return;
          patchCase(c.id, (x) => ({ ...x, docLang: lang }));
          say(lang === "en" ? "Ab documents English mein." : "अब दस्तावेज़ हिन्दी में।", null, { tone: "ok" });
        },
        addCase: (c, open = true) => {
          set((s) => ({ cases: s.cases.some((x) => x.id === c.id) ? s.cases.map((x) => (x.id === c.id ? c : x)) : [...s.cases, c] }));
          if (open) get().selectCase(c.id);
        },
        setAsOf: (d) => {
          set({ asOf: d });
          if (get().mode === "remote") {
            fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ asOf: d }) }).catch(() => {});
          }
        },
        selectCase: (id) => {
          if (id === get().activeId) return;
          const c = get().cases.find((x) => x.id === id);
          // a question about one case must never capture an answer meant for another
          const p = get().pending;
          if (p && p.caseId !== id) resolvePending();
          const divider: FeedItem = { id: uid(), role: "divider", text: c?.title ?? "", at: Date.now() };
          set((s) => ({
            activeId: id,
            activeDoc: c?.docs[c.docs.length - 1]?.kind ?? null,
            focusField: null,
            feed: s.feed[s.feed.length - 1]?.role === "divider" ? [...s.feed.slice(0, -1), divider] : [...s.feed, divider].slice(-60),
          }));
          if (c && !c.imported) set({ pending: { kind: "confirm", action: "import", caseId: c.id } });
        },
        setActiveDoc: (k) => set({ activeDoc: k }),
        setIntegrations: (i) => set((s) => ({ integrations: { ...s.integrations, ...i, checked: true } })),
        setMuted: (m) => {
          if (m) stopSpeaking();
          set({ muted: m, speaking: false });
        },
        setFocusField: (f) => set({ focusField: f }),
        say,

        importMeeting: (caseId) => {
          const c = caseId ? get().cases.find((x) => x.id === caseId) : active();
          if (!c || c.imported || get().importing) return;
          if (caseId && get().activeId !== caseId) set({ activeId: caseId });
          if (get().pending?.action === "import") resolvePending();
          const source: Partial<Facts> = c.extracted ?? (c.id === "gupta" ? GUPTA_IMPORTED : {});
          const order = [...IMPORT_ORDER, ...FIELDS.map((f) => f.key).filter((k) => !IMPORT_ORDER.includes(k))].filter((k) => source[k]?.value);
          set({ importing: c.id });
          order.forEach((field, i) => {
            setTimeout(() => {
              patchCase(c.id, (x) => ({ ...x, facts: { ...x.facts, [field]: { ...source[field]!, changedAt: Date.now() } } }));
              flash([field]);
            }, 140 + i * 110);
          });
          setTimeout(() => {
            patchCase(c.id, (x) => ({ ...x, imported: true, extracted: undefined, facts: { ...x.facts, ...(source as Facts), ...pickSet(x.facts) } }));
            set({ importing: null });
            const after = get().cases.find((x) => x.id === c.id)!;
            const lim = limitationFor(after, get().asOf);
            const unsure = order.filter((k) => source[k]?.confidence === "low");
            const q = lim.missing[0];
            const id = say(
              `Meeting se ${order.length} tathya nikale, har ek ke saath client ki line.${
                unsure.length ? ` ${unsure.map((k) => FIELD_META[k].label.toLowerCase()).join(", ")} client ko pakka yaad nahi tha — use peela kar diya hai.` : ""
              }${q ? ` ${q.askHi}` : ""}`,
              `मीटिंग से ${order.length} तथ्य निकाले।${q ? " " + q.askHi : ""}`,
              { tone: "info" },
            );
            if (q) set({ pending: { kind: "field", field: q.field, caseId: c.id, feedId: id } });
          }, 260 + order.length * 110);
        },

        submit: async (raw, via = "typed") => {
          const text = raw.trim();
          if (!text || get().busy) return;
          stopSpeaking();
          set((s) => ({ feed: [...s.feed, { id: uid(), role: "user" as const, text, via, at: Date.now() }].slice(-60), busy: true }));
          const s = get();
          const c = active();
          const ctx = {
            asOf: s.asOf,
            pending: s.pending ? { kind: s.pending.kind, field: s.pending.field } : null,
            facts: c.facts,
            cases: s.cases.map((x) => ({ id: x.id, aliases: x.aliases })),
          };
          let intent: Intent | null = null;
          if (s.integrations.ai) {
            try {
              const res = await fetch("/api/ai/command", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  text,
                  asOf: s.asOf,
                  pending: ctx.pending,
                  activeCase: { title: c.title, facts: Object.fromEntries(Object.entries(c.facts).map(([k, v]) => [k, v.value])) },
                  cases: s.cases.map((x) => ({ id: x.id, title: x.title, client: x.clientName, aliases: x.aliases })),
                }),
              });
              if (res.ok) intent = (await res.json()).intent as Intent;
            } catch {
              intent = null;
            }
          }
          // Yes/no and pending answers are always handled locally: instant and deterministic.
          const local = parseOffline(text, ctx);
          if (!intent || local.type === "confirm" || local.type === "deny") intent = local;
          try {
            await run(intent);
          } finally {
            set({ busy: false });
          }
        },

        exportDoc: async (format) => {
          const c = active();
          const kind = get().activeDoc ?? c.docs[0]?.kind;
          if (!kind) return;
          if (format === "pdf") {
            say("Print window khul rahi hai. PDF ke liye \"Save as PDF\" chuniye.", null);
            setTimeout(() => window.print(), 300);
            return;
          }
          const { downloadDocx } = await import("./export/docx");
          await downloadDocx(c, kind, get().asOf);
          say(
            `Word file download ho gayi. Court format, A4, ${c.docLang === "en" ? "English" : "Hindi"} font.`,
            "वर्ड फ़ाइल डाउनलोड हो गई।",
            { tone: "ok" },
          );
        },

        openPhone: (caseId, noteId) => set((s) => ({ phone: { open: true, caseId, noteId, autoplay: s.phone.autoplay + 1 } })),
        closePhone: () => set((s) => ({ phone: { ...s.phone, open: false } })),
        markPlayed: (caseId, noteId) =>
          patchCase(caseId, (x) => ({ ...x, notes: x.notes.map((n) => (n.id === noteId ? { ...n, status: "played" } : n)) })),

        reset: () => {
          stopSpeaking();
          const { mode, user, nav, integrations, muted, autoSend } = get();
          set({ ...initial(), mode, user, nav, integrations, muted, autoSend, ready: false });
        },
      };
    },
    {
      name: "munshi-v2",
      version: 2,
      storage: createJSONStorage(() => memoryStorage),
      // with a database the server owns the cases; only preferences stay in the browser
      partialize: (s) =>
        s.mode === "local"
          ? { mode: s.mode, asOf: s.asOf, cases: s.cases, activeId: s.activeId, activeDoc: s.activeDoc, feed: s.feed, pending: s.pending, muted: s.muted, autoSend: s.autoSend }
          : { muted: s.muted, autoSend: s.autoSend },
    },
  ),
);

export function useActiveCase(): CaseFile {
  return useMunshi((s) => s.cases.find((c) => c.id === s.activeId) ?? s.cases[0]);
}

/** Facts the advocate already set by hand win over imported ones. */
function pickSet(f: Facts): Partial<Facts> {
  return Object.fromEntries(Object.entries(f).filter(([, v]) => v?.value && v.evidence?.quote === "Dictated by advocate")) as Partial<Facts>;
}
