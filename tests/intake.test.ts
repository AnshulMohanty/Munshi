import { describe, expect, it } from "vitest";
import { extractCase } from "@/lib/intake/extract";
import { parseSegments, parseTranscript } from "@/lib/intake/parse-transcript";
import { GUPTA_IMPORTED, GUPTA_TRANSCRIPT } from "@/lib/seed";
import type { FieldKey } from "@/lib/types";

const asOf = "2026-12-07";

/* ------------------------------------------------------------- fixtures */

/** Fully in Devanagari, "[mm:ss] Name: text" export */
const HINDI_RAW = `[00:03] अधिवक्ता: नमस्ते शर्मा जी, बैठिए। बताइए क्या हुआ?
[00:07] मुवक्किल: मेरा नाम विनोद शर्मा है। मनोज अग्रवाल ने अपने मकान की मरम्मत के लिए मुझसे दो लाख रुपये उधार लिए थे।
[00:20] मुवक्किल: उसने 15 जुलाई का चेक दिया था, चेक नंबर 118204, बैंक ऑफ़ बड़ौदा इंदिरा नगर का।
[00:33] अधिवक्ता: चेक बैंक में कब लगाया?
[00:36] मुवक्किल: 20 जुलाई को केनरा बैंक आलमबाग में जमा किया, वहीं मेरा खाता है।
[00:45] मुवक्किल: 22 जुलाई को चेक वापस आ गया, अपर्याप्त निधि लिखा था। मेमो मुझे 23 जुलाई को मिला।
[01:00] अधिवक्ता: नोटिस कब भेजा था?
[01:03] मुवक्किल: नोटिस पाँच अगस्त को भेजा था और आठ अगस्त को तामील हो गया।
[01:15] अधिवक्ता: अग्रवाल जी कहाँ रहते हैं? उनके पिताजी का नाम?
[01:19] मुवक्किल: इंदिरा नगर, लखनऊ। पिताजी का नाम सुरेंद्र अग्रवाल।
[01:30] मुवक्किल: मेरे पिताजी का नाम हरीश चंद्र शर्मा है। मैं चौक, लखनऊ में रहता हूँ।
[01:42] अधिवक्ता: ठीक है, मुकदमा मुख्य न्यायिक मजिस्ट्रेट लखनऊ की अदालत में दायर करेंगे।`;

/** English-heavy business client, WebVTT export with voice tags */
const ENGLISH_VTT = `WEBVTT

00:00:02.000 --> 00:00:06.500
<v Anjali Mishra>Good morning Mr. Arora, please have a seat. Tell me what happened.</v>

00:00:07.000 --> 00:00:20.000
<v Rohit Arora>Good morning ma'am. I run a garments wholesale business in Aminabad. My buyer Deepak Khanna owed me money for goods supplied over the last year.</v>

00:00:22.000 --> 00:00:34.000
<v Rohit Arora>He issued a cheque for Rs. 4,75,000, cheque number 220145, dated 5th August 2026, drawn on ICICI Bank, Hazratganj branch.</v>

00:00:35.000 --> 00:00:37.000
<v Anjali Mishra>When did you deposit it?</v>

00:00:38.000 --> 00:00:46.000
<v Rohit Arora>I deposited it on 12th August in my HDFC Bank account at the Gomti Nagar branch, Lucknow.</v>

00:00:47.000 --> 00:00:57.000
<v Rohit Arora>It bounced on 14th August, the memo said payment stopped by drawer. I got the return memo on 18th August.</v>

00:00:58.000 --> 00:01:00.000
<v Anjali Mishra>And the legal notice?</v>

00:01:01.000 --> 00:01:11.000
<v Rohit Arora>We sent the notice on 2nd September by speed post. I think it was served on 6th September, I'm not sure.</v>

00:01:12.000 --> 00:01:14.000
<v Anjali Mishra>What is his father's name and address?</v>

00:01:15.000 --> 00:01:24.000
<v Rohit Arora>His father is Vijay Khanna. They live in Indira Nagar, Lucknow.</v>

00:01:25.000 --> 00:01:27.000
<v Anjali Mishra>And your father's name?</v>

00:01:28.000 --> 00:01:36.000
<v Rohit Arora>My father is Mr. Sunil Arora. I live in Aliganj, Lucknow.</v>

00:01:37.000 --> 00:01:41.000
<v Anjali Mishra>We will file before the CJM Lucknow.</v>
`;

