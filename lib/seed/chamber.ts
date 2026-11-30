/**
 * The rest of Adv. Anjali Mishra's Lucknow chamber: thirty-six Section 138
 * matters at every stage, so the dashboard, the diary and search have a real
 * case load around the three scripted demo cases in lib/seed.ts.
 *
 * Everything is fixed data. Dates are chosen so that, as of 7 December 2026,
 * the limitation engine gives a believable mix: two notices about to run out,
 * one complaint due this week, one complaint that is still premature, and
 * twenty-two filed cases with dates in the diary.
 */
import { PURPOSE_HI } from "../commands/client-update";
import { EN_MONTHS, EN_WEEKDAYS, HI_MONTHS, HI_WEEKDAYS, toUTC, weekday, type ISODate } from "../law/dates";
import {
  FIELDS,
  type CaseFile, type ClientNote, type DocKind, type Fact, type Facts,
  type FieldKey, type Hearing, type LangCode, type TranscriptLine,
} from "../types";

export type HearingPurpose =
  | "Evidence" | "Arguments" | "Statement of accused" | "Judgment" | "Summons"
  | "Appearance" | "Cognizance hearing" | "Hearing" | "Cross-examination" | "Compromise";

const EXTRA_PURPOSE_HI: Record<string, string> = {
  "Cross-examination": "जिरह",
  Compromise: "सुलह वार्ता",
};

const purposeHi = (p: HearingPurpose) => PURPOSE_HI[p] ?? EXTRA_PURPOSE_HI[p] ?? "सुनवाई";

/* ---------------------------------------------------------------- courts */

const CJM = "मुख्य न्यायिक मजिस्ट्रेट, लखनऊ";
const NI1 = "अपर मुख्य न्यायिक मजिस्ट्रेट (एन.आई. एक्ट) प्रथम, लखनऊ";
const NI2 = "अपर मुख्य न्यायिक मजिस्ट्रेट (एन.आई. एक्ट) द्वितीय, लखनऊ";
const NI3 = "अपर मुख्य न्यायिक मजिस्ट्रेट (एन.आई. एक्ट) तृतीय, लखनऊ";
const JM = "न्यायिक मजिस्ट्रेट (एन.आई. एक्ट), लखनऊ";

/* --------------------------------------------------------------- helpers */

type FactValues = Partial<Record<FieldKey, string>>;

/** [name, father, address] for each side, plus the nature of the debt */
function parties(complainant: [string, string, string], accused: [string, string, string], debt: string): FactValues {
  return {
    complainantName: complainant[0], complainantFather: complainant[1], complainantAddress: complainant[2],
    accusedName: accused[0], accusedFather: accused[1], accusedAddress: accused[2],
    debtNature: debt,
  };
}

function cheque(no: string, amount: number, date: ISODate, drawee: string, payee: string, reason: string): FactValues {
  return { chequeNo: no, amount: String(amount), chequeDate: date, draweeBank: drawee, payeeBank: payee, dishonourReason: reason };
}

function trail(presented: ISODate, memo: ISODate, memoReceived: ISODate, sent?: ISODate, served?: ISODate): FactValues {
  return {
    presentedDate: presented, memoDate: memo, memoReceivedDate: memoReceived,
    noticeSentDate: sent, noticeServedDate: served,
  };
}

/** Line helper: Advocate / Client, "mm:ss" */
const A = (at: string, text: string): TranscriptLine => ({ at, speaker: "Advocate", text });
const C = (at: string, text: string): TranscriptLine => ({ at, speaker: "Client", text });

/** A fixed timestamp on a given day (06:00 UTC, mid-morning in Lucknow). */
const stamp = (iso: ISODate, hourUTC = 6) => toUTC(iso) + hourUTC * 3_600_000;

interface Spec {
  id: string;
  title: string;
  client: string;
  clientHi: string;
  local?: string;
  phone: string;
  lang: LangCode;
  aliases: string[];
  stage: CaseFile["stage"];
  filedOn?: ISODate;
  facts: FactValues;
  /** facts that were unclear in the meeting */
  low?: FieldKey[];
  /** transcript timestamp → the facts that line supports */
  ev?: Record<string, FieldKey[]>;
  transcript?: TranscriptLine[];
  meetingTitle: string;
  meetingWhen: string;
  docs?: DocKind[];
  hearings?: [ISODate, HearingPurpose][];
  /** client updates sent after a hearing: [hearing date, status] */
  updates?: [ISODate, ClientNote["status"]][];
}

/* ---------------------------------------------------- client update text */

const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const BN_WEEKDAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
const bnNum = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
const UR_MONTHS = ["جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون", "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر"];
const UR_WEEKDAYS = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];

function updateText(s: Spec, h: Hearing): [LangCode, string] {
  const [y, m, d] = h.date.split("-").map(Number);
  const wd = weekday(h.date);
  switch (s.lang) {
    case "hi-IN":
      return ["hi-IN", `नमस्ते ${s.clientHi} जी। आज आपके चेक बाउंस मामले की सुनवाई हुई। अगली तारीख ${d} ${HI_MONTHS[m - 1]} ${y}, ${HI_WEEKDAYS[wd]} है (${h.purposeHi})। कृपया सुबह 10 बजे कचहरी पहुँचें। — अंजलि मिश्रा, अधिवक्ता`];
    case "bn-IN":
      return ["bn-IN", `নমস্কার ${s.local ?? s.client}। আজ আপনার চেক বাউন্স মামলার শুনানি হয়েছে। পরের তারিখ ${bnNum(d)} ${BN_MONTHS[m - 1]} ${bnNum(y)}, ${BN_WEEKDAYS[wd]}। অনুগ্রহ করে সকাল ১০টায় আদালতে পৌঁছাবেন। — অ্যাডভোকেট অঞ্জলি মিশ্র`];
    case "ur-IN":
      return ["ur-IN", `آداب ${s.local ?? s.client}۔ آج آپ کے چیک باؤنس مقدمے کی سماعت ہوئی۔ اگلی تاریخ ${d} ${UR_MONTHS[m - 1]} ${y}، ${UR_WEEKDAYS[wd]} ہے۔ براہ کرم صبح 10 بجے کچہری پہنچیں۔ — ایڈووکیٹ انجلی مشرا`];
    default:
      return ["en-IN", `Namaste ${s.client}. Your cheque bounce case was heard today. The next date is ${EN_WEEKDAYS[wd]}, ${d} ${EN_MONTHS[m - 1]} ${y}, for ${h.purpose.toLowerCase()}. Please reach the court by 10 am. — Adv. Anjali Mishra`];
  }
}

/* ----------------------------------------------------------------- build */

function build(s: Spec): CaseFile {
  const lines = s.transcript ?? [];
  const support = new Map<FieldKey, TranscriptLine>();
  for (const [at, keys] of Object.entries(s.ev ?? {})) {
    const line = lines.find((l) => l.at === at);
    if (line) for (const k of keys) support.set(k, line);
  }

  const values: FactValues = {
    payeeDistrict: "लखनऊ",
    ...(s.stage === "notice" ? {} : { court: CJM, courtDistrict: "लखनऊ" }),
    ...s.facts,
  };

  const facts = Object.fromEntries(
    FIELDS.map(({ key }): [FieldKey, Fact] => {
      const value = values[key];
      if (value == null) return [key, { value: null }];
      const line = support.get(key);
      return [key, {
        value,
        confidence: s.low?.includes(key) ? "low" : "high",
        evidence: line ? { quote: line.text, at: line.at } : undefined,
      }];
    }),
  ) as Facts;

  const hearings: Hearing[] = (s.hearings ?? []).map(([date, purpose], i, all) => ({
    id: `${s.id}-h${i + 1}`,
    date,
    purpose,
    purposeHi: purposeHi(purpose),
    createdAt: stamp(i === 0 ? (s.filedOn ?? date) : all[i - 1][0], 9),
  }));

  const notes: ClientNote[] = (s.updates ?? []).flatMap(([after, status], i) => {
    const next = hearings.find((h) => h.date > after);
    if (!next) return [];
    const [lang, text] = updateText(s, next);
    return [{ id: `${s.id}-n${i + 1}`, lang, text, createdAt: stamp(after, 11), status, channel: "whatsapp" as const }];
  });

  const docDay = (kind: DocKind): ISODate =>
    kind === "notice"
      ? (values.noticeSentDate ?? values.memoReceivedDate ?? "2026-12-01")
      : (s.filedOn ?? values.noticeServedDate ?? "2026-12-01");

  return {
    id: s.id,
    title: s.title,
    clientName: s.client,
    clientNameHi: s.clientHi,
    ...(s.local ? { clientNameLocal: s.local } : {}),
    clientPhone: s.phone,
    clientLang: s.lang,
    aliases: s.aliases,
    stage: s.stage,
    ...(s.filedOn ? { filedOn: s.filedOn } : {}),
    imported: true,
    facts,
    transcript: lines,
    meetingTitle: s.meetingTitle,
    meetingWhen: s.meetingWhen,
    docs: (s.docs ?? []).map((kind, i) => ({ kind, createdAt: stamp(docDay(kind), 5 + i) })),
    hearings,
    notes,
    source: "demo",
  };
}

/* ================================================================ NOTICE */
/* Bank memo received, demand notice still to go out (or awaiting service). */

