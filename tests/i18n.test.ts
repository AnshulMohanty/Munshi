import { describe, expect, it } from "vitest";
import { isInScript, LANG, LANGUAGES } from "@/lib/i18n/languages";
import {
  clientMustAttend, clientUpdate, formatHearingDate, needsTranslation, PURPOSE_HI, PURPOSES,
} from "@/lib/commands/client-update";
import { ADVOCATE, seedCases } from "@/lib/seed";
import { LANG_LABEL, type CaseFile, type Hearing, type LangCode } from "@/lib/types";

const ALL = Object.keys(LANG_LABEL) as LangCode[];

/** 14 January 2027 is a Thursday, 18 January 2027 a Monday. */
const OFFLINE: Record<string, { jan: string; thu: string; mon: string; name: string; memo: string; ten: string }> = {
  "hi-IN": { jan: "जनवरी", thu: "गुरुवार", mon: "सोमवार", name: "रमेश गुप्ता जी", memo: "मेमो", ten: "10" },
  "bn-IN": { jan: "জানুয়ারি", thu: "বৃহস্পতিবার", mon: "সোমবার", name: "Ramesh Gupta", memo: "মেমো", ten: "১০" },
  "mr-IN": { jan: "जानेवारी", thu: "गुरुवार", mon: "सोमवार", name: "रमेश गुप्ता जी", memo: "मेमो", ten: "10" },
  "gu-IN": { jan: "જાન્યુઆરી", thu: "ગુરુવાર", mon: "સોમવાર", name: "Ramesh Gupta", memo: "મેમો", ten: "10" },
  "pa-IN": { jan: "ਜਨਵਰੀ", thu: "ਵੀਰਵਾਰ", mon: "ਸੋਮਵਾਰ", name: "Ramesh Gupta", memo: "ਮੈਮੋ", ten: "10" },
  "ta-IN": { jan: "ஜனவரி", thu: "வியாழன்", mon: "திங்கள்", name: "Ramesh Gupta", memo: "மெமோ", ten: "10" },
  "te-IN": { jan: "జనవరి", thu: "గురువారం", mon: "సోమవారం", name: "Ramesh Gupta", memo: "మెమో", ten: "10" },
  "kn-IN": { jan: "ಜನವರಿ", thu: "ಗುರುವಾರ", mon: "ಸೋಮವಾರ", name: "Ramesh Gupta", memo: "ಮೆಮೋ", ten: "10" },
  "ml-IN": { jan: "ജനുവരി", thu: "വ്യാഴാഴ്ച", mon: "തിങ്കളാഴ്ച", name: "Ramesh Gupta", memo: "മെമ്മോ", ten: "10" },
  "od-IN": { jan: "ଜାନୁଆରୀ", thu: "ଗୁରୁବାର", mon: "ସୋମବାର", name: "Ramesh Gupta", memo: "ମେମୋ", ten: "10" },
  "ur-IN": { jan: "جنوری", thu: "جمعرات", mon: "پیر", name: "Ramesh Gupta", memo: "میمو", ten: "10" },
  "as-IN": { jan: "জানুৱাৰী", thu: "বৃহস্পতিবাৰ", mon: "সোমবাৰ", name: "Ramesh Gupta", memo: "মেমো", ten: "১০" },
  "en-IN": { jan: "January", thu: "Thursday", mon: "Monday", name: "Ramesh Gupta", memo: "memo", ten: "10" },
};
const OFFLINE_LANGS = Object.keys(OFFLINE) as LangCode[];
const ONLINE_LANGS = ALL.filter((l) => !(l in OFFLINE));

const ATTEND = ["Evidence", "Statement of accused", "Appearance", "Cross-examination", "Compromise"];
const STAY_AWAY = ["Arguments", "Judgment", "Cognizance hearing", "Summons", "Hearing"];

const gupta = (lang: LangCode): CaseFile => ({ ...seedCases().find((c) => c.id === "gupta")!, clientLang: lang });
const hearing = (purpose: string, date = "2027-01-14"): Hearing => ({
  id: "t", date, purpose, purposeHi: PURPOSE_HI[purpose] ?? "सुनवाई", createdAt: 0,
});