/** Hinglish with self-corrections, "Name: text" with no times */
const CORRECTION_RAW = `Advocate: Aaiye Tiwari ji, baithiye.
Client: Namaste madam. Mera naam Rajesh Tiwari hai. Mere padosi Amit Yadav ne beti ki shaadi ke liye mujhse teen lakh… nahi, sorry, teen lakh pachaas hazaar udhaar liye the.
Client: Unhone HDFC Bank Aliganj ka cheque diya tha, cheque number 552031, 30 October ka.
Advocate: Bank mein kab lagaya?
Client: 15 tarikh… nahi 16 November ko maine Canara Bank Alambagh mein jama kiya, wahin mera khata hai.
Client: 18 November ko cheque bounce ho gaya, payment stopped likha tha. Memo 20 ko mila.
Advocate: Notice?
Client: Abhi tak notice nahi bheja.
Client: Ek minute madam, cheque number galat bataya, 552031 nahi, 552013 hai.`;

const val = (r: ReturnType<typeof extractCase>, k: FieldKey) => r.facts[k]?.value ?? null;

/* ---------------------------------------------------------------- Gupta */

describe("extractCase · Gupta meeting (gold standard)", () => {
  const r = extractCase(GUPTA_TRANSCRIPT, { asOf, meetingTitle: "Ramesh Gupta · cheque bounce" });

  const SAME: FieldKey[] = [
    "amount", "chequeNo", "chequeDate", "presentedDate", "memoDate", "memoReceivedDate", "noticeSentDate",
    "dishonourReason", "complainantName", "accusedName", "complainantFather", "accusedFather",
    "complainantAddress", "accusedAddress", "debtNature", "draweeBank", "payeeBank", "payeeDistrict",
  ];
  it.each(SAME)("%s matches the imported case card", (k) => {
    expect(val(r, k)).toBe(GUPTA_IMPORTED[k].value);
  });

  it("flags the notice date as unsure, the rest as certain", () => {
    expect(r.facts.noticeSentDate?.confidence).toBe("low");
    expect(r.facts.noticeSentDate?.evidence?.quote).toBe("shayad 12 ko. Pakka yaad nahi.");
    expect(r.facts.noticeSentDate?.evidence?.at).toBe("01:05");
    for (const k of ["amount", "chequeNo", "chequeDate", "presentedDate", "memoDate", "accusedName"] as FieldKey[]) {
      expect(r.facts[k]?.confidence, k).toBe("high");
    }
  });

  it("keeps the line each fact came from", () => {
    expect(r.facts.chequeNo?.evidence).toEqual({ quote: "Usne cheque diya tha, number 004517", at: "00:21" });
    expect(r.facts.debtNature?.evidence?.quote).toBe("apne kapde ke business ke liye");
    expect(r.facts.chequeDate?.evidence?.quote).toBe("das September ki date ka");
    expect(r.facts.memoReceivedDate?.evidence?.at).toBe("00:47");
    expect(r.facts.dishonourReason?.evidence?.quote).toBe("funds insufficient likha tha.");
    expect(r.facts.complainantFather?.evidence?.at).toBe("01:32");
    for (const f of Object.values(r.facts)) {
      expect(GUPTA_TRANSCRIPT.some((l) => l.text.includes(f!.evidence!.quote.replace(/^…|…$/g, "").split(" … ")[0]))).toBe(true);
    }
  });

  it("names the case and the client", () => {
    expect(r.title).toBe("Gupta vs Verma");
    expect(r.clientName).toBe("Ramesh Gupta");
    expect(r.clientNameHi).toBe("रमेश गुप्ता");
    expect(r.accusedNameHi).toBe("सुरेश वर्मा");
    expect(r.aliases).toEqual(expect.arrayContaining(["gupta", "ramesh", "verma", "suresh", "गुप्ता", "रमेश", "वर्मा"]));
    expect(r.lang).toBe("hi");
  });

  it("lists what is still missing and summarises the rest", () => {
    expect(r.missing).toEqual(expect.arrayContaining(["noticeServedDate", "court", "courtDistrict"]));
    expect(r.missing).not.toContain("amount");
    expect(r.summary).toContain("₹3,50,000");
    expect(r.summary).toContain("004517");
    expect(r.summary).toContain("Punjab National Bank");
    expect(r.summary).toContain("notice served");
  });

  it("without a meeting title, keeps the surname it heard and marks it unsure", () => {
    const bare = extractCase(GUPTA_TRANSCRIPT, { asOf });
    expect(val(bare, "complainantName")).toBe("गुप्ता");
    expect(bare.facts.complainantName?.confidence).toBe("low");
    expect(bare.title).toBe("Gupta vs Verma");
    expect(val(bare, "accusedName")).toBe("सुरेश वर्मा");
  });
});