const NOTICE: Spec[] = [
  {
    // Notice deadline 9 Dec 2026: two days from today.
    id: "tiwari",
    title: "Tiwari vs Chaurasia",
    client: "Pankaj Tiwari",
    clientHi: "पंकज तिवारी",
    phone: "+91 94153 62871",
    lang: "hi-IN",
    aliases: ["pankaj", "tiwari", "पंकज", "तिवारी", "deepak", "chaurasia", "दीपक", "चौरसिया"],
    stage: "notice",
    facts: {
      ...parties(
        ["पंकज तिवारी", "शिव नारायण तिवारी", "अलीगंज, लखनऊ"],
        ["दीपक चौरसिया", "लालता प्रसाद चौरसिया", "निशातगंज, लखनऊ"],
        "अभियुक्त की बहन के विवाह हेतु दिया गया मित्रतापूर्ण ऋण",
      ),
      ...cheque("318462", 240000, "2026-10-20", "बैंक ऑफ़ बड़ौदा, शाखा निशातगंज, लखनऊ", "भारतीय स्टेट बैंक, शाखा अलीगंज, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-11-04", "2026-11-07", "2026-11-09"),
    },
    transcript: [
      A("00:03", "Aaiye Tiwari ji, baithiye. Haan, bataiye."),
      C("00:08", "Madam, mera dost hai Deepak Chaurasia, Nishatganj wala. Uski behen ki shaadi thi March mein, toh maine do lakh chaalis hazaar diye the."),
      C("00:22", "Usne cheque diya, number 318462, Bank of Baroda Nishatganj ka. Date 20 October daali thi."),
      A("00:33", "Aapne kab lagaya, aur kahan?"),
      C("00:36", "SBI Aliganj mein, chaar November ko. Saat November ko return aa gaya, insufficient funds."),
      A("00:49", "Memo aapko kab mila? Yeh important hai."),
      C("00:53", "Memo... aath ko? Nahi, nau November ko mila tha. Somvaar tha, branch gaya tha tab diya."),
      A("01:06", "Toh notice 9 December tak har haal mein jaana chahiye. Unke pitaji ka naam?"),
      C("01:12", "Lalta Prasad Chaurasia. Mere pitaji Shiv Narayan Tiwari, hum Aliganj mein rehte hain."),
      C("01:24", "Madam, shaadi ke baad se phone uthana band kar diya hai usne."),
    ],
    ev: {
      "00:03": ["complainantName"],
      "00:08": ["accusedName", "accusedAddress", "debtNature", "amount"],
      "00:22": ["chequeNo", "draweeBank", "chequeDate"],
      "00:36": ["payeeBank", "presentedDate", "memoDate", "dishonourReason"],
      "00:53": ["memoReceivedDate"],
      "01:12": ["accusedFather", "complainantFather", "complainantAddress"],
    },
    meetingTitle: "Pankaj Tiwari · loan to a friend",
    meetingWhen: "Recorded on Wispr Notetaker · 4 Dec, 17:40",
  },
  {
    // Notice deadline 12 Dec 2026: five days from today.
    id: "mondal",
    title: "Mondal vs Balaji Jewellers",
    client: "Subrata Mondal",
    clientHi: "सुब्रत मंडल",
    local: "সুব্রতবাবু",
    phone: "+91 93362 18450",
    lang: "bn-IN",
    aliases: ["subrata", "mondal", "सुब्रत", "मंडल", "naveen", "rastogi", "नवीन", "रस्तोगी", "balaji", "बालाजी"],
    stage: "notice",
    facts: {
      ...parties(
        ["सुब्रत मंडल", "निताई मंडल", "सर्राफ़ा बाज़ार के पीछे, चौक, लखनऊ"],
        ["मैसर्स श्री बालाजी ज्वेलर्स, द्वारा प्रोपराइटर नवीन रस्तोगी", "कैलाश नाथ रस्तोगी", "सर्राफ़ा बाज़ार, चौक, लखनऊ"],
        "सोने के आभूषण बनाने की कारीगरी (मज़दूरी) का बकाया",
      ),
      ...cheque("604215", 185000, "2026-09-05", "बंधन बैंक, शाखा चौक, लखनऊ", "यूको बैंक, शाखा अमीनाबाद, लखनऊ", "आहर्ता द्वारा भुगतान रोका गया"),
      ...trail("2026-11-09", "2026-11-11", "2026-11-12"),
    },
    transcript: [
      A("00:02", "Namaste Mondal ji. Aaiye, baithiye."),
      C("00:06", "Nomoshkar madam. Ami... main Chowk mein sone ka karigar hoon, Sarrafa mein. Balaji Jewellers ka kaam karta tha."),
      C("00:17", "Naveen Rastogi, wahi maalik hai. Uska kaam ka majoori baaki tha, ek lakh pachaasi hazaar."),
      A("00:28", "Cheque kab ka hai, kaunsa bank?"),
      C("00:31", "Paanch September ka. Number 604215. Bandhan Bank, Chowk branch. Bola tha abhi mat lagao, Diwali ke baad lagao."),
      C("00:45", "Toh nau November ko UCO Bank Aminabad mein jama kiya. Gyarah ko wapas aaya, likha tha payment stopped by drawer."),
      A("00:58", "Memo haath mein kab aaya?"),
      C("01:01", "Barah November. Haan, barah ko hi."),
      A("01:07", "Rastogi ji ke pitaji ka naam pata hai?"),
      C("01:10", "Kailash Nath Rastogi. Mere baba ka naam Nitai Mondal. Hum Chowk mein hi rehte, Sarrafa ke peeche."),
    ],
    ev: {
      "00:02": ["complainantName"],
      "00:06": ["accusedName"],
      "00:17": ["debtNature", "amount"],
      "00:31": ["chequeDate", "chequeNo", "draweeBank"],
      "00:45": ["presentedDate", "payeeBank", "memoDate", "dishonourReason"],
      "01:01": ["memoReceivedDate"],
      "01:10": ["accusedFather", "complainantFather", "complainantAddress", "accusedAddress"],
    },
    meetingTitle: "Subrata Mondal · karigar dues",
    meetingWhen: "Recorded on Wispr Notetaker · 27 Nov, 12:15",
  },
  {
    id: "srivastava",
    title: "Srivastava vs Saxena",
    client: "Kavita Srivastava",
    clientHi: "कविता श्रीवास्तव",
    phone: "+91 98391 70326",
    lang: "hi-IN",
    aliases: ["kavita", "srivastava", "कविता", "श्रीवास्तव", "anurag", "saxena", "अनुराग", "सक्सेना"],
    stage: "notice",
    facts: {
      ...parties(
        ["कविता श्रीवास्तव", "रमाकांत श्रीवास्तव", "सेक्टर-4, विकास नगर, लखनऊ"],
        ["अनुराग सक्सेना", "विजय शंकर सक्सेना", "कपूरथला, अलीगंज, लखनऊ"],
        "दुकान के किराए का बकाया (अप्रैल से सितंबर 2026)",
      ),
      ...cheque("771093", 108000, "2026-11-10", "आईसीआईसीआई बैंक, शाखा कपूरथला, लखनऊ", "इंडियन बैंक, शाखा विकास नगर, लखनऊ", "व्यवस्था से अधिक"),
      ...trail("2026-11-17", "2026-11-19", "2026-11-20"),
    },
    low: ["accusedFather"],
    meetingTitle: "Kavita Srivastava · shop rent",
    meetingWhen: "Imported from WhatsApp voice notes · 23 Nov",
  },
  {
    id: "jha",
    title: "Jha vs Nandini Dry Fruits",
    client: "Sanjeev Kumar Jha",
    clientHi: "संजीव कुमार झा",
    local: "संजीव बाबू",
    phone: "+91 97922 41583",
    lang: "mai-IN",
    aliases: ["sanjeev", "jha", "संजीव", "झा", "harsh", "khanna", "हर्ष", "खन्ना", "nandini", "नंदिनी"],
    stage: "notice",
    facts: {
      ...parties(
        ["संजीव कुमार झा", "भोगेंद्र झा", "याहियागंज, लखनऊ"],
        ["मैसर्स नंदिनी ड्राई फ़्रूट्स एंड किराना, द्वारा प्रोपराइटर हर्ष खन्ना", "सतीश खन्ना", "गणेशगंज, अमीनाबाद, लखनऊ"],
        "मखाना की थोक आपूर्ति का बकाया",
      ),
      ...cheque("129874", 365000, "2026-10-01", "ऐक्सिस बैंक, शाखा अमीनाबाद, लखनऊ", "सेंट्रल बैंक ऑफ़ इंडिया, शाखा याहियागंज, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-11-20", "2026-11-23", "2026-11-24"),
    },
    low: ["memoReceivedDate"],
    meetingTitle: "Sanjeev Jha · makhana supply",
    meetingWhen: "Imported · 26 Nov",
  },
  {
    id: "brightpath",
    title: "Brightpath vs CityCare Diagnostics",
    client: "Arjun Mehra",
    clientHi: "अर्जुन मेहरा",
    local: "Mr. Mehra",
    phone: "+91 99184 06235",
    lang: "en-IN",
    aliases: ["arjun", "mehra", "अर्जुन", "मेहरा", "brightpath", "ब्राइटपाथ", "neeraj", "katiyar", "नीरज", "कटियार", "citycare", "सिटीकेयर"],
    stage: "notice",
    facts: {
      ...parties(
        ["ब्राइटपाथ सॉफ़्टवेयर सॉल्यूशंस प्रा. लि., द्वारा निदेशक अर्जुन मेहरा", "राजीव मेहरा", "विभूति खंड, गोमती नगर, लखनऊ"],
        ["मैसर्स सिटीकेयर डायग्नोस्टिक्स, द्वारा प्रोपराइटर डॉ. नीरज कटियार", "प्रेम शंकर कटियार", "मुख्य मार्ग, कपूरथला, लखनऊ"],
        "लैब प्रबंधन सॉफ़्टवेयर के विकास एवं वार्षिक रखरखाव के बिलों का भुगतान",
      ),
      ...cheque("045531", 685000, "2026-11-14", "कोटक महिंद्रा बैंक, शाखा कपूरथला, लखनऊ", "एचडीएफ़सी बैंक, शाखा विभूति खंड, लखनऊ", "हस्ताक्षर भिन्न"),
      ...trail("2026-11-25", "2026-11-27", "2026-11-28"),
    },
    low: ["accusedFather"],
    transcript: [
      A("00:03", "Good afternoon, Mr. Mehra. Please sit. Tell me what happened."),
      C("00:08", "Thanks. So we built a lab management system for CityCare Diagnostics in Kapoorthala, plus a year of maintenance. The invoices came to six lakh eighty-five thousand."),
      C("00:22", "Dr. Neeraj Katiyar, the proprietor, gave us a cheque, number 045531, Kotak Mahindra Bank, Kapoorthala branch, dated 14th November."),
      A("00:35", "When did you deposit it?"),
      C("00:37", "On the 25th, at our HDFC branch in Vibhuti Khand. It came back on the 27th. The memo says signature differs."),
      A("00:50", "Signature differs. That still counts as dishonour under Section 138. Did you get the memo the same day?"),
      C("00:57", "No, the bank handed it over on the 28th, Saturday. I think. Let me check... yes, 28th November."),
      A("01:09", "And his father's name? Address?"),
      C("01:12", "Prem Shankar Katiyar, I believe. The lab is on the main road in Kapoorthala. I am signing as director; my father is Rajeev Mehra."),
      C("01:26", "Honestly, I think he signed it differently on purpose."),
    ],
    ev: {
      "00:03": ["complainantName"],
      "00:08": ["debtNature", "amount"],
      "00:22": ["accusedName", "chequeNo", "draweeBank", "chequeDate"],
      "00:37": ["presentedDate", "payeeBank", "memoDate", "dishonourReason"],
      "00:57": ["memoReceivedDate"],
      "01:12": ["accusedFather", "accusedAddress", "complainantFather"],
    },
    meetingTitle: "Brightpath Software · unpaid invoices",
    meetingWhen: "Recorded on Wispr Notetaker · 1 Dec, 16:30",
  },
  {
    id: "pal",
    title: "Pal vs Dixit Sweets",
    client: "Rajkumar Pal",
    clientHi: "राजकुमार पाल",
    phone: "+91 94506 33917",
    lang: "hi-IN",
    aliases: ["rajkumar", "pal", "राजकुमार", "पाल", "hariom", "dixit", "हरिओम", "दीक्षित"],
    stage: "notice",
    facts: {
      ...parties(
        ["राजकुमार पाल", "छेदी लाल पाल", "चिनहट, लखनऊ"],
        ["मैसर्स दीक्षित स्वीट्स, द्वारा प्रोपराइटर हरिओम दीक्षित", "कृष्ण मुरारी दीक्षित", "मटियारी, चिनहट, लखनऊ"],
        "मिठाई की दुकान को दूध की दैनिक आपूर्ति का बकाया",
      ),
      ...cheque("233817", 96000, "2026-09-10", "आर्यावर्त बैंक, शाखा चिनहट, लखनऊ", "बैंक ऑफ़ इंडिया, शाखा चिनहट, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-11-28", "2026-12-01", "2026-12-02"),
    },
    transcript: [
      A("00:02", "आइए पाल जी, बैठिए। बताइए क्या बात है?"),
      C("00:06", "मैडम, मैं चिनहट में डेयरी चलाता हूँ। दीक्षित स्वीट्स वाले हरिओम दीक्षित को रोज़ दूध देता था, जुलाई से।"),
      C("00:18", "छियानबे हज़ार रुपये बकाया हो गया था। उन्होंने चेक दिया, 233817 नंबर का, आर्यावर्त बैंक चिनहट शाखा का।"),
      A("00:31", "चेक पर तारीख़ क्या लिखी है?"),
      C("00:34", "10 सितंबर। मैंने सोचा त्योहार के बाद पैसा आ जाएगा, इसलिए रुक गया।"),
      C("00:44", "28 नवंबर को बैंक ऑफ़ इंडिया चिनहट में लगाया। 1 दिसंबर को लौट आया, खाते में पैसा कम था।"),
      A("00:57", "मेमो कब मिला आपको?"),
      C("01:00", "परसों... नहीं, 2 तारीख़ को। हाँ, 2 दिसंबर को मिला।"),
      A("01:08", "हरिओम जी के पिता का नाम? और आपके पिता का?"),
      C("01:12", "उनके पिता कृष्ण मुरारी दीक्षित, मटियारी में दुकान है। मेरे पिता छेदी लाल पाल।"),
    ],
    ev: {
      "00:02": ["complainantName"],
      "00:06": ["accusedName", "complainantAddress", "debtNature"],
      "00:18": ["amount", "chequeNo", "draweeBank"],
      "00:34": ["chequeDate"],
      "00:44": ["presentedDate", "payeeBank", "memoDate", "dishonourReason"],
      "01:00": ["memoReceivedDate"],
      "01:12": ["accusedFather", "accusedAddress", "complainantFather"],
    },
    meetingTitle: "Rajkumar Pal · dairy dues",
    meetingWhen: "Recorded on Wispr Notetaker · 5 Dec, 10:45",
  },
  {
    // Notice sent 30 Nov; waiting for the postal tracking to show service.
    id: "murugesan",
    title: "Murugesan vs Annapurna Dosa Plaza",
    client: "K. Murugesan",
    clientHi: "के. मुरुगेसन",
    local: "முருகேசன் அவர்கள்",
    phone: "+91 98892 57104",
    lang: "ta-IN",
    aliases: ["murugesan", "मुरुगेसन", "lalit", "bhatia", "ललित", "भाटिया", "annapurna", "अन्नपूर्णा"],
    stage: "notice",
    facts: {
      ...parties(
        ["के. मुरुगेसन, प्रोपराइटर श्री मुरुगन कॉफ़ी वर्क्स", "के. कंदसामी", "आशियाना, लखनऊ"],
        ["मैसर्स अन्नपूर्णा डोसा प्लाज़ा, द्वारा प्रोपराइटर ललित भाटिया", "जगमोहन भाटिया", "हज़रतगंज, लखनऊ"],
        "फ़िल्टर कॉफ़ी पाउडर एवं मसालों की आपूर्ति का बकाया",
      ),
      ...cheque("902266", 72500, "2026-10-31", "इंडसइंड बैंक, शाखा हज़रतगंज, लखनऊ", "इंडियन ओवरसीज़ बैंक, शाखा आशियाना, लखनऊ", "खाता बंद"),
      ...trail("2026-11-14", "2026-11-17", "2026-11-18", "2026-11-30"),
    },
    docs: ["notice"],
    meetingTitle: "K. Murugesan · coffee supply",
    meetingWhen: "Imported · 20 Nov",
  },
  {
    // Notice sent 3 Dec; not yet served.
    id: "bajpai",
    title: "Bajpai vs Nigam",
    client: "Anita Bajpai",
    clientHi: "अनीता बाजपेयी",
    phone: "+91 94152 80463",
    lang: "hi-IN",
    aliases: ["anita", "bajpai", "अनीता", "बाजपेयी", "abhishek", "nigam", "अभिषेक", "निगम"],
    stage: "notice",
    facts: {
      ...parties(
        ["अनीता बाजपेयी", "गिरिजा शंकर बाजपेयी", "राजाजीपुरम, लखनऊ"],
        ["अभिषेक निगम", "प्रमोद कुमार निगम", "आलमबाग, लखनऊ"],
        "प्लॉट विक्रय अनुबंध रद्द होने पर बयाना राशि की वापसी",
      ),
      ...cheque("410078", 1500000, "2026-11-02", "यस बैंक, शाखा आलमबाग, लखनऊ", "पंजाब नेशनल बैंक, शाखा राजाजीपुरम, लखनऊ", "आहर्ता द्वारा भुगतान रोका गया"),
      ...trail("2026-11-23", "2026-11-25", "2026-11-26", "2026-12-03"),
    },
    docs: ["notice"],
    meetingTitle: "Anita Bajpai · plot earnest money",
    meetingWhen: "Imported · 28 Nov",
  },
];

