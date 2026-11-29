import type { Advocate } from "./templates/base";
import type { CaseFile, Fact, Facts, FieldKey, TranscriptLine } from "./types";
import { FIELDS } from "./types";

export const DEFAULT_AS_OF = "2026-12-07";
export const COURT_HOLIDAYS = ["2026-12-25", "2027-01-26"];

export const ADVOCATE: Advocate = {
  name: "अंजलि मिश्रा",
  nameEn: "Adv. Anjali Mishra",
  enrolment: "UP/4512/2014",
  chamber: "चैम्बर संख्या 42, दीवानी न्यायालय परिसर, लखनऊ",
};

function emptyFacts(): Facts {
  return Object.fromEntries(FIELDS.map((f) => [f.key, { value: null }])) as Facts;
}

function facts(values: Partial<Record<FieldKey, Fact>>): Facts {
  return { ...emptyFacts(), ...values };
}

const f = (value: string, quote?: string, at?: string, confidence: "high" | "low" = "high"): Fact => ({
  value,
  confidence,
  evidence: quote ? { quote, at } : undefined,
});

export const GUPTA_TRANSCRIPT: TranscriptLine[] = [
  { at: "00:04", speaker: "Advocate", text: "Haan Gupta ji, baithiye. Bataiye kya hua?" },
  { at: "00:09", speaker: "Client", text: "Madam, Suresh Verma ne apne kapde ke business ke liye mujhse saadhe teen lakh udhaar liye the." },
  { at: "00:21", speaker: "Client", text: "Usne cheque diya tha, number 004517, das September ki date ka, Punjab National Bank Hazratganj ka." },
  { at: "00:34", speaker: "Advocate", text: "Aapne cheque bank mein kab lagaya?" },
  { at: "00:38", speaker: "Client", text: "Do October ko SBI Gomti Nagar mein jama kiya tha, wahin mera khata hai." },
  { at: "00:47", speaker: "Client", text: "Paanch October ko bounce ho gaya, funds insufficient likha tha. Bank ka memo mujhe saat October ko mila." },
  { at: "01:02", speaker: "Advocate", text: "Notice gaya tha uske baad?" },
  { at: "01:05", speaker: "Client", text: "Haan, aapke office se gaya tha… shayad 12 ko. Pakka yaad nahi." },
  { at: "01:14", speaker: "Advocate", text: "Verma ji kahan rehte hain? Unke pitaji ka naam?" },
  { at: "01:18", speaker: "Client", text: "Mahanagar, Lucknow. Pitaji ka naam Ram Prasad Verma." },
  { at: "01:29", speaker: "Advocate", text: "Aur aapke pitaji ka naam, pata?" },
  { at: "01:32", speaker: "Client", text: "Shri Om Prakash Gupta. Main Aminabad mein rehta hoon, Lucknow." },
  { at: "01:41", speaker: "Client", text: "Madam, ek paisa nahi lautaya ab tak. Phone bhi nahi uthata." },
];

/** What the meeting yields once imported: every value carries the line it came from. */
export const GUPTA_IMPORTED: Facts = facts({
  complainantName: f("रमेश गुप्ता", "Haan Gupta ji, baithiye.", "00:04"),
  complainantFather: f("ओम प्रकाश गुप्ता", "Shri Om Prakash Gupta.", "01:32"),
  complainantAddress: f("अमीनाबाद, लखनऊ", "Main Aminabad mein rehta hoon, Lucknow.", "01:32"),
  accusedName: f("सुरेश वर्मा", "Suresh Verma ne … udhaar liye the.", "00:09"),
  accusedFather: f("राम प्रसाद वर्मा", "Pitaji ka naam Ram Prasad Verma.", "01:18"),
  accusedAddress: f("महानगर, लखनऊ", "Mahanagar, Lucknow.", "01:18"),
  debtNature: f("अपने कपड़ा व्यवसाय की आवश्यकता", "apne kapde ke business ke liye", "00:09"),
  amount: f("350000", "mujhse saadhe teen lakh udhaar liye the", "00:09"),
  chequeNo: f("004517", "cheque diya tha, number 004517", "00:21"),
  chequeDate: f("2026-09-10", "das September ki date ka", "00:21"),
  draweeBank: f("पंजाब नेशनल बैंक, शाखा हज़रतगंज, लखनऊ", "Punjab National Bank Hazratganj ka", "00:21"),
  payeeBank: f("भारतीय स्टेट बैंक, शाखा गोमती नगर, लखनऊ", "SBI Gomti Nagar mein jama kiya tha", "00:38"),
  payeeDistrict: f("लखनऊ", "SBI Gomti Nagar", "00:38"),
  presentedDate: f("2026-10-02", "Do October ko … jama kiya tha", "00:38"),
  memoDate: f("2026-10-05", "Paanch October ko bounce ho gaya", "00:47"),
  dishonourReason: f("अपर्याप्त निधि", "funds insufficient likha tha", "00:47"),
  memoReceivedDate: f("2026-10-07", "memo mujhe saat October ko mila", "00:47"),
  noticeSentDate: f("2026-10-12", "shayad 12 ko. Pakka yaad nahi.", "01:05", "low"),
});