describe("language table", () => {
  it("has an entry for every LangCode", () => {
    expect(LANGUAGES).toHaveLength(ALL.length);
    for (const code of ALL) {
      expect(LANG[code], code).toBeDefined();
      expect(LANG[code].code).toBe(code);
      expect(LANG[code].name).toBe(LANG_LABEL[code]);
    }
  });

  it("fills every field", () => {
    for (const l of LANGUAGES) {
      for (const k of ["native", "script", "glyph", "speakers", "intl", "fontVar", "sample"] as const) {
        expect(l[k], `${l.code}.${k}`).toBeTruthy();
      }
      expect(l.regions.length, l.code).toBeGreaterThan(0);
      expect(l.stt, l.code).toBe(true);
      expect(isInScript(l.native, l.code), `${l.code} native`).toBe(true);
      expect(isInScript(l.glyph, l.code), `${l.code} glyph`).toBe(true);
    }
  });

  it("marks Urdu and Kashmiri right-to-left, and nothing else", () => {
    expect(LANGUAGES.filter((l) => l.dir === "rtl").map((l) => l.code).sort()).toEqual(["ks-IN", "ur-IN"]);
  });

  it("lists exactly the Bulbul voices", () => {
    const tts = LANGUAGES.filter((l) => l.tts).map((l) => l.code).sort();
    expect(tts).toEqual(["bn-IN", "en-IN", "gu-IN", "hi-IN", "kn-IN", "ml-IN", "mr-IN", "od-IN", "pa-IN", "ta-IN", "te-IN"]);
    for (const l of LANGUAGES) if (l.tts) expect(l.tts).toBe(l.code);
  });

  it("keeps Odia as od-IN for Sarvam and or-IN for Intl", () => {
    expect(LANG["od-IN"].tts).toBe("od-IN");
    expect(LANG["od-IN"].intl).toBe("or-IN");
  });

  it("agrees with the templates on which languages work offline", () => {
    expect(LANGUAGES.filter((l) => l.offline).map((l) => l.code).sort()).toEqual([...OFFLINE_LANGS].sort());
    for (const code of ALL) expect(needsTranslation(code), code).toBe(!LANG[code].offline);
  });
});

describe("formatHearingDate", () => {
  it("formats the demo languages", () => {
    expect(formatHearingDate("2027-01-14", "en-IN")).toBe("Thursday, 14 January 2027");
    expect(formatHearingDate("2027-01-14", "hi-IN")).toBe("14 जनवरी 2027, गुरुवार");
    expect(formatHearingDate("2027-01-14", "bn-IN")).toBe("বৃহস্পতিবার, ১৪ জানুয়ারি ২০২৭");
    expect(formatHearingDate("2027-01-14", "ur-IN")).toBe("جمعرات، 14 جنوری 2027");
    expect(formatHearingDate("2027-01-14", "mr-IN")).toBe("गुरुवार, 14 जानेवारी 2027");
  });

  it("writes every language in its own script", () => {
    for (const code of ALL) {
      const s = formatHearingDate("2027-01-14", code);
      expect(s, code).not.toMatch(/undefined|null|NaN/);
      expect(isInScript(s, code), `${code}: ${s}`).toBe(true);
    }
  });

  it("uses Meetei Mayek for Manipuri even though ICU only has Bengali script", () => {
    expect(formatHearingDate("2027-01-14", "mni-IN")).toBe("ꯁꯒꯣꯜꯁꯦꯟ, 14 ꯖꯥꯅꯨꯋꯥꯔꯤ 2027");
  });

  it("gives the same text from the fallback tables when Intl is missing or lacks the locale", () => {
    const Real = Intl.DateTimeFormat;
    const dates = ["2027-01-14", "2026-12-07", "2027-05-02", "2027-10-31"];
    const expected = ALL.flatMap((l) => dates.map((d) => formatHearingDate(d, l)));
    const swap = (impl: unknown) => {
      (Intl as unknown as { DateTimeFormat: unknown }).DateTimeFormat = impl;
    };
    try {
      swap(function () {
        throw new RangeError("no ICU");
      });
      expect(ALL.flatMap((l) => dates.map((d) => formatHearingDate(d, l)))).toEqual(expected);
      swap(function (_l: string, o: Intl.DateTimeFormatOptions) {
        return new Real("en-US", o);
      });
      expect(ALL.flatMap((l) => dates.map((d) => formatHearingDate(d, l)))).toEqual(expected);
    } finally {
      swap(Real);
    }
  });
});