/* ============================================================= COMPLAINT */
/* Notice served; the complaint is being drafted for filing. */

const COMPLAINT: Spec[] = [
  {
    // Served 26 Oct → last date 11 Dec 2026, four days from today.
    id: "pandey",
    title: "Pandey vs Maurya Building Material",
    client: "Alok Pandey",
    clientHi: "आलोक पांडेय",
    phone: "+91 98380 14592",
    lang: "hi-IN",
    aliases: ["alok", "pandey", "आलोक", "पांडेय", "dharmendra", "maurya", "धर्मेंद्र", "मौर्य"],
    stage: "complaint",
    facts: {
      ...parties(
        ["आलोक पांडेय", "जगदीश प्रसाद पांडेय", "इंदिरा नगर, लखनऊ"],
        ["मैसर्स मौर्य बिल्डिंग मटेरियल, द्वारा प्रोपराइटर धर्मेंद्र मौर्य", "राम सजीवन मौर्य", "तकरोही, इंदिरा नगर, लखनऊ"],
        "मकान निर्माण हेतु सरिया-सीमेंट की आपूर्ति न होने पर अग्रिम राशि की वापसी",
      ),
      ...cheque("556190", 425000, "2026-09-15", "यूनियन बैंक ऑफ़ इंडिया, शाखा तकरोही, लखनऊ", "केनरा बैंक, शाखा इंदिरा नगर, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-10-03", "2026-10-06", "2026-10-08", "2026-10-21", "2026-10-26"),
    },
    transcript: [
      A("00:04", "Pandey ji, namaste. Haan, Maurya wala maamla?"),
      C("00:08", "Ji madam. Ghar ka lintel daalna tha, toh Dharmendra Maurya ko sariya aur cement ke liye advance diya tha. Saadhe chaar lakh... nahi, chaar lakh pachchis hazaar."),
      C("00:24", "Maal aaya hi nahi. Phir usne paisa lautane ke liye cheque diya, 556190, Union Bank Takrohi ka, pandrah September ki date."),
      A("00:38", "Kab lagaya aapne?"),
      C("00:41", "Teen October, Canara Bank Indira Nagar mein. Chhah ko bounce, funds insufficient. Memo aath October ko mila, courier se aaya."),
      A("00:56", "Theek hai. Unke pitaji?"),
      C("00:59", "Ram Sajivan Maurya. Takrohi mein godown hai unka. Mere pitaji Jagdish Prasad Pandey, Indira Nagar."),
      A("01:10", "Notice is hafte nikal dete hain. Aap Aadhaar aur memo ki copy de dijiye."),
    ],
    ev: {
      "00:04": ["complainantName"],
      "00:08": ["accusedName", "debtNature", "amount"],
      "00:24": ["chequeNo", "draweeBank", "chequeDate"],
      "00:41": ["presentedDate", "payeeBank", "memoDate", "dishonourReason", "memoReceivedDate"],
      "00:59": ["accusedFather", "accusedAddress", "complainantFather", "complainantAddress"],
    },
    docs: ["notice"],
    meetingTitle: "Alok Pandey · builder's advance",
    meetingWhen: "Recorded on Wispr Notetaker · 12 Oct, 18:05",
  },
  {
    // Served 26 Nov → cause of action only on 12 Dec 2026. Premature today.
    id: "ansari",
    title: "Ansari vs Rangrez Fashions",
    client: "Shahid Ansari",
    clientHi: "शाहिद अंसारी",
    local: "شاہد صاحب",
    phone: "+91 99358 62047",
    lang: "ur-IN",
    aliases: ["shahid", "ansari", "शाहिद", "अंसारी", "karan", "ahuja", "करण", "आहूजा", "rangrez", "रंगरेज़"],
    stage: "complaint",
    facts: {
      ...parties(
        ["शाहिद अंसारी", "स्व. मोहम्मद यूनुस अंसारी", "नक्खास, चौक, लखनऊ"],
        ["मैसर्स रंगरेज़ फ़ैशन्स, द्वारा प्रोपराइटर करण आहूजा", "मनोहर लाल आहूजा", "करोल बाग, नई दिल्ली"],
        "चिकनकारी कुर्तों के माल की आपूर्ति का बकाया",
      ),
      ...cheque("337904", 785000, "2026-08-20", "एचडीएफ़सी बैंक, शाखा करोल बाग, नई दिल्ली", "बैंक ऑफ़ बड़ौदा, शाखा चौक, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-11-02", "2026-11-04", "2026-11-05", "2026-11-21", "2026-11-26"),
    },
    low: ["accusedFather"],
    transcript: [
      A("00:03", "Aadaab Ansari ji, tashreef rakhiye."),
      C("00:07", "Aadaab. Madam, Dilli ke ek saheb hain, Karan Ahuja, Karol Bagh mein Rangrez Fashions naam se showroom hai. Unko chikan ke kurte supply kiye the."),
      C("00:21", "Saat lakh pachaasi hazaar ka hisaab banta hai. Unhone cheque diya, 337904, HDFC Karol Bagh ka, bees August ki tareekh."),
      A("00:35", "Itni der se kyun lagaya?"),
      C("00:38", "Woh baar baar kehte rahe, thoda sabr kijiye, Diwali ka maal bikne dijiye. Phir do November ko Bank of Baroda Chowk mein daala."),
      C("00:52", "Chaar November ko wapas aa gaya, raqam nakaafi. Memo agle din mila, paanch November."),
      A("01:03", "Shukr hai, validity unnees November tak thi. Unke walid ka naam?"),
      C("01:09", "Manohar Lal Ahuja, aisa invoice pe likha hai. Mere walid marhoom Mohammad Yunus Ansari. Hum Nakhas mein rehte hain, Chowk."),
      C("01:22", "Ab toh woh phone pe bhi baat nahi karte. Bas khuda ka shukr hai ki cheque sambhal ke rakha."),
    ],
    ev: {
      "00:03": ["complainantName"],
      "00:07": ["accusedName", "accusedAddress", "debtNature"],
      "00:21": ["amount", "chequeNo", "draweeBank", "chequeDate"],
      "00:38": ["presentedDate", "payeeBank"],
      "00:52": ["memoDate", "dishonourReason", "memoReceivedDate"],
      "01:09": ["accusedFather", "complainantFather", "complainantAddress"],
    },
    docs: ["notice"],
    meetingTitle: "Shahid Ansari · chikan supply",
    meetingWhen: "Recorded on Wispr Notetaker · 16 Nov, 12:30",
  },
  {
    // Last date falls on 25 Dec (court holiday) and moves to 26 Dec.
    id: "sandhu",
    title: "Sandhu vs Purvanchal Freight",
    client: "Gurpreet Singh Sandhu",
    clientHi: "गुरप्रीत सिंह संधू",
    local: "ਗੁਰਪ੍ਰੀਤ ਸਿੰਘ ਜੀ",
    phone: "+91 98390 77215",
    lang: "pa-IN",
    aliases: ["gurpreet", "sandhu", "गुरप्रीत", "संधू", "raghvendra", "राघवेंद्र", "purvanchal", "पूर्वांचल"],
    stage: "complaint",
    facts: {
      ...parties(
        ["गुरप्रीत सिंह संधू", "स. हरभजन सिंह संधू", "ट्रांसपोर्ट नगर, लखनऊ"],
        ["मैसर्स पूर्वांचल फ़्रेट कैरियर्स, द्वारा पार्टनर राघवेंद्र प्रताप सिंह", "उदय प्रताप सिंह", "सरोजिनी नगर, लखनऊ"],
        "ट्रकों द्वारा माल ढुलाई के भाड़े का बकाया",
      ),
      ...cheque("088352", 1240000, "2026-09-25", "आईडीबीआई बैंक, शाखा सरोजिनी नगर, लखनऊ", "पंजाब एंड सिंध बैंक, शाखा ट्रांसपोर्ट नगर, लखनऊ", "व्यवस्था से अधिक"),
      ...trail("2026-10-14", "2026-10-17", "2026-10-20", "2026-11-03", "2026-11-09"),
    },
    transcript: [
      A("00:03", "Sat Sri Akal Sandhu ji. Aaiye."),
      C("00:06", "Sat Sri Akal madam ji. Purvanchal Freight Carriers waale Raghvendra Pratap Singh ne mere trucks ka bhaada roka hua hai. Baarah lakh chaalis hazaar."),
      C("00:19", "Chhe mahine ka bill tha. Cheque diya 088352, IDBI Sarojini Nagar ka. Pachchis September."),
      A("00:30", "Aapne kab jama kiya?"),
      C("00:33", "Chaudah October ko, Punjab and Sind Bank, Transport Nagar. Satrah ko wapas, likha tha exceeds arrangement."),
      A("00:46", "Matlab overdraft ki limit se zyada. Memo kab mila?"),
      C("00:50", "Bees October. Munshi ji ne bank se uthaya tha."),
      A("00:57", "Raghvendra ji ke pitaji ka naam?"),
      C("01:00", "Uday Pratap Singh. Mere pitaji Sardar Harbhajan Singh Sandhu. Office Transport Nagar mein hi hai."),
    ],
    ev: {
      "00:03": ["complainantName"],
      "00:06": ["accusedName", "debtNature", "amount"],
      "00:19": ["chequeNo", "draweeBank", "chequeDate"],
      "00:33": ["presentedDate", "payeeBank", "memoDate", "dishonourReason"],
      "00:50": ["memoReceivedDate"],
      "01:00": ["accusedFather", "complainantFather", "complainantAddress"],
    },
    docs: ["notice"],
    meetingTitle: "Gurpreet Sandhu · freight dues",
    meetingWhen: "Recorded on Wispr Notetaker · 26 Oct, 17:15",
  },
  {
    id: "jaiswal",
    title: "Jaiswal vs Sanjeevani Hospital",
    client: "Nitin Jaiswal",
    clientHi: "नितिन जायसवाल",
    phone: "+91 94154 29308",
    lang: "hi-IN",
    aliases: ["nitin", "jaiswal", "नितिन", "जायसवाल", "praveen", "chaudhary", "प्रवीण", "चौधरी", "sanjeevani", "संजीवनी"],
    stage: "complaint",
    facts: {
      ...parties(
        ["नितिन जायसवाल, प्रोपराइटर जायसवाल सर्जिकल्स", "राजेंद्र प्रसाद जायसवाल", "दवा बाज़ार, अमीनाबाद, लखनऊ"],
        ["मैसर्स संजीवनी हॉस्पिटल एंड ट्रॉमा सेंटर, द्वारा निदेशक डॉ. प्रवीण चौधरी", "रघुनाथ चौधरी", "फ़ैज़ाबाद रोड, लखनऊ"],
        "अस्पताल को दवाइयों एवं सर्जिकल सामान की आपूर्ति का बकाया",
      ),
      ...cheque("210457", 960000, "2026-08-31", "कोटक महिंद्रा बैंक, शाखा फ़ैज़ाबाद रोड, लखनऊ", "भारतीय स्टेट बैंक, शाखा अमीनाबाद, लखनऊ", "आहर्ता द्वारा भुगतान रोका गया"),
      ...trail("2026-10-26", "2026-10-28", "2026-10-29", "2026-11-10", "2026-11-14"),
    },
    docs: ["notice"],
    meetingTitle: "Nitin Jaiswal · hospital supply dues",
    meetingWhen: "Imported in October",
  },
  {
    id: "behera",
    title: "Behera vs Siddhi Buildcon",
    client: "Sushant Behera",
    clientHi: "सुशांत बेहरा",
    local: "ସୁଶାନ୍ତ ବାବୁ",
    phone: "+91 97946 51820",
    lang: "od-IN",
    aliases: ["sushant", "behera", "सुशांत", "बेहरा", "ankit", "seth", "अंकित", "सेठ", "siddhi", "सिद्धि"],
    stage: "complaint",
    facts: {
      ...parties(
        ["सुशांत बेहरा", "बैद्यनाथ बेहरा", "जानकीपुरम विस्तार, लखनऊ"],
        ["मैसर्स सिद्धि बिल्डकॉन प्रा. लि., द्वारा निदेशक अंकित सेठ", "मुकुंद लाल सेठ", "गोमती नगर विस्तार, लखनऊ"],
        "भवन निर्माण में किए गए श्रम (मज़दूरी) का बकाया भुगतान",
      ),
      ...cheque("667021", 318000, "2026-07-30", "ऐक्सिस बैंक, शाखा गोमती नगर विस्तार, लखनऊ", "भारतीय स्टेट बैंक, शाखा जानकीपुरम, लखनऊ", "हस्ताक्षर भिन्न"),
      ...trail("2026-10-10", "2026-10-13", "2026-10-15", "2026-10-28", "2026-11-02"),
    },
    low: ["accusedFather"],
    transcript: [
      A("00:04", "Behera ji, aaiye. Kaam ki majdoori ka maamla hai na?"),
      C("00:08", "Haan madam. Hum Ganjam se hain, yahan mistri ka kaam karte. Siddhi Buildcon ka Gomti Nagar Extension waala site pe humare bees aadmi lage the."),
      C("00:22", "Ankit Seth ne teen lakh atharah hazaar ka cheque diya. Tees July ka date, number 667021, Axis Bank Gomti Nagar Extension."),
      A("00:36", "July ka? Toh teen mahine poore hone wale the. Kab lagaya?"),
      C("00:41", "Das October ko, SBI Jankipuram mein. Terah ko lauta diya, bole signature match nahi karta."),
      A("00:53", "Memo mila?"),
      C("00:55", "Pandrah October ko mila... ya solah? Pandrah. Haan, pandrah."),
      A("01:04", "Theek hai. Seth ji ke pitaji? Aur aapke?"),
      C("01:07", "Unka nahi pata... office mein Mukund Lal Seth ka photo laga hai, shayad wahi. Mere pitaji Baidyanath Behera."),
    ],
    ev: {
      "00:04": ["complainantName"],
      "00:08": ["accusedAddress", "debtNature"],
      "00:22": ["accusedName", "amount", "chequeDate", "chequeNo", "draweeBank"],
      "00:41": ["presentedDate", "payeeBank", "memoDate", "dishonourReason"],
      "00:55": ["memoReceivedDate"],
      "01:07": ["accusedFather", "complainantFather"],
    },
    docs: ["notice"],
    meetingTitle: "Sushant Behera · labour dues",
    meetingWhen: "Recorded on Wispr Notetaker · 19 Oct, 19:00",
  },
  {
    id: "kushwaha",
    title: "Kushwaha vs Lodhi",
    client: "Meena Kushwaha",
    clientHi: "मीना कुशवाहा",
    phone: "+91 93054 86172",
    lang: "hi-IN",
    aliases: ["meena", "kushwaha", "मीना", "कुशवाहा", "satyendra", "lodhi", "सत्येंद्र", "लोधी"],
    stage: "complaint",
    facts: {
      ...parties(
        ["मीना कुशवाहा", "बाबूलाल कुशवाहा", "तेलीबाग, लखनऊ"],
        ["सत्येंद्र लोधी", "भगवती प्रसाद लोधी", "बिजनौर रोड, तेलीबाग, लखनऊ"],
        "अभियुक्त के पुत्र के ऑपरेशन हेतु दिया गया हाथ उधार",
      ),
      ...cheque("145589", 55000, "2026-10-15", "बैंक ऑफ़ इंडिया, शाखा तेलीबाग, लखनऊ", "यूनियन बैंक ऑफ़ इंडिया, शाखा पीजीआई, लखनऊ", "खाता बंद"),
      ...trail("2026-10-28", "2026-10-31", "2026-11-02", "2026-11-13", "2026-11-18"),
    },
    transcript: [
      A("00:03", "नमस्ते मीना जी, बैठिए।"),
      C("00:06", "दीदी, पड़ोस में सत्येंद्र लोधी रहते हैं, बिजनौर रोड पर। उनके बेटे का ऑपरेशन था तो मैंने पचपन हज़ार दिए थे।"),
      C("00:18", "उन्होंने 15 अक्टूबर का चेक दिया, बैंक ऑफ़ इंडिया तेलीबाग का। नंबर 145589।"),
      A("00:28", "चेक आपने कब लगाया?"),
      C("00:31", "28 अक्टूबर को, यूनियन बैंक पीजीआई वाली ब्रांच में। 31 को वापस आ गया। बैंक वाले बोले खाता ही बंद है।"),
      A("00:44", "मेमो कब मिला?"),
      C("00:46", "सोमवार को, 2 नवंबर। शायद 3... नहीं, 2 ही था, उसी दिन पासबुक भी छपवाई थी।"),
      A("00:57", "उनके पिता का नाम?"),
      C("01:00", "भगवती प्रसाद लोधी। मेरे पिता बाबूलाल कुशवाहा। हम भी तेलीबाग में ही रहते हैं।"),
    ],
    ev: {
      "00:03": ["complainantName"],
      "00:06": ["accusedName", "accusedAddress", "debtNature", "amount"],
      "00:18": ["chequeDate", "draweeBank", "chequeNo"],
      "00:31": ["presentedDate", "payeeBank", "memoDate", "dishonourReason"],
      "00:46": ["memoReceivedDate"],
      "01:00": ["accusedFather", "complainantFather", "complainantAddress"],
    },
    docs: ["notice"],
    meetingTitle: "Meena Kushwaha · loan for treatment",
    meetingWhen: "Recorded on Wispr Notetaker · 6 Nov, 11:30",
  },
];