export function seedCases(): CaseFile[] {
  return [
    {
      id: "gupta",
      title: "Gupta vs Verma",
      clientName: "Ramesh Gupta",
      clientNameHi: "रमेश गुप्ता",
      clientPhone: "+91 98390 41207",
      clientLang: "hi-IN",
      aliases: ["gupta", "ramesh", "verma", "suresh", "गुप्ता", "रमेश", "वर्मा"],
      stage: "complaint",
      imported: false,
      facts: emptyFacts(),
      transcript: GUPTA_TRANSCRIPT,
      meetingTitle: "Ramesh Gupta · cheque bounce",
      meetingWhen: "Recorded on Wispr Notetaker · today, 10:12",
      docs: [],
      hearings: [],
      notes: [],
    },
    {
      id: "rsharma",
      title: "R. Sharma vs Yadav",
      clientName: "Rakesh Sharma",
      clientNameHi: "राकेश शर्मा",
      clientNameLocal: "রাকেশবাবু",
      clientPhone: "+91 94150 77312",
      clientLang: "bn-IN",
      aliases: ["rakesh", "sharma", "yadav", "राकेश", "शर्मा"],
      stage: "filed",
      filedOn: "2026-09-21",
      imported: true,
      facts: facts({
        complainantName: f("राकेश शर्मा"), complainantFather: f("दिनेश शर्मा"), complainantAddress: f("आलमबाग, लखनऊ"),
        accusedName: f("अमित यादव"), accusedFather: f("रामेश्वर यादव"), accusedAddress: f("इंदिरा नगर, लखनऊ"),
        debtNature: f("मकान की मरम्मत"), amount: f("180000"), chequeNo: f("118204"), chequeDate: f("2026-07-02"),
        draweeBank: f("बैंक ऑफ़ बड़ौदा, शाखा इंदिरा नगर, लखनऊ"), payeeBank: f("केनरा बैंक, शाखा आलमबाग, लखनऊ"),
        payeeDistrict: f("लखनऊ"), presentedDate: f("2026-07-20"), memoDate: f("2026-07-22"),
        memoReceivedDate: f("2026-07-23"), dishonourReason: f("अपर्याप्त निधि"),
        noticeSentDate: f("2026-08-05"), noticeServedDate: f("2026-08-08"),
        court: f("मुख्य न्यायिक मजिस्ट्रेट, लखनऊ"), courtDistrict: f("लखनऊ"),
      }),
      transcript: [],
      meetingTitle: "Rakesh Sharma · first meeting",
      meetingWhen: "Imported in August",
      docs: [{ kind: "complaint", createdAt: 1 }],
      hearings: [{ id: "h1", date: "2026-12-07", purpose: "Cognizance hearing", purposeHi: "संज्ञान पर सुनवाई", createdAt: 1 }],
      notes: [],
    },
    {
      id: "vsharma",
      title: "V. Sharma vs Pooja Traders",
      clientName: "Vinod Sharma",
      clientNameHi: "विनोद शर्मा",
      clientPhone: "+91 99355 20984",
      clientLang: "hi-IN",
      aliases: ["vinod", "sharma", "pooja", "traders", "विनोद", "शर्मा", "पूजा"],
      stage: "notice",
      imported: true,
      facts: facts({
        complainantName: f("विनोद शर्मा"), complainantFather: f("हरीश चंद्र शर्मा"), complainantAddress: f("चौक, लखनऊ"),
        accusedName: f("पूजा ट्रेडर्स, द्वारा प्रोपराइटर मनोज अग्रवाल"), accusedFather: f("सुरेंद्र अग्रवाल"),
        accusedAddress: f("नाका हिंडोला, लखनऊ"),
        debtNature: f("माल की आपूर्ति के बकाया भुगतान"), amount: f("92500"), chequeNo: f("552031"),
        chequeDate: f("2026-10-30"), draweeBank: f("एचडीएफ़सी बैंक, शाखा नाका, लखनऊ"),
        payeeBank: f("पंजाब नेशनल बैंक, शाखा चौक, लखनऊ"), payeeDistrict: f("लखनऊ"),
        presentedDate: f("2026-11-16"), memoDate: f("2026-11-18"), memoReceivedDate: f("2026-11-20"),
        dishonourReason: f("आहर्ता द्वारा भुगतान रोका गया"),
      }),
      transcript: [],
      meetingTitle: "Vinod Sharma · supplier dues",
      meetingWhen: "Imported last week",
      docs: [],
      hearings: [],
      notes: [],
    },
  ];
}
