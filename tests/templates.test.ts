import { describe, expect, it } from "vitest";
import { inflateRawSync } from "node:zlib";
import { ADVOCATE, DEFAULT_AS_OF, GUPTA_IMPORTED, seedCases } from "@/lib/seed";
import { limitationFor } from "@/lib/derive";
import {
  DOC_LABEL, DOC_META, DOC_ORDER, amountToEnglishWords, enText, numberToEnglishWords, paraText, renderDoc,
  renderDocLang, toEnglishValue, type Para, type RenderedDoc, type Seg, type TemplateCtx,
} from "@/lib/templates";
import { scanCitations, sectionById } from "@/lib/law/sections";
import { buildDocx } from "@/lib/export/docx";
import { formalDelayReason } from "@/lib/commands/reason";
import { delayParaFromHi } from "@/lib/templates/en-values";
import type { CaseFile, DocKind, DocLang, FieldKey } from "@/lib/types";

const asOf = DEFAULT_AS_OF;
const fact = (value: string) => ({ value, confidence: "high" as const });

function gupta(): CaseFile {
  const c = seedCases()[0];
  return {
    ...c,
    facts: {
      ...GUPTA_IMPORTED,
      noticeServedDate: fact("2026-10-18"),
      court: fact("मुख्य न्यायिक मजिस्ट्रेट, लखनऊ"),
      courtDistrict: fact("लखनऊ"),
    },
  };
}

function rsharma(): CaseFile {
  return seedCases().find((c) => c.id === "rsharma")!;
}

function vsharma(): CaseFile {
  return seedCases().find((c) => c.id === "vsharma")!;
}

function ctxFor(c: CaseFile): TemplateCtx {
  return { c, lim: limitationFor(c, asOf), asOf: c.filedOn ?? asOf, advocate: ADVOCATE };
}

function render(c: CaseFile, kind: DocKind, lang: DocLang): RenderedDoc {
  return renderDocLang(kind, ctxFor(c), lang);
}

function allSegs(p: Para): Seg[] {
  const out: Seg[] = [];
  const walk = (s: Seg) => {
    out.push(s);
    if (typeof s !== "string" && "ai" in s) s.segs.forEach(walk);
  };
  p.segs.forEach(walk);
  p.right?.forEach((line) => line.forEach(walk));
  return out;
}

const text = (d: RenderedDoc) => d.paras.map(paraText).join("\n");
const DEVANAGARI = /[ऀ-ॿ]/;

const CASES: [string, () => CaseFile][] = [["gupta", gupta], ["rsharma", rsharma], ["vsharma", vsharma]];
const LANGS: DocLang[] = ["hi", "en"];