/* ================================================================= FILED */
/* Complaint filed in time; the case now lives in the diary. */

const FILED: Spec[] = [
  /* ---- peshi today, 7 Dec 2026 ---- */
  {
    id: "shukla",
    title: "Shukla vs Kanaujia",
    client: "Shailendra Shukla",
    clientHi: "शैलेंद्र शुक्ला",
    phone: "+91 94157 30984",
    lang: "hi-IN",
    aliases: ["shailendra", "shukla", "शैलेंद्र", "शुक्ला", "pawan", "kanaujia", "पवन", "कनौजिया"],
    stage: "filed",
    filedOn: "2026-04-17",
    facts: {
      ...parties(
        ["शैलेंद्र शुक्ला", "राधेश्याम शुक्ला", "सआदतगंज, लखनऊ"],
        ["पवन कनौजिया", "रामखिलावन कनौजिया", "ठाकुरगंज, लखनऊ"],
        "पुराने वाहन (मारुति ईको वैन) की बिक्री का शेष मूल्य",
      ),
      ...cheque("503318", 175000, "2026-01-30", "पंजाब नेशनल बैंक, शाखा ठाकुरगंज, लखनऊ", "बैंक ऑफ़ बड़ौदा, शाखा सआदतगंज, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-02-24", "2026-02-26", "2026-02-27", "2026-03-14", "2026-03-20"),
      court: NI1,
    },
    docs: ["complaint", "vakalatnama", "affidavit"],
    hearings: [["2026-05-12", "Cognizance hearing"], ["2026-09-15", "Appearance"], ["2026-12-07", "Evidence"]],
    updates: [["2026-09-15", "sent"]],
    meetingTitle: "Shailendra Shukla · van sale",
    meetingWhen: "Imported in March",
  },
  {
    id: "patel",
    title: "Patel vs Lucknowi Saree Sadan",
    client: "Kirit Patel",
    clientHi: "किरीट पटेल",
    local: "કિરીટભાઈ",
    phone: "+91 98256 41703",
    lang: "gu-IN",
    aliases: ["kirit", "patel", "किरीट", "पटेल", "anil", "tandon", "अनिल", "टंडन"],
    stage: "filed",
    filedOn: "2026-01-09",
    facts: {
      ...parties(
        ["किरीट पटेल", "जयंतीलाल पटेल", "हुसैनगंज, लखनऊ"],
        ["मैसर्स लखनवी साड़ी सदन, द्वारा प्रोपराइटर अनिल टंडन", "विश्वनाथ टंडन", "अमीनाबाद, लखनऊ"],
        "सूरत से भेजी गई साड़ियों की आपूर्ति का बकाया",
      ),
      ...cheque("724409", 1875000, "2025-10-25", "एचडीएफ़सी बैंक, शाखा अमीनाबाद, लखनऊ", "बैंक ऑफ़ बड़ौदा, शाखा हुसैनगंज, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2025-11-18", "2025-11-21", "2025-11-22", "2025-12-05", "2025-12-10"),
      court: NI2,
    },
    docs: ["complaint", "vakalatnama", "affidavit"],
    hearings: [["2026-08-19", "Evidence"], ["2026-12-07", "Cross-examination"]],
    meetingTitle: "Kirit Patel · saree supply",
    meetingWhen: "Imported in December 2025",
  },
  {
    id: "rajput",
    title: "Rajput vs Tripathi",
    client: "Ashok Kumar Rajput",
    clientHi: "अशोक कुमार राजपूत",
    phone: "+91 96216 08349",
    lang: "hi-IN",
    aliases: ["ashok", "rajput", "अशोक", "राजपूत", "shivam", "tripathi", "शिवम", "त्रिपाठी"],
    stage: "filed",
    filedOn: "2026-11-18",
    facts: {
      ...parties(
        ["अशोक कुमार राजपूत", "महावीर सिंह राजपूत", "दुबग्गा, लखनऊ"],
        ["शिवम त्रिपाठी", "दयाशंकर त्रिपाठी", "बालागंज, लखनऊ"],
        "पुराने ट्रैक्टर-ट्रॉली की बिक्री का शेष मूल्य",
      ),
      ...cheque("381205", 410000, "2026-09-12", "आर्यावर्त बैंक, शाखा बालागंज, लखनऊ", "भारतीय स्टेट बैंक, शाखा दुबग्गा, लखनऊ", "हस्ताक्षर भिन्न"),
      ...trail("2026-10-01", "2026-10-05", "2026-10-06", "2026-10-19", "2026-10-24"),
      court: NI3,
    },
    transcript: [
      A("00:03", "Rajput ji, aaiye. Tractor wala maamla?"),
      C("00:06", "Haan ji. Purana Mahindra tractor trolley ke saath Shivam Tripathi ko becha tha, saat lakh mein. Teen lakh nagad diye, baaki chaar lakh das hazaar ka cheque."),
      C("00:21", "Cheque number 381205, Aryavart Bank Balaganj ka, barah September ki date."),
      A("00:31", "Lagaya kab?"),
      C("00:33", "Ek October ko SBI Dubagga mein. Paanch ko lauta, signature alag bataya."),
      A("00:43", "Memo aapko kab mila?"),
      C("00:45", "Agle din, chhah October."),
      A("00:50", "Shivam ke pitaji ka naam aur pata?"),
      C("00:53", "Dayashankar Tripathi, Balaganj. Mere pitaji Mahavir Singh Rajput, hum Dubagga mein hain."),
      C("01:04", "Madam, tractor woh roz chala raha hai, aur paisa dene ka naam nahi."),
    ],
    ev: {
      "00:03": ["complainantName"],
      "00:06": ["accusedName", "debtNature", "amount"],
      "00:21": ["chequeNo", "draweeBank", "chequeDate"],
      "00:33": ["presentedDate", "payeeBank", "memoDate", "dishonourReason"],
      "00:45": ["memoReceivedDate"],
      "00:53": ["accusedFather", "accusedAddress", "complainantFather", "complainantAddress"],
    },
    docs: ["complaint", "vakalatnama"],
    hearings: [["2026-12-07", "Cognizance hearing"]],
    meetingTitle: "Ashok Rajput · tractor sale",
    meetingWhen: "Recorded on Wispr Notetaker · 9 Oct, 17:00",
  },
  {
    id: "joseph",
    title: "Joseph vs Kashyap",
    client: "Biju Joseph",
    clientHi: "बीजू जोसेफ़",
    local: "ബിജു ജോസഫ് സാർ",
    phone: "+91 94470 95182",
    lang: "ml-IN",
    aliases: ["biju", "joseph", "बीजू", "जोसेफ़", "sachin", "kashyap", "सचिन", "कश्यप"],
    stage: "filed",
    filedOn: "2026-07-06",
    facts: {
      ...parties(
        ["बीजू जोसेफ़", "जोसेफ़ वर्गीज़", "वृंदावन योजना, रायबरेली रोड, लखनऊ"],
        ["सचिन कश्यप", "नरेश कश्यप", "उतरेठिया, रायबरेली रोड, लखनऊ"],
        "टैक्सी व्यवसाय हेतु दिया गया मित्रतापूर्ण ऋण",
      ),
      ...cheque("015874", 300000, "2026-04-30", "आईसीआईसीआई बैंक, शाखा रायबरेली रोड, लखनऊ", "फ़ेडरल बैंक, शाखा हज़रतगंज, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-05-20", "2026-05-23", "2026-05-25", "2026-06-08", "2026-06-12"),
      court: JM,
    },
    docs: ["complaint", "vakalatnama"],
    hearings: [["2026-09-04", "Summons"], ["2026-10-23", "Appearance"], ["2026-12-07", "Compromise"]],
    meetingTitle: "Biju Joseph · taxi loan",
    meetingWhen: "Imported in May",
  },

  /* ---- peshi this week, 8 to 12 Dec 2026 ---- */
  {
    id: "joshi",
    title: "Joshi vs Jai Maa Durga Electricals",
    client: "Prakash Chandra Joshi",
    clientHi: "प्रकाश चंद्र जोशी",
    phone: "+91 94155 67021",
    lang: "hi-IN",
    aliases: ["prakash", "joshi", "प्रकाश", "जोशी", "nilesh", "sonkar", "नीलेश", "सोनकर"],
    stage: "filed",
    filedOn: "2026-09-14",
    facts: {
      ...parties(
        ["प्रकाश चंद्र जोशी", "हीरा बल्लभ जोशी", "गुडंबा, कुर्सी रोड, लखनऊ"],
        ["मैसर्स जय माँ दुर्गा इलेक्ट्रिकल्स, द्वारा प्रोपराइटर नीलेश सोनकर", "छोटेलाल सोनकर", "लालबाग, लखनऊ"],
        "बिजली के सामान (वायरिंग केबल, स्विचगियर) की आपूर्ति का बकाया",
      ),
      ...cheque("229950", 138000, "2026-07-10", "केनरा बैंक, शाखा लालबाग, लखनऊ", "बैंक ऑफ़ इंडिया, शाखा कुर्सी रोड, लखनऊ", "आहर्ता द्वारा भुगतान रोका गया"),
      ...trail("2026-07-28", "2026-07-31", "2026-08-01", "2026-08-14", "2026-08-20"),
      court: NI1,
    },
    docs: ["complaint"],
    hearings: [["2026-10-27", "Cognizance hearing"], ["2026-12-08", "Appearance"]],
    updates: [["2026-10-27", "played"]],
    meetingTitle: "Prakash Joshi · cable supply",
    meetingWhen: "Imported in August",
  },
  {
    id: "patil",
    title: "Patil vs Ashirwad Homes",
    client: "Sandeep Patil",
    clientHi: "संदीप पाटिल",
    local: "संदीपराव",
    phone: "+91 98220 34619",
    lang: "mr-IN",
    aliases: ["sandeep", "patil", "संदीप", "पाटिल", "kunal", "arora", "कुणाल", "अरोड़ा", "ashirwad", "आशीर्वाद"],
    stage: "filed",
    filedOn: "2025-08-11",
    facts: {
      ...parties(
        ["संदीप पाटिल, प्रोपराइटर पाटिल टाइल्स एंड सैनिटरी", "दत्तात्रय पाटिल", "गोमती नगर, लखनऊ"],
        ["मैसर्स आशीर्वाद होम्स, द्वारा पार्टनर कुणाल अरोड़ा", "मोहिंदर अरोड़ा", "सुशांत गोल्फ़ सिटी, लखनऊ"],
        "आवासीय परियोजना हेतु टाइल्स एवं सैनिटरी सामान की आपूर्ति का बकाया",
      ),
      ...cheque("860412", 2200000, "2025-05-31", "यस बैंक, शाखा सुशांत गोल्फ़ सिटी, लखनऊ", "बैंक ऑफ़ महाराष्ट्र, शाखा गोमती नगर, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2025-06-25", "2025-06-28", "2025-06-30", "2025-07-12", "2025-07-18"),
      court: NI2,
    },
    docs: ["complaint", "vakalatnama", "affidavit"],
    hearings: [["2026-07-14", "Evidence"], ["2026-10-13", "Cross-examination"], ["2026-12-08", "Statement of accused"]],
    meetingTitle: "Sandeep Patil · tiles supply",
    meetingWhen: "Imported in July 2025",
  },
  {
    id: "awasthi",
    title: "Awasthi vs Parihar",
    client: "Devendra Nath Awasthi",
    clientHi: "देवेंद्र नाथ अवस्थी",
    phone: "+91 98399 21456",
    lang: "hi-IN",
    aliases: ["devendra", "awasthi", "देवेंद्र", "अवस्थी", "rohit", "parihar", "रोहित", "परिहार"],
    stage: "filed",
    filedOn: "2026-10-15",
    facts: {
      ...parties(
        ["देवेंद्र नाथ अवस्थी", "शिव कुमार अवस्थी", "निराला नगर, लखनऊ"],
        ["रोहित सिंह परिहार", "ठाकुर प्रसाद परिहार", "सेक्टर-एफ़, जानकीपुरम, लखनऊ"],
        "कोचिंग संस्थान खोलने हेतु दिया गया ऋण",
      ),
      ...cheque("492317", 650000, "2026-08-25", "इंडियन बैंक, शाखा जानकीपुरम, लखनऊ", "पंजाब नेशनल बैंक, शाखा निराला नगर, लखनऊ", "खाता बंद"),
      ...trail("2026-09-03", "2026-09-07", "2026-09-08", "2026-09-21", "2026-09-26"),
      court: NI3,
    },
    transcript: [
      A("00:03", "Awasthi ji, namaskar. Bataiye."),
      C("00:06", "Madam, Rohit Parihar mera purana student hai. Jankipuram mein coaching kholni thi, toh saadhe chhah lakh diye the, do kishton mein."),
      C("00:20", "Ab lautane ke liye cheque diya, 492317, Indian Bank Jankipuram ka. Pachchis August ki date."),
      A("00:31", "Aapne bank mein kab daala?"),
      C("00:34", "Teen September ko, PNB Nirala Nagar. Saat ko memo bana, account closed."),
      A("00:44", "Account hi band kar diya? Memo aapko kab mila?"),
      C("00:48", "Aath September. Main khud branch gaya tha."),
      A("00:55", "Unke pitaji ka naam?"),
      C("00:57", "Thakur Prasad Parihar, Jankipuram Sector F mein rehte hain. Mere pitaji Shiv Kumar Awasthi, hum Nirala Nagar mein."),
    ],
    ev: {
      "00:03": ["complainantName"],
      "00:06": ["accusedName", "debtNature", "amount"],
      "00:20": ["chequeNo", "draweeBank", "chequeDate"],
      "00:34": ["presentedDate", "payeeBank", "memoDate", "dishonourReason"],
      "00:48": ["memoReceivedDate"],
      "00:57": ["accusedFather", "accusedAddress", "complainantFather", "complainantAddress"],
    },
    docs: ["complaint", "vakalatnama"],
    hearings: [["2026-11-11", "Cognizance hearing"], ["2026-12-09", "Summons"]],
    meetingTitle: "Devendra Awasthi · coaching loan",
    meetingWhen: "Recorded on Wispr Notetaker · 11 Sep, 18:20",
  },
  {
    id: "reddy",
    title: "Reddy vs New Life Medical",
    client: "Srinivas Reddy",
    clientHi: "श्रीनिवास रेड्डी",
    local: "శ్రీనివాస్ గారు",
    phone: "+91 98480 72315",
    lang: "te-IN",
    aliases: ["srinivas", "reddy", "श्रीनिवास", "रेड्डी", "gaurav", "malhotra", "गौरव", "मल्होत्रा"],
    stage: "filed",
    filedOn: "2025-05-09",
    facts: {
      ...parties(
        ["श्रीनिवास रेड्डी", "वेंकटेश्वर रेड्डी", "इंदिरा नगर, लखनऊ"],
        ["मैसर्स न्यू लाइफ़ मेडिकल एजेंसीज़, द्वारा प्रोपराइटर गौरव मल्होत्रा", "सतपाल मल्होत्रा", "दवा बाज़ार, अमीनाबाद, लखनऊ"],
        "फ़ार्मा कंपनी के वितरक के रूप में दवाइयों की थोक आपूर्ति का बकाया",
      ),
      ...cheque("330981", 1450000, "2025-02-15", "यूनियन बैंक ऑफ़ इंडिया, शाखा अमीनाबाद, लखनऊ", "भारतीय स्टेट बैंक, शाखा इंदिरा नगर, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2025-03-22", "2025-03-26", "2025-03-27", "2025-04-10", "2025-04-15"),
      court: NI1,
    },
    docs: ["complaint", "affidavit"],
    hearings: [["2026-10-20", "Statement of accused"], ["2026-12-10", "Arguments"]],
    meetingTitle: "Srinivas Reddy · pharma distribution",
    meetingWhen: "Imported in April 2025",
  },
  {
    id: "rawat",
    title: "Rawat vs Chaturvedi",
    client: "Sudhir Kumar Rawat",
    clientHi: "सुधीर कुमार रावत",
    phone: "+91 94508 13692",
    lang: "hi-IN",
    aliases: ["sudhir", "rawat", "सुधीर", "रावत", "vineet", "chaturvedi", "विनीत", "चतुर्वेदी"],
    stage: "filed",
    filedOn: "2026-05-19",
    facts: {
      ...parties(
        ["सुधीर कुमार रावत", "गंगा राम रावत", "आलमबाग, लखनऊ"],
        ["विनीत चतुर्वेदी", "श्याम सुंदर चतुर्वेदी", "कृष्णा नगर, लखनऊ"],
        "दुकान के नवीनीकरण हेतु दिया गया मित्रतापूर्ण ऋण",
      ),
      ...cheque("617745", 225000, "2026-03-12", "बैंक ऑफ़ बड़ौदा, शाखा कृष्णा नगर, लखनऊ", "इंडियन ओवरसीज़ बैंक, शाखा आलमबाग, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-03-30", "2026-04-02", "2026-04-04", "2026-04-17", "2026-04-22"),
      court: JM,
    },
    docs: ["complaint", "vakalatnama"],
    hearings: [["2026-09-22", "Appearance"], ["2026-12-10", "Evidence"]],
    updates: [["2026-09-22", "sent"]],
    meetingTitle: "Sudhir Rawat · friendly loan",
    meetingWhen: "Imported in April",
  },
  {
    id: "avadh",
    title: "Avadh Agro vs FreshMart",
    client: "Rohan Kapoor",
    clientHi: "रोहन कपूर",
    local: "Mr. Kapoor",
    phone: "+91 98391 55027",
    lang: "en-IN",
    aliases: ["rohan", "kapoor", "रोहन", "कपूर", "avadh", "अवध", "tarun", "bansal", "तरुण", "बंसल", "freshmart", "फ़्रेशमार्ट"],
    stage: "filed",
    filedOn: "2025-02-14",
    facts: {
      ...parties(
        ["अवध एग्रो फ़ूड्स प्रा. लि., द्वारा अधिकृत हस्ताक्षरकर्ता रोहन कपूर", "विक्रम कपूर", "अमौसी औद्योगिक क्षेत्र, लखनऊ"],
        ["मैसर्स फ़्रेशमार्ट रिटेल, द्वारा प्रोपराइटर तरुण बंसल", "नरेंद्र बंसल", "कानपुर रोड, लखनऊ"],
        "पैकेज्ड खाद्य उत्पादों (आटा, बेसन, दलिया) की आपूर्ति का बकाया",
      ),
      ...cheque("118876", 2750000, "2024-12-10", "आईसीआईसीआई बैंक, शाखा कानपुर रोड, लखनऊ", "ऐक्सिस बैंक, शाखा हज़रतगंज, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2024-12-27", "2024-12-31", "2025-01-02", "2025-01-15", "2025-01-20"),
      court: NI2,
    },
    docs: ["complaint", "vakalatnama", "affidavit"],
    hearings: [["2026-11-17", "Arguments"], ["2026-12-11", "Judgment"]],
    updates: [["2026-11-17", "sent"]],
    meetingTitle: "Avadh Agro Foods · distributor dues",
    meetingWhen: "Imported in January 2025",
  },

  /* ---- later dates, through mid-January 2027 ---- */
  {
    id: "baruah",
    title: "Baruah vs Chai Chaupal",
    client: "Pranjal Baruah",
    clientHi: "प्रांजल बरुआ",
    local: "প্ৰাঞ্জল বৰুৱা ডাঙৰীয়া",
    phone: "+91 94350 68214",
    lang: "as-IN",
    aliases: ["pranjal", "baruah", "प्रांजल", "बरुआ", "mayank", "bhargava", "मयंक", "भार्गव"],
    stage: "filed",
    filedOn: "2026-11-25",
    facts: {
      ...parties(
        ["प्रांजल बरुआ", "दिलीप बरुआ", "अलीगंज, लखनऊ"],
        ["मैसर्स चाय चौपाल, द्वारा प्रोपराइटर मयंक भार्गव", "राजेंद्र भार्गव", "हज़रतगंज, लखनऊ"],
        "असम चाय पत्ती की थोक आपूर्ति का बकाया",
      ),
      ...cheque("755213", 340000, "2026-09-30", "एचडीएफ़सी बैंक, शाखा हज़रतगंज, लखनऊ", "यूको बैंक, शाखा अलीगंज, लखनऊ", "व्यवस्था से अधिक"),
      ...trail("2026-10-09", "2026-10-13", "2026-10-14", "2026-10-26", "2026-10-30"),
      court: NI3,
    },
    docs: ["complaint"],
    hearings: [["2026-12-14", "Cognizance hearing"]],
    meetingTitle: "Pranjal Baruah · tea supply",
    meetingWhen: "Imported in October",
  },
  {
    id: "nishad",
    title: "Nishad vs Prajapati",
    client: "Rekha Devi Nishad",
    clientHi: "रेखा देवी निषाद",
    phone: "+91 93358 40971",
    lang: "hi-IN",
    aliases: ["rekha", "nishad", "रेखा", "निषाद", "kishan", "prajapati", "किशन", "प्रजापति"],
    stage: "filed",
    filedOn: "2026-03-16",
    facts: {
      ...parties(
        ["रेखा देवी निषाद", "रामचंदर निषाद", "डालीगंज, लखनऊ"],
        ["किशन लाल प्रजापति", "बुद्धू लाल प्रजापति", "डालीगंज, लखनऊ"],
        "मोहल्ले की कमेटी (बीसी) में जमा राशि की वापसी",
      ),
      ...cheque("263340", 85000, "2026-01-05", "सेंट्रल बैंक ऑफ़ इंडिया, शाखा डालीगंज, लखनऊ", "भारतीय स्टेट बैंक, शाखा डालीगंज, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-01-27", "2026-01-30", "2026-01-31", "2026-02-13", "2026-02-18"),
      court: JM,
    },
    docs: ["complaint", "affidavit"],
    hearings: [["2026-05-08", "Summons"], ["2026-08-21", "Appearance"], ["2026-12-16", "Evidence"]],
    updates: [["2026-05-08", "sent"], ["2026-08-21", "played"]],
    meetingTitle: "Rekha Nishad · committee money",
    meetingWhen: "Imported in February",
  },
  {
    id: "gowda",
    title: "Gowda vs Khare",
    client: "Manjunath Gowda",
    clientHi: "मंजुनाथ गौड़ा",
    local: "ಮಂಜುನಾಥ್ ಅವರೇ",
    phone: "+91 98450 26738",
    lang: "kn-IN",
    aliases: ["manjunath", "gowda", "मंजुनाथ", "गौड़ा", "nikhil", "khare", "निखिल", "खरे"],
    stage: "filed",
    filedOn: "2026-08-10",
    facts: {
      ...parties(
        ["मंजुनाथ गौड़ा", "रंगास्वामी गौड़ा", "गोमती नगर विस्तार, लखनऊ"],
        ["निखिल खरे", "अरुण कुमार खरे", "विनय खंड, गोमती नगर, लखनऊ"],
        "फ़्लैट की डाउन पेमेंट हेतु दिया गया मित्रतापूर्ण ऋण",
      ),
      ...cheque("941028", 500000, "2026-06-01", "कोटक महिंद्रा बैंक, शाखा गोमती नगर, लखनऊ", "कर्नाटक बैंक, शाखा हज़रतगंज, लखनऊ", "आहर्ता द्वारा भुगतान रोका गया"),
      ...trail("2026-06-24", "2026-06-27", "2026-06-29", "2026-07-11", "2026-07-17"),
      court: NI1,
    },
    docs: ["complaint", "vakalatnama"],
    hearings: [["2026-09-29", "Cognizance hearing"], ["2026-12-17", "Appearance"]],
    meetingTitle: "Manjunath Gowda · loan to colleague",
    meetingWhen: "Imported in July",
  },
  {
    id: "chauhan",
    title: "Chauhan vs New India Auto Parts",
    client: "Jitendra Kumar Chauhan",
    clientHi: "जितेंद्र कुमार चौहान",
    phone: "+91 94153 09846",
    lang: "hi-IN",
    aliases: ["jitendra", "chauhan", "जितेंद्र", "चौहान", "salim", "ahmad", "सलीम", "अहमद"],
    stage: "filed",
    filedOn: "2025-11-17",
    facts: {
      ...parties(
        ["जितेंद्र कुमार चौहान", "रामपाल सिंह चौहान", "सरोजिनी नगर, लखनऊ"],
        ["मैसर्स न्यू इंडिया ऑटो पार्ट्स, द्वारा प्रोपराइटर सलीम अहमद", "रफ़ीक़ अहमद", "नादान महल रोड, लखनऊ"],
        "ऑटो पार्ट्स की आपूर्ति का बकाया",
      ),
      ...cheque("573386", 290000, "2025-08-30", "पंजाब नेशनल बैंक, शाखा नादान महल रोड, लखनऊ", "केनरा बैंक, शाखा सरोजिनी नगर, लखनऊ", "हस्ताक्षर भिन्न"),
      ...trail("2025-09-29", "2025-10-01", "2025-10-03", "2025-10-16", "2025-10-21"),
      court: NI2,
    },
    docs: ["complaint", "vakalatnama", "affidavit"],
    hearings: [["2026-11-10", "Evidence"], ["2026-12-21", "Cross-examination"]],
    updates: [["2026-11-10", "sent"]],
    meetingTitle: "Jitendra Chauhan · auto parts",
    meetingWhen: "Imported in October 2025",
  },
  {
    id: "thapa",
    title: "Thapa vs Himalayan Caterers",
    client: "Dil Bahadur Thapa",
    clientHi: "दिल बहादुर थापा",
    local: "दिल बहादुर थापा ज्यू",
    phone: "+91 97950 31468",
    lang: "ne-IN",
    aliases: ["dil bahadur", "thapa", "दिल बहादुर", "थापा", "pradeep", "bisht", "प्रदीप", "बिष्ट"],
    stage: "filed",
    filedOn: "2026-06-08",
    facts: {
      ...parties(
        ["दिल बहादुर थापा", "मन बहादुर थापा", "कपूरथला, अलीगंज, लखनऊ"],
        ["मैसर्स हिमालयन कैटरर्स, द्वारा प्रोपराइटर प्रदीप बिष्ट", "गोपाल सिंह बिष्ट", "सदर, लखनऊ"],
        "रेस्टोरेंट व्यवसाय में साझेदारी हेतु दी गई पूँजी की वापसी",
      ),
      ...cheque("384690", 125000, "2026-04-04", "इंडियन बैंक, शाखा सदर, लखनऊ", "बैंक ऑफ़ बड़ौदा, शाखा कपूरथला, लखनऊ", "खाता बंद"),
      ...trail("2026-04-22", "2026-04-25", "2026-04-27", "2026-05-09", "2026-05-14"),
      court: NI3,
    },
    docs: ["complaint"],
    hearings: [["2026-08-11", "Summons"], ["2026-12-23", "Hearing"]],
    meetingTitle: "Dil Bahadur Thapa · partnership money",
    meetingWhen: "Imported in May",
  },
  {
    id: "kamlesh",
    title: "Kamlesh Kumari vs Rathore",
    client: "Kamlesh Kumari",
    clientHi: "कमलेश कुमारी",
    phone: "+91 93362 75019",
    lang: "hi-IN",
    aliases: ["kamlesh", "कमलेश", "manish", "rathore", "मनीष", "राठौर"],
    stage: "filed",
    filedOn: "2026-10-07",
    facts: {
      ...parties(
        ["कमलेश कुमारी", "जगन्नाथ प्रसाद", "रेलवे कॉलोनी के पास, चारबाग, लखनऊ"],
        ["मनीष कुमार राठौर", "देवी प्रसाद राठौर", "ऐशबाग, लखनऊ"],
        "किराना दुकान खोलने हेतु दिया गया हाथ उधार",
      ),
      ...cheque("208863", 25000, "2026-07-31", "बैंक ऑफ़ इंडिया, शाखा ऐशबाग, लखनऊ", "इंडियन बैंक, शाखा चारबाग, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-08-19", "2026-08-22", "2026-08-24", "2026-09-07", "2026-09-12"),
      court: JM,
    },
    transcript: [
      A("00:02", "Kamlesh ji, aaiye. Baithiye."),
      C("00:05", "Madam, chhota sa maamla hai, pachchis hazaar ka. Par mere liye bahut hai."),
      C("00:13", "Manish Rathore, Aishbagh wala, kirana ki dukaan kholne ke liye maanga tha. Cheque diya tha 208863, Bank of India Aishbagh."),
      A("00:26", "Cheque pe date kya hai?"),
      C("00:28", "Iktees July. Unnees August ko Indian Bank Charbagh mein lagaya, baais ko bounce. Paisa nahi tha."),
      A("00:41", "Memo kab mila?"),
      C("00:43", "Chaubis ko. Sunday ke baad wala Monday tha."),
      A("00:50", "Theek. Unke pitaji ka naam, aur aapke?"),
      C("00:53", "Devi Prasad Rathore. Mere pitaji Jagannath Prasad. Hum Charbagh railway colony ke paas rehte hain."),
    ],
    ev: {
      "00:02": ["complainantName"],
      "00:05": ["amount"],
      "00:13": ["accusedName", "accusedAddress", "debtNature", "chequeNo", "draweeBank"],
      "00:28": ["chequeDate", "presentedDate", "payeeBank", "memoDate", "dishonourReason"],
      "00:43": ["memoReceivedDate"],
      "00:53": ["accusedFather", "complainantFather", "complainantAddress"],
    },
    docs: ["complaint"],
    hearings: [["2026-11-19", "Cognizance hearing"], ["2026-12-28", "Summons"]],
    meetingTitle: "Kamlesh Kumari · small loan",
    meetingWhen: "Recorded on Wispr Notetaker · 28 Aug, 11:00",
  },
  {
    id: "kaur",
    title: "Kaur vs Shagun Bridals",
    client: "Harpreet Kaur",
    clientHi: "हरप्रीत कौर",
    local: "ਹਰਪ੍ਰੀਤ ਕੌਰ ਜੀ",
    phone: "+91 98154 62307",
    lang: "pa-IN",
    aliases: ["harpreet", "kaur", "हरप्रीत", "कौर", "deepika", "sethi", "दीपिका", "सेठी", "shagun", "शगुन"],
    stage: "filed",
    filedOn: "2026-02-09",
    facts: {
      ...parties(
        ["हरप्रीत कौर, प्रोपराइटर कौर बुटीक", "स. जसवंत सिंह", "आलमबाग, लखनऊ"],
        ["मैसर्स शगुन ब्राइडल्स, द्वारा प्रोपराइटर दीपिका सेठी", "हरदीप सेठी", "पत्रकारपुरम, गोमती नगर, लखनऊ"],
        "लहंगों एवं ब्राइडल परिधानों की आपूर्ति का बकाया",
      ),
      ...cheque("670154", 395000, "2025-11-29", "इंडसइंड बैंक, शाखा गोमती नगर, लखनऊ", "पंजाब एंड सिंध बैंक, शाखा आलमबाग, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2025-12-23", "2025-12-26", "2025-12-27", "2026-01-09", "2026-01-14"),
      court: NI1,
    },
    docs: ["complaint", "affidavit"],
    hearings: [["2026-10-06", "Evidence"], ["2026-12-30", "Compromise"]],
    meetingTitle: "Harpreet Kaur · bridal wear",
    meetingWhen: "Imported in January",
  },
  {
    id: "dwivedi",
    title: "Dwivedi vs Soni",
    client: "Mukesh Chandra Dwivedi",
    clientHi: "मुकेश चंद्र द्विवेदी",
    phone: "+91 94151 48732",
    lang: "hi-IN",
    aliases: ["mukesh", "dwivedi", "मुकेश", "द्विवेदी", "ajay", "soni", "अजय", "सोनी"],
    stage: "filed",
    filedOn: "2025-07-14",
    facts: {
      ...parties(
        ["मुकेश चंद्र द्विवेदी", "रामाधार द्विवेदी", "राजाजीपुरम, लखनऊ"],
        ["अजय सोनी", "मदन लाल सोनी", "तालकटोरा, लखनऊ"],
        "भूमि क्रय अनुबंध निरस्त होने पर अग्रिम राशि की वापसी",
      ),
      ...cheque("155607", 4500000, "2025-04-26", "यूनियन बैंक ऑफ़ इंडिया, शाखा तालकटोरा, लखनऊ", "बैंक ऑफ़ बड़ौदा, शाखा राजाजीपुरम, लखनऊ", "आहर्ता द्वारा भुगतान रोका गया"),
      ...trail("2025-05-24", "2025-05-28", "2025-05-29", "2025-06-11", "2025-06-16"),
      court: NI2,
    },
    docs: ["complaint", "vakalatnama", "affidavit"],
    hearings: [["2026-11-24", "Cross-examination"], ["2027-01-04", "Statement of accused"]],
    meetingTitle: "Mukesh Dwivedi · land advance",
    meetingWhen: "Imported in June 2025",
  },
  {
    id: "das",
    title: "Das vs Agnihotri",
    client: "Moumita Das",
    clientHi: "मौमिता दास",
    local: "মৌমিতাদি",
    phone: "+91 98300 57194",
    lang: "bn-IN",
    aliases: ["moumita", "das", "मौमिता", "दास", "ritesh", "agnihotri", "रितेश", "अग्निहोत्री"],
    stage: "filed",
    filedOn: "2025-04-11",
    facts: {
      ...parties(
        ["मौमिता दास", "प्रबीर दास", "महानगर, लखनऊ"],
        ["मैसर्स रिवाज़ साड़ीज़, द्वारा प्रोपराइटर रितेश अग्निहोत्री", "सत्य प्रकाश अग्निहोत्री", "अलीगंज, लखनऊ"],
        "बंगाल हैंडलूम साड़ियों (तांत, जामदानी) की आपूर्ति का बकाया",
      ),
      ...cheque("398722", 145000, "2025-01-31", "बैंक ऑफ़ इंडिया, शाखा अलीगंज, लखनऊ", "यूको बैंक, शाखा महानगर, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2025-02-24", "2025-02-26", "2025-02-28", "2025-03-12", "2025-03-18"),
      court: NI3,
    },
    docs: ["complaint", "affidavit"],
    hearings: [["2026-09-08", "Statement of accused"], ["2026-11-06", "Hearing"], ["2027-01-05", "Arguments"]],
    updates: [["2026-11-06", "sent"]],
    meetingTitle: "Moumita Das · handloom sarees",
    meetingWhen: "Imported in March 2025",
  },
  {
    id: "lakeview",
    title: "Lakeview Events vs Singhal",
    client: "Neha Fernandes",
    clientHi: "नेहा फ़र्नांडिस",
    local: "Ms. Fernandes",
    phone: "+91 98398 64120",
    lang: "en-IN",
    aliases: ["neha", "fernandes", "नेहा", "फ़र्नांडिस", "lakeview", "लेकव्यू", "aditya", "singhal", "आदित्य", "सिंघल"],
    stage: "filed",
    filedOn: "2026-04-21",
    facts: {
      ...parties(
        ["लेकव्यू इवेंट्स, द्वारा प्रोपराइटर नेहा फ़र्नांडिस", "एंथनी फ़र्नांडिस", "विक्रमादित्य मार्ग, लखनऊ"],
        ["आदित्य राज सिंघल", "विनय सिंघल", "विपुल खंड, गोमती नगर, लखनऊ"],
        "विवाह समारोह की इवेंट प्रबंधन सेवाओं का बकाया भुगतान",
      ),
      ...cheque("801167", 880000, "2026-02-14", "ऐक्सिस बैंक, शाखा विपुल खंड, लखनऊ", "आईसीआईसीआई बैंक, शाखा हज़रतगंज, लखनऊ", "आहर्ता द्वारा भुगतान रोका गया"),
      ...trail("2026-03-04", "2026-03-07", "2026-03-09", "2026-03-21", "2026-03-26"),
      court: JM,
    },
    docs: ["complaint", "vakalatnama"],
    hearings: [["2026-10-16", "Appearance"], ["2027-01-08", "Evidence"]],
    updates: [["2026-10-16", "sent"]],
    meetingTitle: "Lakeview Events · wedding management dues",
    meetingWhen: "Imported in March",
  },
  {
    id: "nasreen",
    title: "Nasreen Bano vs Qureshi",
    client: "Nasreen Bano",
    clientHi: "नसरीन बानो",
    local: "نسرین صاحبہ",
    phone: "+91 99369 22785",
    lang: "ur-IN",
    aliases: ["nasreen", "bano", "नसरीन", "बानो", "shakeel", "qureshi", "शकील", "क़ुरैशी"],
    stage: "filed",
    filedOn: "2026-09-23",
    facts: {
      ...parties(
        ["नसरीन बानो", "अब्दुल हमीद", "हुसैनाबाद, लखनऊ"],
        ["शकील अहमद क़ुरैशी", "बशीर अहमद क़ुरैशी", "विक्टोरिया स्ट्रीट, चौक, लखनऊ"],
        "इत्र की दुकान में साझेदारी हेतु दी गई राशि की वापसी",
      ),
      ...cheque("474581", 260000, "2026-07-18", "सेंट्रल बैंक ऑफ़ इंडिया, शाखा चौक, लखनऊ", "भारतीय स्टेट बैंक, शाखा ठाकुरगंज, लखनऊ", "अपर्याप्त निधि"),
      ...trail("2026-08-05", "2026-08-08", "2026-08-10", "2026-08-24", "2026-08-28"),
      court: NI3,
    },
    docs: ["complaint"],
    hearings: [["2026-10-30", "Cognizance hearing"], ["2027-01-11", "Appearance"]],
    updates: [["2026-10-30", "sent"]],
    meetingTitle: "Nasreen Bano · attar shop partnership",
    meetingWhen: "Imported in August",
  },
  {
    id: "saini",
    title: "Saini vs Krishna Furniture",
    client: "Yogesh Kumar Saini",
    clientHi: "योगेश कुमार सैनी",
    phone: "+91 94505 70631",
    lang: "hi-IN",
    aliases: ["yogesh", "saini", "योगेश", "सैनी", "girish", "batra", "गिरीश", "बत्रा"],
    stage: "filed",
    filedOn: "2026-01-19",
    facts: {
      ...parties(
        ["योगेश कुमार सैनी", "हरी राम सैनी", "कल्याणपुर, लखनऊ"],
        ["मैसर्स कृष्णा फ़र्नीचर हाउस, द्वारा प्रोपराइटर गिरीश बत्रा", "प्रेम नाथ बत्रा", "इंदिरा नगर, लखनऊ"],
        "शीशम की लकड़ी की आपूर्ति का बकाया",
      ),
      ...cheque("523098", 470000, "2025-11-10", "बैंक ऑफ़ बड़ौदा, शाखा इंदिरा नगर, लखनऊ", "पंजाब नेशनल बैंक, शाखा कल्याणपुर, लखनऊ", "व्यवस्था से अधिक"),
      ...trail("2025-11-29", "2025-12-03", "2025-12-04", "2025-12-17", "2025-12-22"),
      court: NI1,
    },
    docs: ["complaint", "affidavit"],
    hearings: [["2026-11-27", "Compromise"], ["2027-01-13", "Evidence"]],
    updates: [["2026-11-27", "played"]],
    meetingTitle: "Yogesh Saini · timber supply",
    meetingWhen: "Imported in December 2025",
  },
];

/** The chamber's other matters, in diary order: notice, complaint, filed. */
export function chamberCases(): CaseFile[] {
  return [...NOTICE, ...COMPLAINT, ...FILED].map(build);
}