/* -------------------------------------------------------- Devanagari */

describe("extractCase · Devanagari Hindi meeting", () => {
  const lines = parseTranscript(HINDI_RAW);
  const r = extractCase(lines, { asOf });

  it("parses the export", () => {
    expect(lines).toHaveLength(12);
    expect(lines[1]).toMatchObject({ at: "00:07", speaker: "मुवक्किल" });
  });

  it.each([
    ["complainantName", "विनोद शर्मा"],
    ["complainantFather", "हरीश चंद्र शर्मा"],
    ["complainantAddress", "चौक, लखनऊ"],
    ["accusedName", "मनोज अग्रवाल"],
    ["accusedFather", "सुरेंद्र अग्रवाल"],
    ["accusedAddress", "इंदिरा नगर, लखनऊ"],
    ["debtNature", "मकान की मरम्मत"],
    ["amount", "200000"],
    ["chequeNo", "118204"],
    ["chequeDate", "2026-07-15"],
    ["draweeBank", "बैंक ऑफ़ बड़ौदा, शाखा इंदिरा नगर, लखनऊ"],
    ["payeeBank", "केनरा बैंक, शाखा आलमबाग, लखनऊ"],
    ["payeeDistrict", "लखनऊ"],
    ["presentedDate", "2026-07-20"],
    ["memoDate", "2026-07-22"],
    ["dishonourReason", "अपर्याप्त निधि"],
    ["memoReceivedDate", "2026-07-23"],
    ["noticeSentDate", "2026-08-05"],
    ["noticeServedDate", "2026-08-08"],
    ["court", "मुख्य न्यायिक मजिस्ट्रेट, लखनऊ"],
    ["courtDistrict", "लखनऊ"],
  ] as [FieldKey, string][])("%s = %s", (k, v) => {
    expect(val(r, k)).toBe(v);
  });

  it("fills the whole card and names the case", () => {
    expect(r.missing).toEqual([]);
    expect(r.title).toBe("Sharma vs Agarwal");
    expect(r.clientName).toBe("Vinod Sharma");
    expect(r.lang).toBe("hi");
  });
});

/* ---------------------------------------------------------- English */

describe("extractCase · English-heavy business client", () => {
  const lines = parseTranscript(ENGLISH_VTT);
  const r = extractCase(lines, { asOf });

  it("parses voice tags as speakers", () => {
    expect(lines[0]).toMatchObject({ at: "00:02", speaker: "Anjali Mishra" });
    expect(lines.filter((l) => l.speaker === "Rohit Arora")).toHaveLength(7);
  });

  it.each([
    ["complainantName", "रोहित अरोड़ा"],
    ["complainantFather", "सुनील अरोड़ा"],
    ["complainantAddress", "अलीगंज, लखनऊ"],
    ["accusedName", "दीपक खन्ना"],
    ["accusedFather", "विजय खन्ना"],
    ["accusedAddress", "इंदिरा नगर, लखनऊ"],
    ["debtNature", "माल की आपूर्ति के बकाया भुगतान"],
    ["amount", "475000"],
    ["chequeNo", "220145"],
    ["chequeDate", "2026-08-05"],
    ["draweeBank", "आईसीआईसीआई बैंक, शाखा हज़रतगंज, लखनऊ"],
    ["payeeBank", "एचडीएफ़सी बैंक, शाखा गोमती नगर, लखनऊ"],
    ["payeeDistrict", "लखनऊ"],
    ["presentedDate", "2026-08-12"],
    ["memoDate", "2026-08-14"],
    ["dishonourReason", "आहर्ता द्वारा भुगतान रोका गया"],
    ["memoReceivedDate", "2026-08-18"],
    ["noticeSentDate", "2026-09-02"],
    ["noticeServedDate", "2026-09-06"],
    ["court", "मुख्य न्यायिक मजिस्ट्रेट, लखनऊ"],
  ] as [FieldKey, string][])("%s = %s", (k, v) => {
    expect(val(r, k)).toBe(v);
  });

  it("hedges only the sentence that hedges", () => {
    expect(r.facts.noticeServedDate?.confidence).toBe("low");
    expect(r.facts.noticeSentDate?.confidence).toBe("high");
  });

  it("knows the client from the speaker label", () => {
    expect(r.clientName).toBe("Rohit Arora");
    expect(r.title).toBe("Arora vs Khanna");
    expect(r.lang).toBe("en");
  });
});

