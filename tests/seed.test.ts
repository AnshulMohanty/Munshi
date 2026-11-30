import { describe, expect, it } from "vitest";
import { chamberCases } from "@/lib/seed/chamber";
import { sampleMeetings } from "@/lib/seed/meetings";
import { COURT_HOLIDAYS, DEFAULT_AS_OF, seedCases } from "@/lib/seed";
import { limitationFor } from "@/lib/derive";
import { addDays, addMonths, cmp, diffDays, isISODate, makeISO, weekday, type ISODate } from "@/lib/law/dates";
import { LANG_LABEL, type CaseFile, type FieldKey, type LangCode } from "@/lib/types";

const TODAY = DEFAULT_AS_OF;
const cases = chamberCases();
const demo = seedCases();
const meetings = sampleMeetings();

const val = (c: CaseFile, k: FieldKey) => c.facts[k]?.value ?? null;
const byStage = (s: CaseFile["stage"]) => cases.filter((c) => c.stage === s);
const isRealDate = (s: string | null | undefined): s is ISODate => {
  if (!isISODate(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  return makeISO(y, m, d) === s;
};
const DEVANAGARI = /[ऀ-ॿ]/;
const FORBIDDEN = /gupta|verma|sharma|गुप्ता|वर्मा|शर्मा/i;
const PURPOSES = [
  "Evidence", "Arguments", "Statement of accused", "Judgment", "Summons",
  "Appearance", "Cognizance hearing", "Hearing", "Cross-examination", "Compromise",
];
const DATE_FIELDS: FieldKey[] = [
  "chequeDate", "presentedDate", "memoDate", "memoReceivedDate", "noticeSentDate", "noticeServedDate",
];
const SCRIPT: Partial<Record<LangCode, RegExp>> = {
  "bn-IN": /[ঀ-৿]/, "as-IN": /[ঀ-৿]/, "ta-IN": /[஀-௿]/,
  "ur-IN": /[؀-ۿ]/, "pa-IN": /[਀-੿]/, "od-IN": /[଀-୿]/,
  "gu-IN": /[઀-૿]/, "ml-IN": /[ഀ-ൿ]/, "te-IN": /[ఀ-౿]/,
  "kn-IN": /[ಀ-೿]/, "mr-IN": DEVANAGARI, "ne-IN": DEVANAGARI, "mai-IN": DEVANAGARI,
  "en-IN": /^[A-Za-z .']+$/,
};
const secs = (at: string) => {
  const [m, s] = at.split(":").map(Number);
  return m * 60 + s;
};

describe("chamber cases: shape", () => {
  it("has about 36 cases: ~8 notice, ~6 complaint, ~22 filed", () => {
    expect(cases.length).toBeGreaterThanOrEqual(34);
    expect(cases.length).toBeLessThanOrEqual(38);
    expect(byStage("notice").length).toBeGreaterThanOrEqual(7);
    expect(byStage("notice").length).toBeLessThanOrEqual(9);
    expect(byStage("complaint").length).toBeGreaterThanOrEqual(5);
    expect(byStage("complaint").length).toBeLessThanOrEqual(7);
    expect(byStage("filed").length).toBeGreaterThanOrEqual(20);
    expect(byStage("filed").length).toBeLessThanOrEqual(24);
  });

  it("is deterministic", () => {
    expect(JSON.stringify(chamberCases())).toBe(JSON.stringify(cases));
    expect(JSON.stringify(sampleMeetings())).toBe(JSON.stringify(meetings));
  });

  it("ids are unique and never clash with the scripted demo cases", () => {
    const ids = [...demo, ...cases].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const reserved of ["gupta", "rsharma", "vsharma"]) {
      expect(cases.some((c) => c.id === reserved)).toBe(false);
    }
    const meetingIds = meetings.map((m) => m.id);
    expect(new Set([...ids, ...meetingIds]).size).toBe(ids.length + meetingIds.length);
  });

  it("never uses the surnames the demo script depends on", () => {
    expect(JSON.stringify(cases)).not.toMatch(FORBIDDEN);
    expect(JSON.stringify(meetings)).not.toMatch(FORBIDDEN);
  });

  it("does not change which case a demo name resolves to", () => {
    const all = [...demo, ...cases];
    // mirrors findCases() in lib/store.ts
    const find = (ref: string) => {
      const r = ref.toLowerCase();
      return all.filter((c) => c.aliases.some((a) => a.toLowerCase() === r) || c.title.toLowerCase().includes(r));
    };
    for (const d of demo) {
      for (const alias of d.aliases) {
        expect(find(alias).every((c) => demo.includes(c)), `"${alias}"`).toBe(true);
      }
    }
  });

  it("aliases are lowercase, cover Roman and Devanagari, and are not shared between cases", () => {
    const seen = new Map<string, string>();
    for (const c of cases) {
      expect(c.aliases.length).toBeGreaterThanOrEqual(4);
      expect(c.aliases.some((a) => /^[a-z ]+$/.test(a)), c.id).toBe(true);
      expect(c.aliases.some((a) => DEVANAGARI.test(a)), c.id).toBe(true);
      for (const a of c.aliases) {
        expect(a).toBe(a.toLowerCase());
        expect(seen.get(a) ?? c.id, `alias "${a}"`).toBe(c.id);
        seen.set(a, c.id);
      }
    }
  });

  it("every client has a valid language and a realistic phone number", () => {
    const langs = Object.keys(LANG_LABEL);
    const phones = new Set<string>([...demo.map((c) => c.clientPhone)]);
    for (const c of cases) {
      expect(langs).toContain(c.clientLang);
      expect(c.clientPhone).toMatch(/^\+91 9\d{4} \d{5}$/);
      expect(phones.has(c.clientPhone), c.clientPhone).toBe(false);
      phones.add(c.clientPhone);
      expect(c.imported).toBe(true);
      expect(c.source).toBe("demo");
      expect(c.clientNameHi).toMatch(DEVANAGARI);
    }
  });

  it("is mostly Hindi, with migrant and English-speaking clients greeted in their own script", () => {
    const hindi = cases.filter((c) => c.clientLang === "hi-IN").length;
    expect(hindi / cases.length).toBeGreaterThan(0.4);
    const langs = new Set(cases.map((c) => c.clientLang));
    for (const l of ["bn-IN", "ur-IN", "od-IN", "mr-IN", "pa-IN", "ta-IN", "te-IN", "gu-IN", "ml-IN", "kn-IN", "as-IN", "ne-IN", "mai-IN", "en-IN"] as LangCode[]) {
      expect(langs.has(l), l).toBe(true);
    }
    for (const c of cases.filter((x) => x.clientLang !== "hi-IN")) {
      expect(c.clientNameLocal, c.id).toBeTruthy();
      const script = SCRIPT[c.clientLang];
      if (script) expect(c.clientNameLocal!, c.id).toMatch(script);
    }
  });
});

describe("chamber cases: facts", () => {
  it("amounts, cheque numbers, parties and banks look real", () => {
    const chequeNos = new Set<string>();
    for (const c of cases) {
      const amount = Number(val(c, "amount"));
      expect(amount).toBeGreaterThanOrEqual(25_000);
      expect(amount).toBeLessThanOrEqual(45_00_000);
      const no = val(c, "chequeNo")!;
      expect(no).toMatch(/^\d{6}$/);
      expect(chequeNos.has(no)).toBe(false);
      chequeNos.add(no);
      for (const k of ["complainantName", "complainantFather", "complainantAddress", "accusedName", "accusedFather", "accusedAddress", "debtNature", "draweeBank", "payeeBank", "dishonourReason"] as FieldKey[]) {
        expect(val(c, k), `${c.id}.${k}`).toMatch(DEVANAGARI);
      }
      expect(val(c, "payeeBank")).toMatch(/शाखा .+, लखनऊ$/);
      expect(val(c, "payeeDistrict")).toBe("लखनऊ");
    }
    const amounts = cases.map((c) => Number(val(c, "amount")));
    expect(Math.min(...amounts)).toBe(25_000);
    expect(Math.max(...amounts)).toBe(45_00_000);
    expect(cases.filter((c) => val(c, "accusedName")!.startsWith("मैसर्स")).length).toBeGreaterThanOrEqual(10);
    const reasons = new Set(cases.map((c) => val(c, "dishonourReason")));
    expect([...reasons].sort()).toEqual(
      ["अपर्याप्त निधि", "आहर्ता द्वारा भुगतान रोका गया", "खाता बंद", "व्यवस्था से अधिक", "हस्ताक्षर भिन्न"].sort(),
    );
    expect(new Set(cases.map((c) => val(c, "draweeBank")!.split(",")[0])).size).toBeGreaterThanOrEqual(12);
    expect(new Set(cases.map((c) => val(c, "debtNature"))).size).toBe(cases.length);
  });

  it("every date is a real ISO date and the cheque trail is in legal order", () => {
    for (const c of cases) {
      for (const k of DATE_FIELDS) {
        const d = val(c, k);
        if (d !== null) {
          expect(isRealDate(d), `${c.id}.${k} = ${d}`).toBe(true);
          expect(cmp(d, TODAY), `${c.id}.${k} is in the past`).toBeLessThan(0);
        }
      }
      const cheque = val(c, "chequeDate")!;
      const presented = val(c, "presentedDate")!;
      const memo = val(c, "memoDate")!;
      const received = val(c, "memoReceivedDate")!;
      const sent = val(c, "noticeSentDate");
      const served = val(c, "noticeServedDate");
      expect([cheque, presented, memo, received].every(Boolean), c.id).toBe(true);

      expect(cmp(cheque, presented), `${c.id}: presented after cheque date`).toBeLessThan(0);
      expect(cmp(presented, addDays(addMonths(cheque, 3), -1)), `${c.id}: presented within validity`).toBeLessThanOrEqual(0);
      expect(cmp(presented, memo), `${c.id}: memo after presentation`).toBeLessThan(0);
      expect(cmp(memo, received), `${c.id}: memo received on or after memo`).toBeLessThanOrEqual(0);
      expect(weekday(presented), `${c.id}: no bank on Sunday`).not.toBe(0);
      expect(weekday(memo), `${c.id}: no bank on Sunday`).not.toBe(0);
      if (sent) {
        expect(cmp(received, sent), `${c.id}: notice after memo`).toBeLessThanOrEqual(0);
        expect(diffDays(received, sent), `${c.id}: notice within 30 days`).toBeLessThanOrEqual(30);
      }
      if (served) {
        expect(sent, `${c.id}: served needs sent`).toBeTruthy();
        expect(cmp(sent!, served), `${c.id}: served after sent`).toBeLessThan(0);
      }
      if (c.stage === "notice") expect(served, c.id).toBeNull();
      if (c.stage !== "notice") expect(served, c.id).toBeTruthy();
      if (c.stage === "filed") {
        expect(isRealDate(c.filedOn), c.id).toBe(true);
        expect(cmp(c.filedOn!, TODAY)).toBeLessThan(0);
        expect(weekday(c.filedOn!), `${c.id}: filed on a working day`).not.toBe(0);
        expect(val(c, "court"), c.id).toMatch(/लखनऊ$/);
      } else {
        expect(c.filedOn, c.id).toBeUndefined();
      }
    }
  });
});

describe("chamber cases: limitation as of 7 Dec 2026", () => {
  const lim = new Map(cases.map((c) => [c.id, limitationFor(c, TODAY)]));

  it("nothing is blocked", () => {
    for (const c of cases) expect(lim.get(c.id)!.verdict.state, c.id).not.toBe("blocked");
  });

  it("exactly two unsent notices fall due within 1 to 6 days, none is overdue", () => {
    const unsent = byStage("notice").filter((c) => !val(c, "noticeSentDate"));
    const days = unsent.map((c) => diffDays(TODAY, lim.get(c.id)!.noticeDeadline!));
    expect(days.every((d) => d >= 1)).toBe(true);
    expect(days.filter((d) => d >= 1 && d <= 6)).toHaveLength(2);
    for (const c of byStage("notice")) expect(lim.get(c.id)!.verdict.state).toBe("incomplete");
  });

  it("one complaint is due within five days and one is still premature", () => {
    const complaints = byStage("complaint").map((c) => lim.get(c.id)!.verdict);
    const urgent = complaints.filter((v) => v.state === "on_time" && v.days >= 1 && v.days <= 5);
    expect(urgent).toHaveLength(1);
    expect(complaints.filter((v) => v.state === "premature")).toHaveLength(1);
    expect(complaints.every((v) => v.state === "on_time" || v.state === "premature")).toBe(true);
  });

  it("one complaint's last date moves past the Christmas holiday", () => {
    const shifted = byStage("complaint").filter((c) => lim.get(c.id)!.shiftedForHoliday);
    expect(shifted.map((c) => lim.get(c.id)!.lastDate)).toEqual(["2026-12-25"]);
    expect(lim.get(shifted[0].id)!.effectiveLastDate).toBe("2026-12-26");
  });

  it("every filed case was filed in time", () => {
    for (const c of byStage("filed")) {
      const r = lim.get(c.id)!;
      expect(r.verdict.state, c.id).toBe("on_time");
      expect(cmp(c.filedOn!, r.causeOfAction!), c.id).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("chamber cases: diary", () => {
  const all = cases.flatMap((c) => c.hearings.map((h) => ({ c, h })));
  const weekEnd = addDays(TODAY, 5);

  it("only filed cases have hearings, 1 to 3 each, in order and after filing", () => {
    for (const c of cases) {
      if (c.stage !== "filed") {
        expect(c.hearings, c.id).toHaveLength(0);
        continue;
      }
      expect(c.hearings.length, c.id).toBeGreaterThanOrEqual(1);
      expect(c.hearings.length, c.id).toBeLessThanOrEqual(3);
      expect(cmp(c.filedOn!, c.hearings[0].date), c.id).toBeLessThan(0);
      for (let i = 1; i < c.hearings.length; i++) {
        expect(cmp(c.hearings[i - 1].date, c.hearings[i].date), c.id).toBeLessThan(0);
      }
      expect(c.hearings.some((h) => cmp(h.date, TODAY) >= 0), `${c.id} has a next date`).toBe(true);
      expect(new Set(c.hearings.map((h) => h.id)).size).toBe(c.hearings.length);
    }
    const withPast = byStage("filed").filter((c) => c.hearings.some((h) => cmp(h.date, TODAY) < 0));
    expect(withPast.length).toBeGreaterThanOrEqual(byStage("filed").length / 2);
  });

  it("about 4 hearings today and about 6 more this week", () => {
    const today = all.filter(({ h }) => h.date === TODAY);
    const week = all.filter(({ h }) => cmp(h.date, TODAY) > 0 && cmp(h.date, weekEnd) <= 0);
    expect(today.length).toBeGreaterThanOrEqual(3);
    expect(today.length).toBeLessThanOrEqual(5);
    expect(week.length).toBeGreaterThanOrEqual(5);
    expect(week.length).toBeLessThanOrEqual(7);
  });

  it("future hearings stay within six weeks", () => {
    const later = all.filter(({ h }) => cmp(h.date, weekEnd) > 0);
    expect(later.length).toBeGreaterThanOrEqual(8);
    for (const { c, h } of later) expect(cmp(h.date, addDays(TODAY, 42)), c.id).toBeLessThanOrEqual(0);
  });

  it("no hearing falls on a Sunday or a court holiday", () => {
    for (const { c, h } of all) {
      expect(isRealDate(h.date), `${c.id} ${h.date}`).toBe(true);
      expect(weekday(h.date), `${c.id} ${h.date}`).not.toBe(0);
      expect(COURT_HOLIDAYS, `${c.id} ${h.date}`).not.toContain(h.date);
    }
  });

  it("uses the standard purposes, with Hindi", () => {
    for (const { h } of all) {
      expect(PURPOSES).toContain(h.purpose);
      expect(h.purposeHi).toMatch(DEVANAGARI);
    }
  });
});

describe("chamber cases: documents, updates, meetings", () => {
  it("filed cases carry the complaint, some with affidavit or vakalatnama", () => {
    for (const c of byStage("filed")) expect(c.docs.map((d) => d.kind), c.id).toContain("complaint");
    const extras = byStage("filed").filter((c) => c.docs.some((d) => d.kind === "affidavit" || d.kind === "vakalatnama"));
    expect(extras.length).toBeGreaterThanOrEqual(5);
  });

  it("some filed cases have past client updates sent on WhatsApp", () => {
    const withNotes = cases.filter((c) => c.notes.length);
    expect(withNotes.length).toBeGreaterThanOrEqual(4);
    for (const c of withNotes) {
      expect(c.stage).toBe("filed");
      for (const n of c.notes) {
        expect(["sent", "played"]).toContain(n.status);
        expect(n.channel).toBe("whatsapp");
        expect(Object.keys(LANG_LABEL)).toContain(n.lang);
        expect(n.createdAt).toBeLessThan(Date.UTC(2026, 11, 7));
        expect(n.text.length).toBeGreaterThan(40);
      }
    }
  });

  it("about 12 cases have a recorded meeting of 6 to 10 lines", () => {
    const recorded = cases.filter((c) => c.transcript.length);
    expect(recorded.length).toBeGreaterThanOrEqual(10);
    expect(recorded.length).toBeLessThanOrEqual(14);
    for (const c of recorded) {
      expect(c.transcript.length, c.id).toBeGreaterThanOrEqual(6);
      expect(c.transcript.length, c.id).toBeLessThanOrEqual(10);
      let prev = -1;
      for (const l of c.transcript) {
        expect(["Advocate", "Client"]).toContain(l.speaker);
        expect(l.at).toMatch(/^\d{2}:\d{2}$/);
        expect(secs(l.at)).toBeGreaterThan(prev);
        prev = secs(l.at);
      }
      expect(c.meetingWhen).toMatch(/Notetaker/);
    }
    const devanagari = recorded.filter((c) => c.transcript.every((l) => DEVANAGARI.test(l.text)));
    expect(devanagari.length).toBeGreaterThanOrEqual(2);
    expect(recorded.some((c) => c.clientLang === "en-IN")).toBe(true);
    expect(recorded.some((c) => c.transcript.some((l) => /aadaab|walid|qarz|raqam/i.test(l.text)))).toBe(true);
  });

  it("every piece of evidence quotes a real line of its meeting", () => {
    for (const c of cases) {
      for (const [k, fact] of Object.entries(c.facts)) {
        if (!fact.evidence) continue;
        const line = c.transcript.find((l) => l.at === fact.evidence!.at);
        expect(line, `${c.id}.${k}`).toBeTruthy();
        expect(line!.text).toContain(fact.evidence.quote);
      }
    }
  });

  it("every case has a meeting title and time", () => {
    for (const c of cases) {
      expect(c.meetingTitle.length).toBeGreaterThan(5);
      expect(c.meetingWhen.length).toBeGreaterThan(5);
    }
  });
});

describe("sample meetings", () => {
  it("are five first consultations not yet imported", () => {
    expect(meetings).toHaveLength(5);
    const caseNames = new Set(cases.map((c) => c.clientName.toLowerCase()));
    for (const m of meetings) {
      expect(m.source).toBe("sample");
      expect(Object.keys(LANG_LABEL)).toContain(m.language);
      expect(m.participants.length).toBeGreaterThanOrEqual(2);
      expect(caseNames.has(m.participants[1].toLowerCase())).toBe(false);
      const started = Date.parse(m.startedAt);
      expect(Number.isNaN(started)).toBe(false);
      expect(started).toBeLessThan(Date.parse(`${TODAY}T00:00:00+05:30`));
      expect(started).toBeGreaterThan(Date.parse("2026-11-23T00:00:00+05:30"));
    }
  });

  it("have 14 to 24 lines each with mm:ss timestamps", () => {
    for (const m of meetings) {
      expect(m.lines.length, m.id).toBeGreaterThanOrEqual(14);
      expect(m.lines.length, m.id).toBeLessThanOrEqual(24);
      let prev = -1;
      for (const l of m.lines) {
        expect(l.at).toMatch(/^\d{2}:\d{2}$/);
        expect(secs(l.at), m.id).toBeGreaterThan(prev);
        prev = secs(l.at);
        expect(["Advocate", "Client"]).toContain(l.speaker);
      }
      expect(m.durationSec).toBeGreaterThanOrEqual(prev);
    }
  });

  it("cover Hinglish, Devanagari, Urdu-flavoured, English and Bengali-mixed speech", () => {
    const text = (id: string) => meetings.find((m) => m.id === id)!.lines.map((l) => l.text).join(" ");
    expect(meetings.filter((m) => m.lines.every((l) => DEVANAGARI.test(l.text)))).toHaveLength(1);
    expect(text("mtg-upadhyay")).toMatch(/nahi nahi/);
    expect(text("mtg-upadhyay")).toMatch(/Pakka yaad nahi/);
    expect(text("mtg-rizvi")).toMatch(/walid/);
    expect(text("mtg-nair")).toMatch(/invoices/);
    expect(text("mtg-ghosh")).toMatch(/Ami|amar|bhalo/i);
    expect(new Set(meetings.map((m) => m.language))).toEqual(new Set(["hi-IN", "ur-IN", "en-IN", "bn-IN"]));
  });

  it("each carries the facts an extractor needs", () => {
    for (const m of meetings) {
      const text = m.lines.map((l) => l.text).join(" ");
      expect(m.lines[0].text, `${m.id}: greets the client by name`).toMatch(/[\p{L}\p{M}]+ (ji|जी)(?![\p{L}\p{M}])/u);
      expect(text, `${m.id}: cheque number`).toMatch(/\b\d{6}\b/);
      expect(text, `${m.id}: bank`).toMatch(/bank|बैंक/i);
      expect(text, `${m.id}: city`).toMatch(/Lucknow|लखनऊ/);
      expect(text, `${m.id}: month`).toMatch(/October|November|September|अक्टूबर|नवंबर/);
      expect(text, `${m.id}: fathers`).toMatch(/pitaji|walid|father|पिताजी|Baba/i);
    }
  });
});
