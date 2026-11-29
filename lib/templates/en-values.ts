/**
 * Case-card values are stored in Devanagari. English court documents need them in
 * Latin script: a glossary covers courts, banks, return reasons, debt natures and
 * Lucknow / UP place names; anything else is transliterated.
 */
import { toRoman } from "@/lib/i18n/translit";
import type { FieldKey } from "../types";

const DEVA = /[ऀ-ॿ]/;

export function hasDevanagari(s: string): boolean {
  return DEVA.test(s);
}

/** Folds spelling variants: nukta, chandrabindu vs anusvara, joiners, spacing. */
export function normHi(s: string): string {
  return s
    .normalize("NFD")
    .replace(/़/g, "")
    .replace(/ँ/g, "ं")
    .replace(/[‌‍]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/* ---------- glossary ---------- */

export const COURTS: [string, string][] = [
  ["मुख्य न्यायिक मजिस्ट्रेट", "Chief Judicial Magistrate"],
  ["मुख्य न्यायिक मैजिस्ट्रेट", "Chief Judicial Magistrate"],
  ["मुख्य न्यायिक दंडाधिकारी", "Chief Judicial Magistrate"],
  ["मुख्य न्यायिक दण्डाधिकारी", "Chief Judicial Magistrate"],
  ["अपर मुख्य न्यायिक मजिस्ट्रेट", "Additional Chief Judicial Magistrate"],
  ["अतिरिक्त मुख्य न्यायिक मजिस्ट्रेट", "Additional Chief Judicial Magistrate"],
  ["अपर मुख्य न्यायिक दंडाधिकारी", "Additional Chief Judicial Magistrate"],
  ["न्यायिक मजिस्ट्रेट", "Judicial Magistrate"],
  ["न्यायिक मैजिस्ट्रेट", "Judicial Magistrate"],
  ["न्यायिक दंडाधिकारी", "Judicial Magistrate"],
  ["न्यायिक मजिस्ट्रेट प्रथम श्रेणी", "Judicial Magistrate First Class"],
  ["विशेष न्यायिक मजिस्ट्रेट", "Special Judicial Magistrate"],
  ["विशेष मजिस्ट्रेट", "Special Magistrate"],
  ["एन.आई. एक्ट", "N.I. Act"],
  ["एन. आई. एक्ट", "N.I. Act"],
  ["एनआई एक्ट", "N.I. Act"],
  ["सिविल जज (जूनियर डिवीजन)", "Civil Judge (Junior Division)"],
  ["सिविल जज (सीनियर डिवीजन)", "Civil Judge (Senior Division)"],
  ["सिविल जज", "Civil Judge"],
  ["जूनियर डिवीजन", "Junior Division"],
  ["सीनियर डिवीजन", "Senior Division"],
  ["अपर सत्र न्यायाधीश", "Additional Sessions Judge"],
  ["सत्र न्यायाधीश", "Sessions Judge"],
  ["जिला एवं सत्र न्यायाधीश", "District and Sessions Judge"],
  ["कक्ष संख्या", "Court Room No."],
  ["न्यायालय संख्या", "Court No."],
  ["कोर्ट संख्या", "Court No."],
  ["कोर्ट नं.", "Court No."],
];

export const BANKS: [string, string][] = [
  ["भारतीय स्टेट बैंक", "State Bank of India"],
  ["स्टेट बैंक ऑफ़ इंडिया", "State Bank of India"],
  ["एसबीआई", "SBI"],
  ["पंजाब नेशनल बैंक", "Punjab National Bank"],
  ["बैंक ऑफ़ बड़ौदा", "Bank of Baroda"],
  ["बैंक ऑफ़ इंडिया", "Bank of India"],
  ["बैंक ऑफ़ महाराष्ट्र", "Bank of Maharashtra"],
  ["केनरा बैंक", "Canara Bank"],
  ["यूनियन बैंक ऑफ़ इंडिया", "Union Bank of India"],
  ["यूनियन बैंक", "Union Bank of India"],
  ["सेंट्रल बैंक ऑफ़ इंडिया", "Central Bank of India"],
  ["इंडियन बैंक", "Indian Bank"],
  ["इंडियन ओवरसीज़ बैंक", "Indian Overseas Bank"],
  ["यूको बैंक", "UCO Bank"],
  ["पंजाब एंड सिंध बैंक", "Punjab & Sind Bank"],
  ["एचडीएफ़सी बैंक", "HDFC Bank"],
  ["आईसीआईसीआई बैंक", "ICICI Bank"],
  ["एक्सिस बैंक", "Axis Bank"],
  ["कोटक महिंद्रा बैंक", "Kotak Mahindra Bank"],
  ["इंडसइंड बैंक", "IndusInd Bank"],
  ["यस बैंक", "Yes Bank"],
  ["आईडीबीआई बैंक", "IDBI Bank"],
  ["आईडीएफ़सी फ़र्स्ट बैंक", "IDFC First Bank"],
  ["फ़ेडरल बैंक", "Federal Bank"],
  ["बंधन बैंक", "Bandhan Bank"],
  ["आर्यावर्त बैंक", "Aryavart Bank"],
  ["बड़ौदा यू.पी. बैंक", "Baroda U.P. Bank"],
  ["बड़ौदा यूपी बैंक", "Baroda U.P. Bank"],
  ["प्रथमा यू.पी. ग्रामीण बैंक", "Prathama U.P. Gramin Bank"],
  ["उत्तर प्रदेश सहकारी बैंक", "U.P. Cooperative Bank"],
  ["लखनऊ अर्बन को-ऑपरेटिव बैंक", "Lucknow Urban Co-operative Bank"],
];

/** UP districts and Lucknow localities. */
export const PLACES: [string, string][] = [
  ["लखनऊ", "Lucknow"], ["कानपुर नगर", "Kanpur Nagar"], ["कानपुर देहात", "Kanpur Dehat"], ["कानपुर", "Kanpur"],
  ["प्रयागराज", "Prayagraj"], ["इलाहाबाद", "Allahabad"], ["वाराणसी", "Varanasi"], ["आगरा", "Agra"],
  ["गाज़ियाबाद", "Ghaziabad"], ["गौतम बुद्ध नगर", "Gautam Buddh Nagar"], ["नोएडा", "Noida"], ["मेरठ", "Meerut"],
  ["बरेली", "Bareilly"], ["गोरखपुर", "Gorakhpur"], ["अयोध्या", "Ayodhya"], ["फ़ैज़ाबाद", "Faizabad"],
  ["बाराबंकी", "Barabanki"], ["सीतापुर", "Sitapur"], ["उन्नाव", "Unnao"], ["रायबरेली", "Rae Bareli"],
  ["राय बरेली", "Rae Bareli"], ["हरदोई", "Hardoi"], ["लखीमपुर खीरी", "Lakhimpur Kheri"], ["अलीगढ़", "Aligarh"],
  ["मुरादाबाद", "Moradabad"], ["झाँसी", "Jhansi"], ["मथुरा", "Mathura"], ["सहारनपुर", "Saharanpur"],
  ["मुज़फ़्फ़रनगर", "Muzaffarnagar"], ["आज़मगढ़", "Azamgarh"], ["गोंडा", "Gonda"], ["बहराइच", "Bahraich"],
  ["सुल्तानपुर", "Sultanpur"], ["अमेठी", "Amethi"], ["प्रतापगढ़", "Pratapgarh"], ["जौनपुर", "Jaunpur"],
  ["मिर्ज़ापुर", "Mirzapur"], ["बलिया", "Ballia"], ["देवरिया", "Deoria"], ["बस्ती", "Basti"],
  ["शाहजहाँपुर", "Shahjahanpur"], ["फ़र्रुख़ाबाद", "Farrukhabad"], ["इटावा", "Etawah"], ["मैनपुरी", "Mainpuri"],
  ["फ़िरोज़ाबाद", "Firozabad"], ["एटा", "Etah"], ["बुलंदशहर", "Bulandshahr"], ["रामपुर", "Rampur"],
  ["बिजनौर", "Bijnor"], ["पीलीभीत", "Pilibhit"], ["बदायूँ", "Budaun"], ["ग़ाज़ीपुर", "Ghazipur"],
  ["चंदौली", "Chandauli"], ["कौशाम्बी", "Kaushambi"], ["फ़तेहपुर", "Fatehpur"], ["बांदा", "Banda"],
  ["हमीरपुर", "Hamirpur"], ["ललितपुर", "Lalitpur"], ["जालौन", "Jalaun"], ["उत्तर प्रदेश", "Uttar Pradesh"],
  ["दिल्ली", "Delhi"], ["नई दिल्ली", "New Delhi"],
  // Lucknow localities
  ["अमीनाबाद", "Aminabad"], ["महानगर", "Mahanagar"], ["हज़रतगंज", "Hazratganj"], ["गोमती नगर", "Gomti Nagar"],
  ["गोमतीनगर", "Gomti Nagar"], ["गोमती नगर विस्तार", "Gomti Nagar Extension"], ["आलमबाग", "Alambagh"],
  ["इंदिरा नगर", "Indira Nagar"], ["इंदिरानगर", "Indira Nagar"], ["चौक", "Chowk"], ["नाका हिंडोला", "Naka Hindola"],
  ["नाका", "Naka"], ["अलीगंज", "Aliganj"], ["कपूरथला", "Kapoorthala"], ["जानकीपुरम", "Jankipuram"],
  ["विकास नगर", "Vikas Nagar"], ["राजाजीपुरम", "Rajajipuram"], ["चारबाग", "Charbagh"], ["निशातगंज", "Nishatganj"],
  ["डालीगंज", "Daliganj"], ["कैसरबाग", "Qaiserbagh"], ["लालबाग", "Lalbagh"], ["ठाकुरगंज", "Thakurganj"],
  ["सआदतगंज", "Saadatganj"], ["आशियाना", "Ashiyana"], ["कृष्णा नगर", "Krishna Nagar"], ["कृष्णानगर", "Krishna Nagar"],
  ["तेलीबाग", "Telibagh"], ["विभूति खंड", "Vibhuti Khand"], ["चिनहट", "Chinhat"], ["मड़ियांव", "Madiyaon"],
  ["सरोजिनी नगर", "Sarojini Nagar"], ["राजेंद्र नगर", "Rajendra Nagar"], ["हुसैनगंज", "Husainganj"],
  ["गोलागंज", "Golaganj"], ["नरही", "Narhi"], ["सिविल लाइंस", "Civil Lines"], ["कैंट", "Cantt"],
  ["ऐशबाग", "Aishbagh"], ["मौलवीगंज", "Maulviganj"], ["याहियागंज", "Yahiyaganj"], ["रकाबगंज", "Rakabganj"],
  ["नज़ीराबाद", "Nazirabad"], ["दुबग्गा", "Dubagga"], ["बख्शी का तालाब", "Bakshi Ka Talab"],
  ["सुशांत गोल्फ़ सिटी", "Sushant Golf City"], ["वृंदावन योजना", "Vrindavan Yojana"], ["अर्जुनगंज", "Arjunganj"],
  ["मोहनलालगंज", "Mohanlalganj"], ["पारा", "Para"], ["सदर", "Sadar"], ["अमौसी", "Amausi"],
  ["निराला नगर", "Nirala Nagar"], ["महानगर विस्तार", "Mahanagar Extension"], ["त्रिवेणी नगर", "Triveni Nagar"],
];

/** Common UP names, so the demo cases read naturally even before transliteration. */
export const NAMES: [string, string][] = [
  ["रमेश", "Ramesh"], ["सुरेश", "Suresh"], ["राकेश", "Rakesh"], ["दिनेश", "Dinesh"], ["महेश", "Mahesh"],
  ["विनोद", "Vinod"], ["मनोज", "Manoj"], ["अमित", "Amit"], ["सुमित", "Sumit"], ["अनिल", "Anil"], ["सुनील", "Sunil"],
  ["राजेश", "Rajesh"], ["संजय", "Sanjay"], ["अजय", "Ajay"], ["विजय", "Vijay"], ["आलोक", "Alok"], ["अशोक", "Ashok"],
  ["राम", "Ram"], ["प्रसाद", "Prasad"], ["ओम", "Om"], ["प्रकाश", "Prakash"], ["रामेश्वर", "Rameshwar"],
  ["हरीश", "Harish"], ["चंद्र", "Chandra"], ["सुरेंद्र", "Surendra"], ["नरेंद्र", "Narendra"], ["महेंद्र", "Mahendra"],
  ["पूजा", "Pooja"], ["अंजलि", "Anjali"], ["सुनीता", "Sunita"], ["अनीता", "Anita"], ["प्रिया", "Priya"],
  ["मोहम्मद", "Mohammad"], ["अब्दुल", "Abdul"],
  ["गुप्ता", "Gupta"], ["वर्मा", "Verma"], ["शर्मा", "Sharma"], ["यादव", "Yadav"], ["अग्रवाल", "Agarwal"],
  ["मिश्रा", "Mishra"], ["मिश्र", "Mishra"], ["श्रीवास्तव", "Srivastava"], ["सिंह", "Singh"], ["तिवारी", "Tiwari"],
  ["पांडेय", "Pandey"], ["पाण्डेय", "Pandey"], ["त्रिपाठी", "Tripathi"], ["शुक्ला", "Shukla"], ["दुबे", "Dubey"],
  ["चौहान", "Chauhan"], ["खान", "Khan"], ["कुमार", "Kumar"], ["जैन", "Jain"], ["सक्सेना", "Saxena"],
  ["निगम", "Nigam"], ["कपूर", "Kapoor"], ["मौर्य", "Maurya"], ["अंसारी", "Ansari"], ["सिद्दीकी", "Siddiqui"],
  ["बाजपेयी", "Bajpai"], ["द्विवेदी", "Dwivedi"], ["चतुर्वेदी", "Chaturvedi"], ["दीक्षित", "Dixit"],
  ["अवस्थी", "Awasthi"], ["रस्तोगी", "Rastogi"], ["गोयल", "Goyal"], ["बंसल", "Bansal"], ["मित्तल", "Mittal"],
  ["सिन्हा", "Sinha"], ["पाल", "Pal"], ["राय", "Rai"], ["ठाकुर", "Thakur"], ["चौधरी", "Chaudhary"],
  ["कश्यप", "Kashyap"], ["पटेल", "Patel"], ["रावत", "Rawat"], ["उपाध्याय", "Upadhyay"], ["निषाद", "Nishad"],
];

/** Address, firm and office words. */
export const WORDS: [string, string][] = [
  ["नगर", "Nagar"], ["मार्ग", "Marg"], ["रोड", "Road"], ["गली", "Gali"], ["मोहल्ला", "Mohalla"],
  ["मकान संख्या", "House No."], ["मकान नं.", "House No."], ["मकान नंबर", "House No."], ["संख्या", "No."],
  ["नं.", "No."], ["सेक्टर", "Sector"], ["कॉलोनी", "Colony"], ["योजना", "Yojana"], ["खंड", "Khand"],
  ["विस्तार", "Extension"], ["ग्राम", "Village"], ["पोस्ट", "Post"], ["डाकघर", "Post Office"],
  ["थाना", "Police Station"], ["तहसील", "Tehsil"], ["जनपद", "District"], ["ज़िला", "District"],
  ["फ़्लैट", "Flat"], ["अपार्टमेंट", "Apartment"], ["भवन", "Bhawan"], ["निकट", "near"],
  ["चैम्बर", "Chamber"], ["चैंबर", "Chamber"], ["दीवानी न्यायालय परिसर", "Civil Court Compound"],
  ["दीवानी न्यायालय", "Civil Court"], ["कलेक्ट्रेट", "Collectorate"], ["परिसर", "Compound"],
  ["ट्रेडर्स", "Traders"], ["एंटरप्राइज़ेज़", "Enterprises"], ["इंडस्ट्रीज़", "Industries"], ["प्राइवेट", "Private"],
  ["लिमिटेड", "Limited"], ["प्रा.", "Pvt."], ["लि.", "Ltd."], ["प्रोपराइटर", "Proprietor"], ["प्रोप्राइटर", "Proprietor"],
  ["द्वारा", "through"], ["एंड", "&"], ["एवं", "and"], ["और", "and"], ["संस", "Sons"], ["ब्रदर्स", "Brothers"],
  ["स्टोर्स", "Stores"], ["स्टोर", "Store"], ["एजेंसी", "Agency"], ["कंपनी", "Company"], ["फ़र्म", "Firm"],
  ["साझेदार", "Partner"], ["निदेशक", "Director"], ["प्रबंधक", "Manager"], ["श्री", "Shri"], ["श्रीमती", "Smt."],
  ["सुश्री", "Ms."], ["स्व.", "Late"], ["स्वर्गीय", "Late"], ["बैंक", "Bank"], ["ग्रामीण", "Gramin"],
  ["मुख्य", "Chief"], ["न्यायिक", "Judicial"], ["मजिस्ट्रेट", "Magistrate"], ["अपर", "Additional"],
  ["अतिरिक्त", "Additional"], ["विशेष", "Special"], ["न्यायालय", "Court"], ["कोर्ट", "Court"],
  ["प्रथम", "First"], ["द्वितीय", "Second"], ["तृतीय", "Third"], ["चतुर्थ", "Fourth"], ["पंचम", "Fifth"],
  ["श्रेणी", "Class"],
];

export const DISHONOUR: [string, string][] = [
  ["अपर्याप्त निधि", "Funds Insufficient"],
  ["निधि अपर्याप्त", "Funds Insufficient"],
  ["अपर्याप्त राशि", "Funds Insufficient"],
  ["अपर्याप्त शेष", "Funds Insufficient"],
  ["आहर्ता द्वारा भुगतान रोका गया", "Payment Stopped by Drawer"],
  ["आहर्ता द्वारा भुगतान रोक दिया गया", "Payment Stopped by Drawer"],
  ["भुगतान रोका गया", "Payment Stopped by Drawer"],
  ["खाता बंद", "Account Closed"],
  ["खाता बंद है", "Account Closed"],
  ["व्यवस्था से अधिक", "Exceeds Arrangement"],
  ["आहर्ता के हस्ताक्षर भिन्न", "Drawer's Signature Differs"],
  ["हस्ताक्षर भिन्न", "Drawer's Signature Differs"],
  ["हस्ताक्षर मेल नहीं खाते", "Drawer's Signature Differs"],
  ["खाता अवरुद्ध", "Account Blocked"],
  ["खाता फ़्रीज़", "Account Frozen"],
];

const DISHONOUR_RULES: [RegExp, string][] = [
  [/अपर्याप्त|निधि की कमी/, "Funds Insufficient"],
  [/रोक/, "Payment Stopped by Drawer"],
  [/खाता.*बंद|बंद.*खाता/, "Account Closed"],
  [/हस्ताक्षर/, "Drawer's Signature Differs"],
  [/व्यवस्था/, "Exceeds Arrangement"],
  [/अवरुद्ध|फ्रीज/, "Account Blocked"],
];

/** Read into "… borrowed … towards <debt nature>". */
export const DEBTS: [string, string][] = [
  ["अपने कपड़ा व्यवसाय की आवश्यकता", "the needs of his cloth business"],
  ["कपड़ा व्यवसाय की आवश्यकता", "the needs of his cloth business"],
  ["मकान की मरम्मत", "the repair of his house"],
  ["माल की आपूर्ति के बकाया भुगतान", "the outstanding payment for goods supplied"],
  ["माल की आपूर्ति का बकाया भुगतान", "the outstanding payment for goods supplied"],
  ["व्यापारिक आवश्यकता", "his business needs"],
  ["व्यावसायिक आवश्यकता", "his business needs"],
  ["व्यवसायिक आवश्यकता", "his business needs"],
  ["पारिवारिक आवश्यकता", "his family needs"],
  ["घरेलू आवश्यकता", "his household needs"],
  ["व्यक्तिगत आवश्यकता", "his personal needs"],
  ["निजी आवश्यकता", "his personal needs"],
  ["मकान निर्माण", "the construction of his house"],
  ["हाथ उधार", "a friendly loan"],
];

const DEBT_RULES: [RegExp, string][] = [
  [/कपडा|कपडे/, "the needs of his cloth business"],
  [/माल.*(आपूर्ति|सप्लाई)|(आपूर्ति|सप्लाई).*माल/, "the outstanding payment for goods supplied"],
  [/(मकान|घर).*मरम्मत|मरम्मत.*(मकान|घर)/, "the repair of his house"],
  [/(मकान|घर).*निर्माण|निर्माण.*(मकान|घर)/, "the construction of his house"],
  [/शादी|विवाह/, "the expenses of a marriage in his family"],
  [/इलाज|चिकित्सा|उपचार/, "medical treatment"],
  [/पढाई|शिक्षा|फीस/, "education expenses"],
  [/वाहन|गाडी/, "the purchase of a vehicle"],
  [/खेती|कृषि/, "agricultural needs"],
  [/व्यवसाय|व्यापार|कारोबार|धंधा|दुकान/, "the needs of his business"],
  [/पारिवारिक|घरेलू/, "his family needs"],
  [/व्यक्तिगत|निजी/, "his personal needs"],
];

/* ---------- lookup ---------- */

function table(...lists: [string, string][][]): Map<string, string> {
  const m = new Map<string, string>();
  for (const list of lists) for (const [hi, en] of list) m.set(normHi(hi), en);
  return m;
}

const PHRASES = table(WORDS, NAMES, PLACES, BANKS, COURTS);
const MAX_N = Math.max(...[...PHRASES.keys()].map((k) => k.split(" ").length));
const DISHONOUR_MAP = table(DISHONOUR);
const DEBT_MAP = table(DEBTS);

const DEV_DIGITS = "०१२३४५६७८९";

/** Last line of defence: no Devanagari survives into an English document. */
function scrub(s: string): string {
  return s
    .replace(/[०-९]/g, (d) => String(DEV_DIGITS.indexOf(d)))
    .replace(/[।॥]/g, ".")
    .replace(/[ऀ-ॿ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function capital(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function romanWord(tok: string): string {
  const whole = PHRASES.get(tok);
  if (whole) return whole;
  const m = tok.match(/^([^ऀ-ॿ]*)(.*?)([^ऀ-ॿ]*)$/u);
  const [, lead, core, trail] = m ?? ["", "", tok, ""];
  if (!core) return tok;
  const hit = PHRASES.get(core);
  if (hit) return `${lead}${hit}${trail}`;
  let roman = core;
  try {
    roman = toRoman(core);
  } catch {
    roman = core;
  }
  return `${lead}${capital(scrub(roman))}${trail}`;
}

function enPart(part: string): string {
  const k = normHi(part).replace(/[।॥]/g, ".");
  if (!k) return "";
  if (!hasDevanagari(k)) return k;
  const hit = PHRASES.get(k);
  if (hit) return hit;
  const branch = k.match(/^शाखा\s+(.+)$/) ?? k.match(/^(.+?)\s+शाखा$/);
  if (branch) return `${enPart(branch[1])} Branch`;
  const toks = k.split(" ");
  const out: string[] = [];
  for (let i = 0; i < toks.length; ) {
    let matched = false;
    for (let n = Math.min(MAX_N, toks.length - i); n >= 2; n--) {
      const en = PHRASES.get(toks.slice(i, i + n).join(" "));
      if (en) {
        out.push(en);
        i += n;
        matched = true;
        break;
      }
    }
    if (!matched) out.push(romanWord(toks[i++]));
  }
  return out.join(" ");
}

/** Any Devanagari value (name, address, bank, court) → Latin script, comma parts kept. */
export function enText(hi: string): string {
  if (!hasDevanagari(hi)) return hi.trim();
  return scrub(hi.split(/\s*[,،]\s*/).map(enPart).filter(Boolean).join(", "));
}

export function enDishonour(hi: string): string {
  if (!hasDevanagari(hi)) return hi.trim();
  const k = normHi(hi);
  const hit = DISHONOUR_MAP.get(k) ?? DISHONOUR_RULES.find(([re]) => re.test(k))?.[1];
  return hit ?? enText(hi);
}

export function enDebt(hi: string): string {
  if (!hasDevanagari(hi)) return hi.trim();
  const k = normHi(hi);
  const hit = DEBT_MAP.get(k) ?? DEBT_RULES.find(([re]) => re.test(k))?.[1];
  return hit ?? enText(hi);
}

/** The English form of a case-card value. */
export function toEnglishValue(field: FieldKey, raw: string): string {
  switch (field) {
    case "dishonourReason":
      return enDishonour(raw);
    case "debtNature":
      return enDebt(raw);
    case "chequeNo":
      return scrub(raw);
    default:
      return enText(raw);
  }
}

/* ---------- delay reason ---------- */

const LEAD_LOWER = /^(The|He|She|His|Her|It|Its|Due|Owing|On|As|Because|Since)\b/;

/** One "That …" paragraph from the English reason the advocate gave, if any. */
export function delayParaFromEn(en: string): string | null {
  const t = en.trim().replace(/\s+/g, " ");
  if (!t || hasDevanagari(t)) return null;
  const body = LEAD_LOWER.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  const clause = /^that\b/i.test(body) ? body.replace(/^that\s+/i, "") : body;
  return `That ${clause}${/[.!?]$/.test(clause) ? "" : "."}`;
}

/**
 * A neutral English paragraph built from the formal Hindi delay clause
 * (see lib/commands/reason.ts for its shapes). Facts it cannot read stay out.
 */
export function delayParaFromHi(hi: string): string {
  const s = normHi(hi.replace(/[०-९]/g, (d) => String(DEV_DIGITS.indexOf(d))));
  const range = s.match(/(\d{2}\.\d{2}\.\d{4})\s*से\s*(?:दिनांक\s*)?(\d{2}\.\d{2}\.\d{4})\s*तक/);
  const since = range ? null : s.match(/(\d{2}\.\d{2}\.\d{4})\s*से/);
  const span = range ? ` from ${range[1]} to ${range[2]}` : since ? ` from ${since[1]} onwards` : "";
  const counsel = /अधिवक्ता/.test(s);
  const subj = counsel ? "the counsel for the complainant" : "the complainant";
  const tail = counsel
    ? ", as a result of which the complaint could not be filed in time."
    : ", as a result of which he could not furnish the necessary instructions and records for filing the complaint in time.";

  if (/अस्पताल|भर्ती/.test(s)) return `That ${subj} was admitted to hospital${span} on account of serious illness${tail}`;
  if (/अस्वस्थ|बीमार/.test(s)) return `That ${subj} was seriously unwell${span}${tail}`;
  if (/दुर्घटना|घायल|चोट/.test(s)) return `That ${subj} was under treatment${span} for injuries suffered in an accident${tail}`;
  if (/निधन|देहांत|मृत्यु/.test(s)) return `That ${subj} was in mourning${span} following the death of a close relative${tail}`;
  if (/(नगर|शहर|जनपद|जिले|प्रदेश) से बाहर/.test(s)) return `That ${subj} was out of station${span} for unavoidable family reasons${tail}`;
  return `That the complaint could not be filed in time owing to circumstances beyond the control of the complainant${span}, as set out in the accompanying affidavit.`;
}