/* ------------------------------------------------------- corrections */

describe("extractCase · self-corrections", () => {
  const lines = parseTranscript(CORRECTION_RAW);
  const r = extractCase(lines, { asOf });

  it("synthesises times 6 s apart", () => {
    expect(lines.map((l) => l.at).slice(0, 3)).toEqual(["00:00", "00:06", "00:12"]);
  });

  it("15 tarikh… nahi 16: the corrected day wins, the first is kept as prev", () => {
    expect(val(r, "presentedDate")).toBe("2026-11-16");
    expect(r.facts.presentedDate?.prev).toBe("2026-11-15");
  });

  it("teen lakh… nahi, teen lakh pachaas hazaar", () => {
    expect(val(r, "amount")).toBe("350000");
    expect(r.facts.amount?.prev).toBe("300000");
  });

  it("a cheque number corrected later in the meeting", () => {
    expect(val(r, "chequeNo")).toBe("552013");
    expect(r.facts.chequeNo?.prev).toBe("552031");
  });

  it.each([
    ["complainantName", "राजेश तिवारी"],
    ["accusedName", "अमित यादव"],
    ["debtNature", "अपनी पुत्री के विवाह की आवश्यकता"],
    ["chequeDate", "2026-10-30"],
    ["draweeBank", "एचडीएफ़सी बैंक, शाखा अलीगंज, लखनऊ"],
    ["payeeBank", "केनरा बैंक, शाखा आलमबाग, लखनऊ"],
    ["memoDate", "2026-11-18"],
    ["memoReceivedDate", "2026-11-20"],
    ["dishonourReason", "आहर्ता द्वारा भुगतान रोका गया"],
  ] as [FieldKey, string][])("%s = %s", (k, v) => {
    expect(val(r, k)).toBe(v);
  });

  it("does not invent a notice date", () => {
    expect(r.missing).toContain("noticeSentDate");
    expect(r.title).toBe("Tiwari vs Yadav");
  });

  it("the same field corrected across lines keeps the earlier value as prev", () => {
    const later = extractCase(
      [
        { at: "00:01", speaker: "Client", text: "Suresh Verma ne 2 lakh udhaar liye, cheque 10 September ka tha." },
        { at: "00:09", speaker: "Client", text: "Maaf kijiye, cheque 12 September ka tha." },
      ],
      { asOf },
    );
    expect(val(later, "chequeDate")).toBe("2026-09-12");
    expect(later.facts.chequeDate?.prev).toBe("2026-09-10");
    expect(later.facts.chequeDate?.evidence?.at).toBe("00:09");
  });
});

/* ------------------------------------------------- export formats */