describe("every document renders cleanly", () => {
  for (const [name, make] of CASES) {
    for (const kind of DOC_ORDER) {
      for (const lang of LANGS) {
        it(`${name} · ${kind} · ${lang}`, () => {
          const doc = render(make(), kind, lang);
          expect(doc.kind).toBe(kind);
          expect(doc.paras.length).toBeGreaterThan(3);

          const ids = doc.paras.map((p) => p.id);
          expect(new Set(ids).size).toBe(ids.length);

          const t = text(doc);
          expect(t).not.toMatch(/undefined|null|NaN|\[object/);
          if (lang === "en") {
            expect(t).not.toMatch(DEVANAGARI);
            expect(doc.title).not.toMatch(DEVANAGARI);
          }

          for (const p of doc.paras) {
            for (const s of allSegs(p)) {
              if (typeof s !== "string" && "cite" in s) expect(sectionById(s.cite), s.cite).toBeDefined();
            }
          }

          const bad = scanCitations(t).filter((h) => !h.allowed);
          expect(bad.map((h) => h.raw)).toEqual([]);

          const numbered = doc.paras.filter((p) => p.kind === "body").map((p) => p.n);
          expect(numbered).toEqual(numbered.map((_, i) => i + 1));
        });
      }
    }
  }
});

describe("English amounts in words (Indian system)", () => {
  it.each<[number | string, string]>([
    [350000, "Rupees Three Lakh Fifty Thousand Only"],
    [375000, "Rupees Three Lakh Seventy Five Thousand Only"],
    [92500, "Rupees Ninety Two Thousand Five Hundred Only"],
    [1250000, "Rupees Twelve Lakh Fifty Thousand Only"],
    ["45,00,000", "Rupees Forty Five Lakh Only"],
    [4500000, "Rupees Forty Five Lakh Only"],
    [12500000, "Rupees One Crore Twenty Five Lakh Only"],
    [70000, "Rupees Seventy Thousand Only"],
    [101, "Rupees One Hundred One Only"],
    ["₹3,50,000/-", "Rupees Three Lakh Fifty Thousand Only"],
    ["350000.50", "Rupees Three Lakh Fifty Thousand and Fifty Paise Only"],
  ])("%s → %s", (n, w) => {
    expect(amountToEnglishWords(n)).toBe(w);
  });
  it("small numbers and unreadable input", () => {
    expect(numberToEnglishWords(4)).toBe("Four");
    expect(numberToEnglishWords(19)).toBe("Nineteen");
    expect(numberToEnglishWords(40)).toBe("Forty");
    expect(amountToEnglishWords("teen lakh")).toBe("");
  });
});

describe("case-card values in English", () => {
  it.each<[FieldKey, string, string]>([
    ["court", "मुख्य न्यायिक मजिस्ट्रेट, लखनऊ", "Chief Judicial Magistrate, Lucknow"],
    ["court", "अपर मुख्य न्यायिक मजिस्ट्रेट, कक्ष संख्या 3, लखनऊ", "Additional Chief Judicial Magistrate, Court Room No. 3, Lucknow"],
    ["draweeBank", "पंजाब नेशनल बैंक, शाखा हज़रतगंज, लखनऊ", "Punjab National Bank, Hazratganj Branch, Lucknow"],
    ["payeeBank", "भारतीय स्टेट बैंक, शाखा गोमती नगर, लखनऊ", "State Bank of India, Gomti Nagar Branch, Lucknow"],
    ["draweeBank", "बैंक ऑफ़ बड़ौदा, शाखा इंदिरा नगर, लखनऊ", "Bank of Baroda, Indira Nagar Branch, Lucknow"],
    ["draweeBank", "एचडीएफसी बैंक, शाखा नाका, लखनऊ", "HDFC Bank, Naka Branch, Lucknow"],
    ["dishonourReason", "अपर्याप्त निधि", "Funds Insufficient"],
    ["dishonourReason", "आहर्ता द्वारा भुगतान रोका गया", "Payment Stopped by Drawer"],
    ["debtNature", "अपने कपड़ा व्यवसाय की आवश्यकता", "the needs of his cloth business"],
    ["debtNature", "मकान की मरम्मत", "the repair of his house"],
    ["debtNature", "माल की आपूर्ति के बकाया भुगतान", "the outstanding payment for goods supplied"],
    ["complainantAddress", "अमीनाबाद, लखनऊ", "Aminabad, Lucknow"],
    ["accusedAddress", "नाका हिंडोला, लखनऊ", "Naka Hindola, Lucknow"],
    ["accusedName", "पूजा ट्रेडर्स, द्वारा प्रोपराइटर मनोज अग्रवाल", "Pooja Traders, through Proprietor Manoj Agarwal"],
    ["accusedFather", "राम प्रसाद वर्मा", "Ram Prasad Verma"],
  ])("%s: %s", (field, hi, en) => {
    expect(toEnglishValue(field, hi)).toBe(en);
  });

  it("values already in Latin script pass through", () => {
    expect(enText("SBI, Gomti Nagar")).toBe("SBI, Gomti Nagar");
  });

  it("unknown words are transliterated, never left in Devanagari", () => {
    const out = enText("शिवाजी नगर, ज़िला कन्नौज");
    expect(out).not.toMatch(DEVANAGARI);
    expect(out).toMatch(/Nagar, District /);
  });

  it("English values keep their field key so highlighting still works", () => {
    const doc = render(gupta(), "complaint", "en");
    const segs = doc.paras.flatMap(allSegs);
    const drawee = segs.find((s) => typeof s !== "string" && "f" in s && s.f === "draweeBank");
    expect(drawee).toEqual({ f: "draweeBank", t: "Punjab National Bank, Hazratganj Branch, Lucknow" });
    const name = segs.find((s) => typeof s !== "string" && "f" in s && s.f === "complainantName");
    expect(name).toEqual({ f: "complainantName", t: "Ramesh Gupta" });
  });
});

describe("English complaint · Gupta", () => {
  const doc = render(gupta(), "complaint", "en");
  const t = text(doc);
  it("court-format heading and title", () => {
    expect(t).toContain("IN THE COURT OF THE CHIEF JUDICIAL MAGISTRATE, LUCKNOW");
    expect(t).toContain(
      "COMPLAINT UNDER SECTION 138 READ WITH SECTION 142 OF THE NEGOTIABLE INSTRUMENTS ACT, 1881, AND SECTION 223 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA, 2023",
    );
    expect(t).toContain("MOST RESPECTFULLY SHOWETH:");
    expect(t).toContain("PRAYER");
    expect(t).toContain("VERIFICATION");
    expect(t).toContain("LIST OF DOCUMENTS");
  });
  it("carries the CrPC → BNSS chip", () => {
    const law = doc.paras.flatMap(allSegs).find((s) => typeof s !== "string" && "law" in s);
    expect(law).toMatchObject({ law: "CrPC 200 → BNSS 223" });
  });
  it("facts, dates and amount", () => {
    expect(t).toContain("₹3,50,000/- (Rupees Three Lakh Fifty Thousand Only)");
    expect(t).toContain("cheque No. 004517 dated 10.09.2026");
    expect(t).toContain("“Funds Insufficient”");
    expect(t).toContain("which period expired on 02.11.2026");
    expect(t).toContain("cause of action arose on 03.11.2026");
    expect(t).toContain("delay of 4 (four) days");
    expect(t).toContain("Section 142(2)(a)");
    expect(doc.paras.filter((p) => p.kind === "body").every((p) => paraText(p).startsWith("That "))).toBe(true);
  });
  it("signed through the advocate", () => {
    expect(t).toContain("Anjali Mishra");
    expect(t).not.toContain("Adv. Anjali Mishra\nAdvocate");
  });
});

describe("interim compensation · S.143A", () => {
  it("Hindi: 20% of the cheque amount, 60 days, plea date left blank", () => {
    const t = text(render(gupta(), "interim", "hi"));
    expect(t).toContain("धारा 143क");
    expect(t).toContain("₹70,000/- (सत्तर हज़ार रुपये मात्र)");
    expect(t).toContain("साठ दिवस");
    expect(t).toContain("दोषी न होने का अभिवचन");
    expect(t).toContain("परिवाद संख्या ________");
    expect(t).toContain("धारा 139");
  });
  it("English: same figures", () => {
    const t = text(render(gupta(), "interim", "en"));
    expect(t).toContain("₹70,000/- (Rupees Seventy Thousand Only)");
    expect(t).toContain("within sixty days from the date of the order");
    expect(t).toContain("pleaded not guilty");
    expect(t).toContain("Section 143A(1)(a)");
  });
  it("a filed case states its filing date", () => {
    expect(text(render(rsharma(), "interim", "hi"))).toContain("परिवाद दिनांक 21.09.2026");
    expect(text(render(rsharma(), "interim", "en"))).toContain("on 21.09.2026, which is pending");
    expect(text(render(rsharma(), "interim", "en"))).toContain("₹36,000/- (Rupees Thirty Six Thousand Only)");
  });
});

describe("affidavit · S.145", () => {
  it("mirrors the complaint facts, then deponent, verification and identification", () => {
    const doc = render(gupta(), "affidavit", "hi");
    const t = text(doc);
    expect(t).toContain("धारा 145");
    expect(t).toContain("शपथकर्ता");
    expect(t).toContain("चेक संख्या 004517");
    expect(t).toContain("अपर्याप्त निधि");
    expect(t).toContain("सत्यापन");
    expect(t).toContain("पहचान");
    const last = doc.paras.filter((p) => p.kind === "body").length;
    expect(t).toContain(`प्रस्तर 1 से ${last}`);
  });
  it("English", () => {
    const t = text(render(gupta(), "affidavit", "en"));
    expect(t).toContain("UNDER SECTION 145 OF THE NEGOTIABLE INSTRUMENTS ACT, 1881");
    expect(t).toContain("DEPONENT");
    expect(t).toContain("I identify the deponent");
    expect(t).toContain("Enrolment No. UP/4512/2014");
  });
});

describe("vakalatnama", () => {
  it("Hindi: appoints the advocate with the usual clauses", () => {
    const t = text(render(gupta(), "vakalatnama", "hi"));
    expect(t).toContain("वकालतनामा");
    expect(t).toContain(ADVOCATE.name);
    expect(t).toContain(ADVOCATE.enrolment);
    expect(t).toContain("लिखित सहमति");
    expect(t).toContain("अन्य अधिवक्ता");
    expect(t).toContain("अधिवक्ता कल्याण निधि");
    expect(t).toContain("स्वीकार किया");
  });
  it("English", () => {
    const t = text(render(gupta(), "vakalatnama", "en"));
    expect(t).toContain("VAKALATNAMA");
    expect(t).toContain("Anjali Mishra, Advocate (Enrolment No. UP/4512/2014), Chamber No. 42, Civil Court Compound, Lucknow");
    expect(t).toContain("only with my express written consent");
    expect(t).toContain("To engage any other advocate");
    expect(t).toContain("welfare fund stamp");
    expect(t).toContain("ACCEPTED");
  });
});

describe("delay condonation in English", () => {
  it("uses the advocate's English reason when present", () => {
    const c = { ...gupta(), delayReason: { said: "client hospital mein tha", hi: "परिवादी अस्पताल में भर्ती रहा", en: "The complainant was in hospital from 25.11.2026 to 05.12.2026" } };
    const t = text(render(c, "condonation", "en"));
    expect(t).toContain("That the complainant was in hospital from 25.11.2026 to 05.12.2026.");
    expect(t).toContain("medical records");
  });
  it("otherwise builds a neutral sentence from the Hindi reason", () => {
    const hi = "परिवादी दिनांक 25.11.2026 से 05.12.2026 तक गंभीर अस्वस्थता के कारण अस्पताल में भर्ती रहा, जिस कारण वह परिवाद हेतु आवश्यक निर्देश एवं अभिलेख समय पर उपलब्ध नहीं करा सका";
    const c = { ...gupta(), delayReason: { said: "25 November se 5 December tak hospital mein tha", hi } };
    const t = text(render(c, "condonation", "en"));
    expect(t).toContain("That the complainant was admitted to hospital from 25.11.2026 to 05.12.2026 on account of serious illness");
    expect(t).not.toMatch(DEVANAGARI);
  });
  it.each<[string, RegExp]>([
    ["client 25 November se 5 December tak hospital mein admit tha", /^That the complainant was admitted to hospital from 25\.11\.2026 to 05\.12\.2026 on account of serious illness, as a result of which he could not furnish/],
    ["main khud bimar thi 28 November se", /^That the counsel for the complainant was seriously unwell from 28\.11\.2026 onwards, as a result of which the complaint could not be filed in time\.$/],
    ["client gaon gaya tha shaadi mein", /^That the complainant was out of station for unavoidable family reasons/],
    ["client ke pitaji ka dehant ho gaya", /^That the complainant was in mourning following the death of a close relative/],
    ["kuch personal problem tha", /^That the complaint could not be filed in time owing to circumstances beyond the control of the complainant, as set out in the accompanying affidavit\.$/],
  ])("dictated %s → neutral English", (said, expected) => {
    const hi = formalDelayReason(said, asOf);
    const out = delayParaFromHi(hi);
    expect(out).toMatch(expected);
    expect(out).not.toMatch(DEVANAGARI);
  });

  it("leaves a marked blank when no reason is known", () => {
    const doc = render(gupta(), "condonation", "en");
    const blank = doc.paras.flatMap(allSegs).find((s) => typeof s !== "string" && "blank" in s && s.t.includes("reason"));
    expect(blank).toBeDefined();
  });
});

/** Reads one entry out of a .docx (zip) without extra dependencies. */
function zipEntry(buf: Buffer, name: string): string | null {
  let i = 0;
  while (i < buf.length - 30) {
    if (buf.readUInt32LE(i) !== 0x04034b50) {
      i++;
      continue;
    }
    const method = buf.readUInt16LE(i + 8);
    const size = buf.readUInt32LE(i + 18);
    const nameLen = buf.readUInt16LE(i + 26);
    const extraLen = buf.readUInt16LE(i + 28);
    const entry = buf.toString("utf8", i + 30, i + 30 + nameLen);
    const start = i + 30 + nameLen + extraLen;
    if (entry === name) {
      const data = buf.subarray(start, start + size);
      return (method === 8 ? inflateRawSync(data) : data).toString("utf8");
    }
    i = start + size;
  }
  return null;
}

describe("Word export", () => {
  it.each<[DocLang, string, string]>([
    ["hi", "Mangal", "शपथकर्ता"],
    ["en", "Times New Roman", "DEPONENT"],
  ])("%s: A4, %s, justified, numbered", async (lang, font, word) => {
    const blob = await buildDocx(gupta(), "affidavit", asOf, lang);
    const xml = zipEntry(Buffer.from(await blob.arrayBuffer()), "word/document.xml") ?? "";
    expect(xml).toContain(`w:ascii="${font}"`);
    expect(xml).toContain(word);
    expect(xml).toContain('w:w="11906"');
    expect(xml).toContain('w:h="16838"');
    expect(xml).toMatch(/w:jc w:val="(both|right)"/);
    expect(xml).toContain('w:hanging="567"');
    if (lang === "en") expect(xml).not.toMatch(DEVANAGARI);
  });
  it("keeps the old three-argument call shape (Hindi by default)", async () => {
    const blob = await buildDocx(gupta(), "complaint", asOf);
    const xml = zipEntry(Buffer.from(await blob.arrayBuffer()), "word/document.xml") ?? "";
    expect(xml).toContain('w:ascii="Mangal"');
    expect(xml).toContain("परिवाद पत्र");
  });
});

describe("index", () => {
  it("labels and meta for all six kinds", () => {
    expect(new Set(DOC_ORDER).size).toBe(6);
    for (const k of DOC_ORDER) {
      expect(DOC_LABEL[k].hi).toMatch(DEVANAGARI);
      expect(DOC_LABEL[k].en).not.toMatch(DEVANAGARI);
      expect(DOC_META[k].when.length).toBeGreaterThan(10);
    }
  });
  it("renderDoc dispatches on ctx.lang, then the case's docLang, else Hindi", () => {
    const c = gupta();
    expect(renderDoc("complaint", ctxFor(c)).title).toBe("परिवाद पत्र");
    expect(renderDoc("complaint", { ...ctxFor(c), lang: "en" }).title).toBe("Complaint");
    expect(renderDoc("complaint", ctxFor({ ...c, docLang: "en" })).title).toBe("Complaint");
    expect(renderDoc("complaint", { ...ctxFor({ ...c, docLang: "en" }), lang: "hi" }).title).toBe("परिवाद पत्र");
  });
});