describe("client update, offline languages", () => {
  for (const lang of OFFLINE_LANGS) {
    const x = OFFLINE[lang];

    it(`${lang}: names the client, the month and the right weekday`, () => {
      const u = clientUpdate(gupta(lang), hearing("Evidence"), ADVOCATE);
      expect(u.lang).toBe(lang);
      expect(u.offline).toBe(true);
      expect(u.text).toContain(x.name);
      expect(u.text).toContain(x.jan);
      expect(u.text).toContain(x.thu);
      expect(u.text).not.toContain(x.mon);
      expect(u.text).not.toMatch(/undefined|null|NaN|\[object/);
      expect(u.text).toContain(lang === "hi-IN" || lang === "mr-IN" ? ADVOCATE.name : ADVOCATE.nameEn);

      const monday = clientUpdate(gupta(lang), hearing("Evidence", "2027-01-18"), ADVOCATE);
      expect(monday.text).toContain(x.mon);
      expect(monday.text).not.toContain(x.thu);
    });

    it(`${lang}: asks the client to come only when they must`, () => {
      for (const p of ATTEND) {
        const t = clientUpdate(gupta(lang), hearing(p), ADVOCATE).text;
        expect(t, `${lang} ${p}`).toContain(x.ten);
        expect(t.includes(x.memo), `${lang} ${p} memo`).toBe(p === "Evidence");
      }
      for (const p of STAY_AWAY) {
        const t = clientUpdate(gupta(lang), hearing(p), ADVOCATE).text;
        expect(t, `${lang} ${p}`).not.toContain(x.ten);
        expect(t, `${lang} ${p}`).not.toContain(x.memo);
      }
    });

    it(`${lang}: says something different for each purpose`, () => {
      const texts = PURPOSES.map((p) => clientUpdate(gupta(lang), hearing(p.en), ADVOCATE).text);
      expect(new Set(texts).size).toBe(PURPOSES.length);
    });
  }
});

describe("client update, details", () => {
  it("keeps the Hindi demo message word for word", () => {
    expect(clientUpdate(gupta("hi-IN"), hearing("Evidence"), ADVOCATE).text).toBe(
      "नमस्ते रमेश गुप्ता जी। आज आपके चेक बाउंस मामले की सुनवाई हुई। अगली तारीख 14 जनवरी 2027, गुरुवार है, उस दिन गवाही होगी। " +
        "कृपया सुबह 10 बजे तक कचहरी पहुँच जाएँ। आपको गवाही देनी है, इसलिए मूल चेक और बैंक मेमो साथ लाएँ। — अंजलि मिश्रा, अधिवक्ता",
    );
  });

  it("tells a Hindi client they need not come for arguments", () => {
    const t = clientUpdate(gupta("hi-IN"), hearing("Arguments"), ADVOCATE).text;
    expect(t).toContain("उस दिन बहस होगी");
    expect(t).toContain("आपका आना ज़रूरी नहीं है");
    expect(t).not.toContain("10 बजे");
  });

  it("greets the Bengali client by the local name", () => {
    const c = seedCases().find((x) => x.id === "rsharma")!;
    const u = clientUpdate(c, c.hearings[0], ADVOCATE);
    expect(u.lang).toBe("bn-IN");
    expect(u.text).toContain(c.clientNameLocal!);
    expect(u.text).not.toContain(c.clientName);
    expect(u.text).toContain("সোমবার, ৭ ডিসেম্বর ২০২৬");
    expect(u.text).toContain("দরকার নেই");
  });

  it("treats unknown purposes as a plain hearing", () => {
    expect(clientMustAttend("Something else")).toBe(false);
    expect(clientMustAttend("evidence")).toBe(true);
    expect(clientMustAttend("गवाही")).toBe(true);
    const t = clientUpdate(gupta("en-IN"), hearing("Framing of notice"), ADVOCATE).text;
    expect(t).toContain("the case will be heard again");
  });

  it("covers every purpose in PURPOSE_HI", () => {
    expect(PURPOSES.map((p) => p.en).sort()).toEqual([...ATTEND, ...STAY_AWAY].sort());
    for (const p of PURPOSES) expect(PURPOSE_HI[p.en]).toBe(p.hi);
    expect(PURPOSE_HI["Cross-examination"]).toBe("जिरह");
  });

  it("falls back to Hindi for the languages without a template", () => {
    const hindi = clientUpdate(gupta("hi-IN"), hearing("Judgment"), ADVOCATE).text;
    for (const lang of ONLINE_LANGS) {
      const u = clientUpdate(gupta(lang), hearing("Judgment"), ADVOCATE);
      expect(u, lang).toEqual({ lang: "hi-IN", text: hindi, offline: false });
      expect(needsTranslation(lang)).toBe(true);
    }
    expect(ONLINE_LANGS).toHaveLength(10);
  });
});