describe("extractCase · the Gupta meeting in poorer exports", () => {
  const SAME: FieldKey[] = (Object.keys(GUPTA_IMPORTED) as FieldKey[]).filter((k) => GUPTA_IMPORTED[k].value && k !== "complainantName");
  const variants: Record<string, string> = {
    "plain paragraphs": GUPTA_TRANSCRIPT.map((l) => l.text).join(" "),
    "Speaker 1 / Speaker 2": GUPTA_TRANSCRIPT.map((l) => `${l.speaker === "Advocate" ? "Speaker 1" : "Speaker 2"}: ${l.text}`).join("\n"),
    "real names as speakers": GUPTA_TRANSCRIPT.map((l) => `[${l.at}] ${l.speaker === "Advocate" ? "Anjali Mishra" : "Ramesh Gupta"}: ${l.text}`).join("\n"),
    "all lowercase": GUPTA_TRANSCRIPT.map((l) => `${l.speaker}: ${l.text.toLowerCase()}`).join("\n"),
  };
  it.each(Object.entries(variants))("%s", (_, raw) => {
    const r = extractCase(parseTranscript(raw), { asOf });
    for (const k of SAME) expect(val(r, k), k).toBe(GUPTA_IMPORTED[k].value);
    expect(r.title).toBe("Gupta vs Verma");
  });

  it("a client speaker label with a real name gives the full name", () => {
    const r = extractCase(parseTranscript(variants["real names as speakers"]), { asOf });
    expect(val(r, "complainantName")).toBe("रमेश गुप्ता");
  });

  it("gives the same answer every time", () => {
    const a = extractCase(GUPTA_TRANSCRIPT, { asOf });
    extractCase(parseTranscript(HINDI_RAW), { asOf });
    extractCase(parseTranscript(ENGLISH_VTT), { asOf });
    expect(extractCase(GUPTA_TRANSCRIPT, { asOf })).toEqual(a);
  });
});

/* ------------------------------------------------------- odds and ends */

const one = (text: string, speaker = "Client") => extractCase([{ at: "00:01", speaker, text }], { asOf });
const two = (a: [string, string], b: [string, string]) =>
  extractCase(
    [
      { at: "00:01", speaker: a[0], text: a[1] },
      { at: "00:05", speaker: b[0], text: b[1] },
    ],
    { asOf },
  );

describe("extractCase · individual patterns", () => {
  it("accused named outright", () => {
    expect(val(one("Accused ka naam Mahesh Pandey hai, usne 2 lakh liye."), "accusedName")).toBe("महेश पांडेय");
    expect(val(one("Mere dost Anil Saxena ne 1,20,000 rupaye udhaar liye."), "accusedName")).toBe("अनिल सक्सेना");
  });

  it("fathers: S/o, ke bete, and a bare answer", () => {
    const debt: [string, string] = ["Client", "Suresh Verma ne 2 lakh udhaar liye."];
    expect(val(two(debt, ["Client", "Suresh Verma S/o Ram Prasad Verma, Mahanagar ka rehne wala."]), "accusedFather")).toBe("राम प्रसाद वर्मा");
    expect(val(two(debt, ["Client", "Suresh, Ram Prasad Verma ke bete hain."]), "accusedFather")).toBe("राम प्रसाद वर्मा");
  });

  it("addresses: rehte hain X, X mein rehta hoon, I live in X", () => {
    const debt: [string, string] = ["Client", "Suresh Verma ne 2 lakh udhaar liye."];
    expect(val(two(debt, ["Client", "Verma ji rehte hain Mahanagar mein."]), "accusedAddress")).toBe("महानगर, लखनऊ");
    expect(val(one("Main Aliganj mein rehta hoon."), "complainantAddress")).toBe("अलीगंज, लखनऊ");
    expect(val(one("I live at 45, Civil Lines, Kanpur."), "complainantAddress")).toBe("45, सिविल लाइंस, कानपुर");
  });

  it("answers to a question take their meaning from it", () => {
    expect(val(two(["Advocate", "Unka poora naam kya hai?"], ["Client", "Suresh Kumar Verma."]), "accusedName")).toBe("सुरेश कुमार वर्मा");
    expect(val(two(["Advocate", "Cheque number?"], ["Client", "004517."]), "chequeNo")).toBe("004517");
    expect(val(two(["Advocate", "Kitne paise diye the?"], ["Client", "Saadhe teen lakh."]), "amount")).toBe("350000");
  });

  it("banks: whose cheque, whose account", () => {
    expect(val(one("PNB ka cheque tha, number 123456."), "draweeBank")).toBe("पंजाब नेशनल बैंक");
    const r = one("Mera khata Union Bank Aliganj mein hai, wahin jama kiya.");
    expect(val(r, "payeeBank")).toBe("यूनियन बैंक ऑफ़ इंडिया, शाखा अलीगंज, लखनऊ");
    expect(val(r, "payeeDistrict")).toBe("लखनऊ");
    expect(val(one("Unhone SBI Kanpur ka cheque diya jo 3 November ko bounce ho gaya."), "draweeBank")).toBe("भारतीय स्टेट बैंक, कानपुर");
  });

  it("hedges in Hinglish, English and Hindi", () => {
    expect(one("Lagbhag 2 lakh diye the.").facts.amount?.confidence).toBe("low");
    expect(one("Maybe 5 October ko bounce hua.").facts.memoDate?.confidence).toBe("low");
    expect(one("नोटिस शायद 12 अक्टूबर को भेजा था।").facts.noticeSentDate).toMatchObject({ value: "2026-10-12", confidence: "low" });
    expect(one("नोटिस 12 अक्टूबर को भेजा था, पक्का नहीं।").facts.noticeSentDate?.confidence).toBe("low");
  });

  it("relative dates resolve against asOf and are marked unsure", () => {
    expect(one("Notice kal bheja.").facts.noticeSentDate).toMatchObject({ value: "2026-12-06", confidence: "low" });
  });

  it("return reasons", () => {
    expect(val(one("Signature mismatch likha tha."), "dishonourReason")).toBe("हस्ताक्षर भिन्न");
    expect(val(one("Bank ne account closed likh ke wapas kiya."), "dishonourReason")).toBe("खाता बंद");
    expect(val(one("Memo pe exceeds arrangement likha hai."), "dishonourReason")).toBe("व्यवस्था से अधिक");
  });

  it("debt nature", () => {
    expect(val(one("Unhone ilaaj ke liye 1 lakh liye the."), "debtNature")).toBe("इलाज की आवश्यकता");
    expect(val(one("Unhone makaan banwane ke liye 4 lakh liye the."), "debtNature")).toBe("मकान निर्माण की आवश्यकता");
    expect(val(one("Verma ne business ke liye 2 lakh liye."), "debtNature")).toBe("अपने व्यवसाय की आवश्यकता");
    const supply = one("Unka maal ki supply ka 92,500 bakaya tha.");
    expect(val(supply, "debtNature")).toBe("माल की आपूर्ति के बकाया भुगतान");
    expect(val(supply, "amount")).toBe("92500");
  });

  it("a greeting that names the accused is not taken for the client", () => {
    const r = extractCase(
      [
        { at: "00:01", speaker: "Advocate", text: "Haan, Verma ji ka kya hua?" },
        { at: "00:04", speaker: "Client", text: "Suresh Verma ne 2 lakh udhaar liye, wapas nahi kiye." },
        { at: "00:09", speaker: "Advocate", text: "Theek hai Gupta ji, cheque laaiye." },
      ],
      { asOf },
    );
    expect(val(r, "accusedName")).toBe("सुरेश वर्मा");
    expect(val(r, "complainantName")).toBe("गुप्ता");
  });

  it("cheque number read out digit by digit", () => {
    expect(val(one("Cheque number zero zero four five one seven."), "chequeNo")).toBe("004517");
  });

  it("an account number is not a cheque number", () => {
    expect(val(one("Mera account number 1234567890 hai, cheque wahin jama hua."), "chequeNo")).toBeNull();
  });

  it("numeric dates and two dates in one sentence", () => {
    const r = one("Cheque ki date 10/09/2026 hai, aur notice 14 October ko serve hua.");
    expect(val(r, "chequeDate")).toBe("2026-09-10");
    expect(val(r, "noticeServedDate")).toBe("2026-10-14");
  });
});

describe("extractCase · details", () => {

  it("reads amounts written as figures", () => {
    const r = extractCase([{ at: "00:01", speaker: "Client", text: "Verma ne ₹3,50,000 ka cheque diya tha." }], { asOf });
    expect(val(r, "amount")).toBe("350000");
    const r2 = extractCase([{ at: "00:01", speaker: "Client", text: "Amount 350000 rupaye tha." }], { asOf });
    expect(val(r2, "amount")).toBe("350000");
  });

  it("does not read a cheque number or a phone number as the amount", () => {
    const r = extractCase([{ at: "00:01", speaker: "Client", text: "Cheque number 004517 hai, mera phone 9839041207." }], { asOf });
    expect(val(r, "amount")).toBeNull();
    expect(val(r, "chequeNo")).toBe("004517");
  });

  it("an advocate's question does not override what the client said", () => {
    const r = extractCase(
      [
        { at: "00:01", speaker: "Advocate", text: "Bataiye?" },
        { at: "00:03", speaker: "Client", text: "Cheque 10 September ka tha." },
        { at: "00:08", speaker: "Advocate", text: "Cheque 12 September ka tha na?" },
        { at: "00:11", speaker: "Client", text: "Ek paisa nahi diya." },
      ],
      { asOf },
    );
    expect(val(r, "chequeDate")).toBe("2026-09-10");
  });

  it("finds the court from the advocate's line", () => {
    const r = extractCase([{ at: "00:01", speaker: "Advocate", text: "Hum ACJM Kanpur ke yahan complaint file karenge." }], { asOf });
    expect(val(r, "court")).toBe("अपर मुख्य न्यायिक मजिस्ट्रेट, कानपुर");
    expect(val(r, "courtDistrict")).toBe("कानपुर");
  });

  it("handles an empty transcript", () => {
    const r = extractCase([], { asOf });
    expect(r.facts).toEqual({});
    expect(r.missing).toHaveLength(21);
    expect(r.title).toBe("");
  });
});

/* ------------------------------------------------------ parseTranscript */

describe("parseTranscript", () => {
  it("WebVTT with voice tags and with Name: prefixes", () => {
    const vtt = `WEBVTT

1
00:00:04.000 --> 00:00:08.000
<v Advocate>Haan Gupta ji, baithiye.</v>

2
00:00:09.500 --> 00:00:20.000
Client: Madam, Suresh Verma ne udhaar liya tha.
`;
    expect(parseTranscript(vtt)).toEqual([
      { at: "00:04", speaker: "Advocate", text: "Haan Gupta ji, baithiye." },
      { at: "00:09", speaker: "Client", text: "Madam, Suresh Verma ne udhaar liya tha." },
    ]);
  });

  it("SRT", () => {
    const srt = `1
00:00:04,000 --> 00:00:08,000
Advocate: Haan Gupta ji, baithiye.

2
01:02:03,250 --> 01:02:09,000
Client: Ek paisa nahi lautaya.
`;
    expect(parseTranscript(srt)).toEqual([
      { at: "00:04", speaker: "Advocate", text: "Haan Gupta ji, baithiye." },
      { at: "1:02:03", speaker: "Client", text: "Ek paisa nahi lautaya." },
    ]);
  });

  it("[mm:ss] Name: text, with continuation lines", () => {
    const raw = `[00:04] Advocate: Haan Gupta ji, baithiye.
[00:09] Client: Madam, Suresh Verma ne
apne business ke liye udhaar liya.`;
    expect(parseTranscript(raw)).toEqual([
      { at: "00:04", speaker: "Advocate", text: "Haan Gupta ji, baithiye." },
      { at: "00:09", speaker: "Client", text: "Madam, Suresh Verma ne apne business ke liye udhaar liya." },
    ]);
  });

  it("mm:ss Name: text", () => {
    expect(parseTranscript("00:04 Anjali Mishra: Good morning.\n00:12 Rohit Arora: Morning ma'am.")).toEqual([
      { at: "00:04", speaker: "Anjali Mishra", text: "Good morning." },
      { at: "00:12", speaker: "Rohit Arora", text: "Morning ma'am." },
    ]);
  });

  it("Name (mm:ss): text, and a Name (mm:ss) header over its text", () => {
    const raw = `Advocate (00:04): Haan Gupta ji, baithiye.
Ramesh Gupta (1:05:09)
Madam, Suresh Verma ne udhaar liya tha.`;
    expect(parseTranscript(raw)).toEqual([
      { at: "00:04", speaker: "Advocate", text: "Haan Gupta ji, baithiye." },
      { at: "1:05:09", speaker: "Ramesh Gupta", text: "Madam, Suresh Verma ne udhaar liya tha." },
    ]);
  });

  it("Name: text without times gets times 6 s apart", () => {
    const out = parseTranscript("Advocate: Bataiye.\nClient: Cheque bounce ho gaya.\nअधिवक्ता: कब?");
    expect(out.map((l) => [l.at, l.speaker])).toEqual([
      ["00:00", "Advocate"],
      ["00:06", "Client"],
      ["00:12", "अधिवक्ता"],
    ]);
  });

  it("plain paragraphs become sentences from Speaker", () => {
    const out = parseTranscript(
      "Suresh Verma ne Rs. 3,50,000 udhaar liye the. Cheque bounce ho gaya!\n\nNotice shayad 12 ko gaya… pakka yaad nahi.",
    );
    expect(out.map((l) => l.text)).toEqual([
      "Suresh Verma ne Rs. 3,50,000 udhaar liye the.",
      "Cheque bounce ho gaya!",
      "Notice shayad 12 ko gaya… pakka yaad nahi.",
    ]);
    expect(out.every((l) => l.speaker === "Speaker")).toBe(true);
    expect(out.map((l) => l.at)).toEqual(["00:00", "00:06", "00:12"]);
  });

  it("JSON segments with seconds, and merges same-speaker fragments under 2 s apart", () => {
    const json = JSON.stringify([
      { speaker: "Advocate", text: "Haan Gupta ji,", start: 4 },
      { speaker: "Advocate", text: "baithiye.", start: 5.2 },
      { speaker: "Client", text: "Madam, cheque bounce ho gaya.", start: 9 },
      { speaker: "Client", text: "Paanch October ko.", start: 15 },
    ]);
    expect(parseTranscript(json)).toEqual([
      { at: "00:04", speaker: "Advocate", text: "Haan Gupta ji, baithiye." },
      { at: "00:09", speaker: "Client", text: "Madam, cheque bounce ho gaya." },
      { at: "00:15", speaker: "Client", text: "Paanch October ko." },
    ]);
  });

  it("JSON with alternative keys, milliseconds and hh:mm:ss strings", () => {
    expect(
      parseSegments([
        { participant: "Ramesh", content: "Namaste.", startTime: 64000 },
        { name: "Anjali", transcript: "Bataiye.", startTime: 3725000 },
      ]),
    ).toEqual([
      { at: "01:04", speaker: "Ramesh", text: "Namaste." },
      { at: "1:02:05", speaker: "Anjali", text: "Bataiye." },
    ]);
    expect(
      parseSegments([
        { speaker_name: "A", words: [{ word: "cheque" }, { word: "bounce" }, { word: "hua." }], timestamp: "00:01:30.5" },
        { speaker: { name: "B" }, text: "Kab?", start_time: "1:00:00" },
      ]),
    ).toEqual([
      { at: "01:30", speaker: "A", text: "cheque bounce hua." },
      { at: "1:00:00", speaker: "B", text: "Kab?" },
    ]);
  });

  it("whole seconds far apart stay seconds; ms only by key name or size", () => {
    // a long monologue: segments 5 minutes apart are still seconds
    expect(
      parseSegments([
        { speaker: "Client", text: "Pehli baat.", start: 0 },
        { speaker: "Client", text: "Doosri baat.", start: 300 },
        { speaker: "Client", text: "Teesri baat.", start: 600 },
        { speaker: "Client", text: "Chauthi baat.", start: 900 },
      ]).map((l) => l.at),
    ).toEqual(["00:00", "05:00", "10:00", "15:00"]);
    // the key says milliseconds
    expect(parseSegments([{ speaker: "A", text: "x", startMs: 4000 }, { speaker: "B", text: "y", startMs: 9000 }]).map((l) => l.at)).toEqual(["00:04", "00:09"]);
    expect(parseSegments([{ speaker: "A", text: "x", offset_ms: 65000 }]).map((l) => l.at)).toEqual(["01:05"]);
    // too large to be seconds
    expect(parseSegments([{ speaker: "A", text: "x", start: 40000 }]).map((l) => l.at)).toEqual(["00:40"]);
  });

  it("JSON wrapped in an object", () => {
    const json = JSON.stringify({ title: "Meeting", segments: [{ speaker: "Client", text: "Namaste.", start: 2 }] });
    expect(parseTranscript(json)).toEqual([{ at: "00:02", speaker: "Client", text: "Namaste." }]);
  });

  it("feeds the Gupta transcript round-trip", () => {
    const raw = GUPTA_TRANSCRIPT.map((l) => `[${l.at}] ${l.speaker}: ${l.text}`).join("\n");
    expect(parseTranscript(raw)).toEqual(GUPTA_TRANSCRIPT);
  });

  it("returns nothing for empty input", () => {
    expect(parseTranscript("   \n ")).toEqual([]);
  });
});
