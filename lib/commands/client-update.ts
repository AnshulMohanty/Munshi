/**
 * Short WhatsApp update for the litigant after a hearing, in their own language.
 *
 * Thirteen languages have hand-written offline templates. For the other ten
 * the Hindi text is returned with `offline: false`; the server translates it
 * when an AI key is configured.
 */
import { toUTC, weekday, type ISODate } from "../law/dates";
import type { Advocate } from "../templates/base";
import type { CaseFile, Hearing, LangCode } from "../types";
import { isInScript, LANG } from "../i18n/languages";

/* ---------- purposes ---------- */

const PURPOSE_KEYS = [
  "Evidence", "Arguments", "Statement of accused", "Judgment", "Summons",
  "Appearance", "Cognizance hearing", "Hearing", "Cross-examination", "Compromise",
] as const;
type PurposeKey = (typeof PURPOSE_KEYS)[number];

const HI_NOUN: Record<PurposeKey, string> = {
  Evidence: "गवाही",
  Arguments: "बहस",
  "Statement of accused": "अभियुक्त का बयान",
  Judgment: "फ़ैसले की सुनवाई",
  Summons: "सम्मन पर सुनवाई",
  Appearance: "हाज़िरी",
  "Cognizance hearing": "संज्ञान पर सुनवाई",
  Hearing: "सुनवाई",
  "Cross-examination": "जिरह",
  Compromise: "समझौता",
};

/** Hearing purposes the diary knows, with the Hindi label shown to the advocate. */
export const PURPOSES: { en: string; hi: string }[] = PURPOSE_KEYS.map((en) => ({ en, hi: HI_NOUN[en] }));

export const PURPOSE_HI: Record<string, string> = { ...HI_NOUN };

/** The client has to be in court on these dates; on the rest the advocate appears alone. */
const ATTEND = new Set<PurposeKey>(["Evidence", "Statement of accused", "Appearance", "Cross-examination", "Compromise"]);

function purposeKey(p: string): PurposeKey {
  const s = p.trim().toLowerCase();
  return PURPOSE_KEYS.find((k) => k.toLowerCase() === s || HI_NOUN[k] === p.trim()) ?? "Hearing";
}

export function clientMustAttend(purpose: string): boolean {
  return ATTEND.has(purposeKey(purpose));
}

/* ---------- dates ---------- */

const MONTH_WEEKDAY_FALLBACK: Record<LangCode, [months: string, weekdays: string]> = {
  "hi-IN": ["जनवरी|फ़रवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर", "रविवार|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार"],
  "bn-IN": ["জানুয়ারি|ফেব্রুয়ারি|মার্চ|এপ্রিল|মে|জুন|জুলাই|আগস্ট|সেপ্টেম্বর|অক্টোবর|নভেম্বর|ডিসেম্বর", "রবিবার|সোমবার|মঙ্গলবার|বুধবার|বৃহস্পতিবার|শুক্রবার|শনিবার"],
  "mr-IN": ["जानेवारी|फेब्रुवारी|मार्च|एप्रिल|मे|जून|जुलै|ऑगस्ट|सप्टेंबर|ऑक्टोबर|नोव्हेंबर|डिसेंबर", "रविवार|सोमवार|मंगळवार|बुधवार|गुरुवार|शुक्रवार|शनिवार"],
  "en-IN": ["January|February|March|April|May|June|July|August|September|October|November|December", "Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday"],
  "ta-IN": ["ஜனவரி|பிப்ரவரி|மார்ச்|ஏப்ரல்|மே|ஜூன்|ஜூலை|ஆகஸ்ட்|செப்டம்பர்|அக்டோபர்|நவம்பர்|டிசம்பர்", "ஞாயிறு|திங்கள்|செவ்வாய்|புதன்|வியாழன்|வெள்ளி|சனி"],
  "te-IN": ["జనవరి|ఫిబ్రవరి|మార్చి|ఏప్రిల్|మే|జూన్|జులై|ఆగస్టు|సెప్టెంబర్|అక్టోబర్|నవంబర్|డిసెంబర్", "ఆదివారం|సోమవారం|మంగళవారం|బుధవారం|గురువారం|శుక్రవారం|శనివారం"],
  "gu-IN": ["જાન્યુઆરી|ફેબ્રુઆરી|માર્ચ|એપ્રિલ|મે|જૂન|જુલાઈ|ઑગસ્ટ|સપ્ટેમ્બર|ઑક્ટોબર|નવેમ્બર|ડિસેમ્બર", "રવિવાર|સોમવાર|મંગળવાર|બુધવાર|ગુરુવાર|શુક્રવાર|શનિવાર"],
  "kn-IN": ["ಜನವರಿ|ಫೆಬ್ರವರಿ|ಮಾರ್ಚ್|ಏಪ್ರಿಲ್|ಮೇ|ಜೂನ್|ಜುಲೈ|ಆಗಸ್ಟ್|ಸೆಪ್ಟೆಂಬರ್|ಅಕ್ಟೋಬರ್|ನವೆಂಬರ್|ಡಿಸೆಂಬರ್", "ಭಾನುವಾರ|ಸೋಮವಾರ|ಮಂಗಳವಾರ|ಬುಧವಾರ|ಗುರುವಾರ|ಶುಕ್ರವಾರ|ಶನಿವಾರ"],
  "ml-IN": ["ജനുവരി|ഫെബ്രുവരി|മാർച്ച്|ഏപ്രിൽ|മേയ്|ജൂൺ|ജൂലൈ|ഓഗസ്റ്റ്|സെപ്റ്റംബർ|ഒക്ടോബർ|നവംബർ|ഡിസംബർ", "ഞായറാഴ്ച|തിങ്കളാഴ്ച|ചൊവ്വാഴ്ച|ബുധനാഴ്ച|വ്യാഴാഴ്ച|വെള്ളിയാഴ്ച|ശനിയാഴ്ച"],
  "pa-IN": ["ਜਨਵਰੀ|ਫ਼ਰਵਰੀ|ਮਾਰਚ|ਅਪ੍ਰੈਲ|ਮਈ|ਜੂਨ|ਜੁਲਾਈ|ਅਗਸਤ|ਸਤੰਬਰ|ਅਕਤੂਬਰ|ਨਵੰਬਰ|ਦਸੰਬਰ", "ਐਤਵਾਰ|ਸੋਮਵਾਰ|ਮੰਗਲਵਾਰ|ਬੁੱਧਵਾਰ|ਵੀਰਵਾਰ|ਸ਼ੁੱਕਰਵਾਰ|ਸ਼ਨੀਵਾਰ"],
  "od-IN": ["ଜାନୁଆରୀ|ଫେବୃଆରୀ|ମାର୍ଚ୍ଚ|ଅପ୍ରେଲ|ମଇ|ଜୁନ|ଜୁଲାଇ|ଅଗଷ୍ଟ|ସେପ୍ଟେମ୍ବର|ଅକ୍ଟୋବର|ନଭେମ୍ବର|ଡିସେମ୍ବର", "ରବିବାର|ସୋମବାର|ମଙ୍ଗଳବାର|ବୁଧବାର|ଗୁରୁବାର|ଶୁକ୍ରବାର|ଶନିବାର"],
  "ur-IN": ["جنوری|فروری|مارچ|اپریل|مئی|جون|جولائی|اگست|ستمبر|اکتوبر|نومبر|دسمبر", "اتوار|پیر|منگل|بدھ|جمعرات|جمعہ|ہفتہ"],
  "as-IN": ["জানুৱাৰী|ফেব্ৰুৱাৰী|মাৰ্চ|এপ্ৰিল|মে’|জুন|জুলাই|আগষ্ট|ছেপ্তেম্বৰ|অক্টোবৰ|নৱেম্বৰ|ডিচেম্বৰ", "দেওবাৰ|সোমবাৰ|মঙ্গলবাৰ|বুধবাৰ|বৃহস্পতিবাৰ|শুক্ৰবাৰ|শনিবাৰ"],
  "ne-IN": ["जनवरी|फेब्रुअरी|मार्च|अप्रिल|मे|जुन|जुलाई|अगस्ट|सेप्टेम्बर|अक्टोबर|नोभेम्बर|डिसेम्बर", "आइतबार|सोमबार|मङ्गलबार|बुधबार|बिहिबार|शुक्रबार|शनिबार"],
  "sa-IN": ["जनवरीमासः|फरवरीमासः|मार्चमासः|अप्रैलमासः|मईमासः|जूनमासः|जुलाईमासः|अगस्तमासः|सितंबरमासः|अक्तूबरमासः|नवंबरमासः|दिसंबरमासः", "रविवासरः|सोमवासरः|मंगलवासरः|बुधवासरः|गुरुवासरः|शुक्रवासरः|शनिवासरः"],
  "mai-IN": ["जनवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्तूबर|नवंबर|दिसंबर", "रवि दिन|सोम दिन|मंगल दिन|बुध दिन|बृहस्पति दिन|शुक्र दिन|शनि दिन"],
  "kok-IN": ["जानेवारी|फेब्रुवारी|मार्च|एप्रील|मे|जून|जुलय|ऑगस्ट|सप्टेंबर|ऑक्टोबर|नोव्हेंबर|डिसेंबर", "आयतार|सोमार|मंगळार|बुधवार|बिरेस्तार|शुक्रार|शेनवार"],
  "doi-IN": ["जनवरी|फरवरी|मार्च|अप्रैल|मेई|जून|जुलाई|अगस्त|सितंबर|अक्तूबर|नवंबर|दिसंबर", "ऐतबार|सोमबार|मंगलबार|बुधबार|बीरबार|शुक्रबार|शनिबार"],
  "brx-IN": ["जानुवारी|फेब्रूवारी|मार्च|एप्रिल|मे|जुन|जुलाई|आगष्ट|सेप्थेम्बर|अक्ट’बर|नवेम्बर|डिसेम्बर", "रबिबार|समबार|मंगलबार|बुधबार|बिस्थिबार|सुखुरबार|सनिबार"],
  "ks-IN": ["جنوری|فروری|مارچ|اپریل|مئی|جوٗن|جُلایی|اگست|ستمبر|اکتوٗبر|نومبر|دسمبر", "آتھوار|ژٔندرٕروار|بۆموار|بودوار|برؠسوار|جُمہ|بٹوار"],
  "sd-IN": ["जनवरी|फेबरवरी|मार्चु|अप्रेल|मई|जून|जुलाई|आगस्ट|सप्टेंबर|आक्टोबर|नवंबर|डिसंबर", "आर्तवार|सूमर|मंगलु|ॿुधर|विस्पत|जुमो|छंछर"],
  // ICU has Manipuri only in Bengali script; these are the Meetei Mayek forms.
  "mni-IN": ["ꯖꯥꯅꯨꯋꯥꯔꯤ|ꯐꯦꯕ꯭ꯔꯨꯋꯥꯔꯤ|ꯃꯥꯔꯆ|ꯑꯦꯞꯔꯤꯜ|ꯃꯦ|ꯖꯨꯟ|ꯖꯨꯂꯥꯏ|ꯑꯣꯒꯁ꯭ꯠ|ꯁꯦꯞꯇꯦꯝꯕꯔ|ꯑꯣꯛꯇꯣꯕꯔ|ꯅꯣꯚꯦꯝꯕꯔ|ꯗꯤꯁꯦꯝꯕꯔ", "ꯅꯣꯡꯃꯥꯏꯖꯤꯡ|ꯅꯤꯡꯊꯧꯀꯥꯕ|ꯂꯩꯕꯥꯛꯄꯣꯛꯄ|ꯌꯨꯝꯁꯀꯩꯁ|ꯁꯒꯣꯜꯁꯦꯟ|ꯏꯔꯥꯢ|ꯊꯥꯡꯖ"],
  "sat-IN": ["ᱡᱟᱱᱣᱟᱨᱤ|ᱯᱷᱟᱨᱣᱟᱨᱤ|ᱢᱟᱨᱪ|ᱟᱯᱨᱮᱞ|ᱢᱮ|ᱡᱩᱱ|ᱡᱩᱞᱟᱭ|ᱟᱜᱟᱥᱛ|ᱥᱮᱯᱴᱮᱢᱵᱟᱨ|ᱚᱠᱴᱚᱵᱟᱨ|ᱱᱟᱣᱟᱢᱵᱟᱨ|ᱫᱤᱥᱟᱢᱵᱟᱨ", "ᱥᱤᱸᱜᱮ|ᱚᱛᱮ|ᱵᱟᱞᱮ|ᱥᱟᱹᱜᱩᱱ|ᱥᱟᱹᱨᱫᱤ|ᱡᱟᱹᱨᱩᱢ|ᱧᱩᱦᱩᱢ"],
};

/** Native digits only where they are normal in everyday messages. */
const NATIVE_DIGITS: Partial<Record<LangCode, string>> = {
  "bn-IN": "০১২৩৪৫৬৭৮৯",
  "as-IN": "০১২৩৪৫৬৭৮৯",
};

function digits(n: number, lang: LangCode): string {
  const set = NATIVE_DIGITS[lang];
  return set ? String(n).replace(/\d/g, (d) => set[Number(d)]) : String(n);
}

/** Smooths over CLDR quirks so Intl and the fallback tables agree. */
function tidy(s: string, lang: LangCode): string {
  let t = s;
  if (lang === "ml-IN") t = t.replace(/‌/g, "");
  if (LANG[lang].script === "Devanagari") t = t.replace(/:/g, "ः");
  return t;
}

/** Month and weekday names from the runtime's ICU, or null if it lacks the locale. */
function intlNames(iso: ISODate, lang: LangCode): [month: string, weekday: string] | null {
  const loc = LANG[lang].intl;
  try {
    const fmt = new Intl.DateTimeFormat(loc, {
      timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
    if (fmt.resolvedOptions().locale.split("-")[0] !== loc.split("-")[0]) return null;
    const parts = fmt.formatToParts(new Date(toUTC(iso)));
    const month = parts.find((p) => p.type === "month")?.value;
    const wd = parts.find((p) => p.type === "weekday")?.value;
    if (!month || !wd) return null;
    const m = tidy(month, lang);
    const w = tidy(wd, lang);
    return isInScript(m, lang) && isInScript(w, lang) ? [m, w] : null;
  } catch {
    return null;
  }
}

/**
 * Weekday, day, month and year in the client's language,
 * e.g. "14 जनवरी 2027, गुरुवार" or "বৃহস্পতিবার, ১৪ জানুয়ারি ২০২৭".
 */
export function formatHearingDate(iso: ISODate, lang: LangCode): string {
  const [y, m, d] = iso.split("-").map(Number);
  const names = intlNames(iso, lang) ?? (() => {
    const [months, weekdays] = MONTH_WEEKDAY_FALLBACK[lang];
    return [months.split("|")[m - 1], weekdays.split("|")[weekday(iso)]] as const;
  })();
  const [month, wd] = names;
  const date = `${digits(d, lang)} ${month} ${digits(y, lang)}`;
  if (lang === "hi-IN" || lang === "ml-IN") return `${date}, ${wd}`;
  return `${wd}${LANG[lang].dir === "rtl" ? "،" : ","} ${date}`;
}

/* ---------- templates ---------- */

interface Template {
  /** greeting sentence around the addressee */
  hello: (who: string) => string;
  /** respectful form of a plain name, used when the case has no clientNameLocal */
  honor: (name: string) => string;
  heard: string;
  next: (date: string, what: string) => string;
  what: Record<PurposeKey, string>;
  /** reach the court by 10 am */
  come: string;
  /** bring the original cheque and bank memo (evidence dates) */
  bring: string;
  /** presence not needed, the advocate will appear */
  skip: string;
  sign: (adv: Advocate) => string;
}

const TEMPLATES: Partial<Record<LangCode, Template>> = {
  "hi-IN": {
    hello: (w) => `नमस्ते ${w}।`,
    honor: (n) => `${n} जी`,
    heard: "आज आपके चेक बाउंस मामले की सुनवाई हुई।",
    next: (d, w) => `अगली तारीख ${d} है, उस दिन ${w}।`,
    what: {
      Evidence: "गवाही होगी",
      Arguments: "बहस होगी",
      "Statement of accused": "अभियुक्त का बयान होगा",
      Judgment: "फ़ैसला सुनाया जा सकता है",
      Summons: "सम्मन पर सुनवाई होगी",
      Appearance: "हाज़िरी होगी",
      "Cognizance hearing": "संज्ञान पर सुनवाई होगी",
      Hearing: "सुनवाई होगी",
      "Cross-examination": "जिरह होगी",
      Compromise: "समझौते पर बात होगी",
    },
    come: "कृपया सुबह 10 बजे तक कचहरी पहुँच जाएँ।",
    bring: "आपको गवाही देनी है, इसलिए मूल चेक और बैंक मेमो साथ लाएँ।",
    skip: "इस तारीख पर आपका आना ज़रूरी नहीं है, हम आपकी ओर से पेश हो जाएँगे।",
    sign: (a) => `— ${a.name}, अधिवक्ता`,
  },

  "bn-IN": {
    hello: (w) => `${w}, নমস্কার।`,
    honor: (n) => `শ্রদ্ধেয় ${n}`,
    heard: "আজ আপনার চেক বাউন্স মামলার শুনানি হয়েছে।",
    next: (d, w) => `পরের তারিখ ${d}, সেদিন ${w}।`,
    what: {
      Evidence: "আপনার সাক্ষ্যগ্রহণ হবে",
      Arguments: "সওয়াল-জবাব হবে",
      "Statement of accused": "অভিযুক্তের জবানবন্দি নেওয়া হবে",
      Judgment: "রায় ঘোষণা হতে পারে",
      Summons: "সমনের বিষয়ে শুনানি হবে",
      Appearance: "আপনাকে নিজে হাজিরা দিতে হবে",
      "Cognizance hearing": "প্রাথমিক শুনানি হবে",
      Hearing: "শুনানি হবে",
      "Cross-examination": "জেরা হবে",
      Compromise: "আপস-মীমাংসা নিয়ে কথা হবে",
    },
    come: "অনুগ্রহ করে সকাল ১০টার মধ্যে আদালতে পৌঁছে যাবেন।",
    bring: "আসল চেক আর ব্যাংকের মেমো অবশ্যই সঙ্গে আনবেন।",
    skip: "এই তারিখে আপনার আসার দরকার নেই, আমি আপনার হয়ে আদালতে হাজির থাকব।",
    sign: (a) => `— ${a.nameEn}`,
  },

  "mr-IN": {
    hello: (w) => `नमस्कार ${w}.`,
    honor: (n) => `${n} जी`,
    heard: "आज तुमच्या चेक बाउन्स प्रकरणाची सुनावणी झाली.",
    next: (d, w) => `पुढील तारीख ${d} आहे, त्या दिवशी ${w}.`,
    what: {
      Evidence: "तुमची साक्ष नोंदवली जाईल",
      Arguments: "युक्तिवाद होईल",
      "Statement of accused": "आरोपीचा जबाब नोंदवला जाईल",
      Judgment: "निकाल जाहीर होऊ शकतो",
      Summons: "समन्सवर सुनावणी होईल",
      Appearance: "तुम्हाला स्वतः हजर राहावे लागेल",
      "Cognizance hearing": "प्राथमिक सुनावणी होईल",
      Hearing: "सुनावणी होईल",
      "Cross-examination": "उलटतपासणी होईल",
      Compromise: "तडजोडीबाबत चर्चा होईल",
    },
    come: "कृपया सकाळी 10 वाजेपर्यंत कोर्टात पोहोचा.",
    bring: "मूळ चेक आणि बँकेचा मेमो सोबत आणायला विसरू नका.",
    skip: "या तारखेला तुम्हाला येण्याची गरज नाही, मी तुमच्या वतीने हजर राहीन.",
    sign: (a) => `— ${a.name}, वकील`,
  },

  "gu-IN": {
    hello: (w) => `નમસ્તે ${w}.`,
    honor: (n) => `${n} જી`,
    heard: "આજે તમારા ચેક બાઉન્સ કેસની સુનાવણી થઈ.",
    next: (d, w) => `આગામી તારીખ ${d} છે, તે દિવસે ${w}.`,
    what: {
      Evidence: "તમારી જુબાની લેવાશે",
      Arguments: "દલીલો થશે",
      "Statement of accused": "આરોપીનું નિવેદન લેવાશે",
      Judgment: "ચુકાદો આવી શકે છે",
      Summons: "સમન્સ અંગે સુનાવણી થશે",
      Appearance: "તમારે જાતે હાજર રહેવાનું છે",
      "Cognizance hearing": "પ્રાથમિક સુનાવણી થશે",
      Hearing: "સુનાવણી થશે",
      "Cross-examination": "ઊલટતપાસ થશે",
      Compromise: "સમાધાન અંગે વાતચીત થશે",
    },
    come: "કૃપા કરીને સવારે 10 વાગ્યા સુધીમાં કોર્ટમાં પહોંચી જજો.",
    bring: "અસલ ચેક અને બેંકનો મેમો સાથે લાવવાનું ભૂલશો નહીં.",
    skip: "આ તારીખે તમારે આવવાની જરૂર નથી, હું તમારા વતી હાજર રહીશ.",
    sign: (a) => `— ${a.nameEn}`,
  },

  "pa-IN": {
    hello: (w) => `ਸਤ ਸ੍ਰੀ ਅਕਾਲ ${w}।`,
    honor: (n) => `${n} ਜੀ`,
    heard: "ਅੱਜ ਤੁਹਾਡੇ ਚੈੱਕ ਬਾਊਂਸ ਕੇਸ ਦੀ ਸੁਣਵਾਈ ਹੋਈ।",
    next: (d, w) => `ਅਗਲੀ ਤਰੀਕ ${d} ਹੈ, ਉਸ ਦਿਨ ${w}।`,
    what: {
      Evidence: "ਤੁਹਾਡੀ ਗਵਾਹੀ ਹੋਵੇਗੀ",
      Arguments: "ਬਹਿਸ ਹੋਵੇਗੀ",
      "Statement of accused": "ਮੁਲਜ਼ਮ ਦਾ ਬਿਆਨ ਦਰਜ ਹੋਵੇਗਾ",
      Judgment: "ਫ਼ੈਸਲਾ ਸੁਣਾਇਆ ਜਾ ਸਕਦਾ ਹੈ",
      Summons: "ਸੰਮਨ ਬਾਰੇ ਸੁਣਵਾਈ ਹੋਵੇਗੀ",
      Appearance: "ਤੁਹਾਨੂੰ ਖ਼ੁਦ ਹਾਜ਼ਰ ਹੋਣਾ ਪਵੇਗਾ",
      "Cognizance hearing": "ਮੁੱਢਲੀ ਸੁਣਵਾਈ ਹੋਵੇਗੀ",
      Hearing: "ਸੁਣਵਾਈ ਹੋਵੇਗੀ",
      "Cross-examination": "ਜਿਰਹ ਹੋਵੇਗੀ",
      Compromise: "ਸਮਝੌਤੇ ਬਾਰੇ ਗੱਲਬਾਤ ਹੋਵੇਗੀ",
    },
    come: "ਕਿਰਪਾ ਕਰਕੇ ਸਵੇਰੇ 10 ਵਜੇ ਤੱਕ ਅਦਾਲਤ ਪਹੁੰਚ ਜਾਣਾ ਜੀ।",
    bring: "ਅਸਲੀ ਚੈੱਕ ਅਤੇ ਬੈਂਕ ਦਾ ਮੈਮੋ ਨਾਲ ਲੈ ਕੇ ਆਉਣਾ।",
    skip: "ਇਸ ਤਰੀਕ 'ਤੇ ਤੁਹਾਡਾ ਆਉਣਾ ਜ਼ਰੂਰੀ ਨਹੀਂ, ਅਸੀਂ ਤੁਹਾਡੇ ਵੱਲੋਂ ਪੇਸ਼ ਹੋ ਜਾਵਾਂਗੇ।",
    sign: (a) => `— ${a.nameEn}`,
  },

  "ta-IN": {
    hello: (w) => `${w}, வணக்கம்.`,
    honor: (n) => `${n} அவர்களுக்கு`,
    heard: "இன்று உங்கள் செக் பவுன்ஸ் வழக்கு விசாரணைக்கு வந்தது.",
    next: (d, w) => `அடுத்த விசாரணை தேதி ${d}. அன்று ${w}.`,
    what: {
      Evidence: "உங்கள் சாட்சியம் பதிவு செய்யப்படும்",
      Arguments: "வாதங்கள் நடைபெறும்",
      "Statement of accused": "குற்றம் சாட்டப்பட்டவரின் வாக்குமூலம் பதிவு செய்யப்படும்",
      Judgment: "தீர்ப்பு வழங்கப்படலாம்",
      Summons: "சம்மன் தொடர்பான விசாரணை நடைபெறும்",
      Appearance: "நீங்கள் நேரில் ஆஜராக வேண்டும்",
      "Cognizance hearing": "ஆரம்பகட்ட விசாரணை நடைபெறும்",
      Hearing: "விசாரணை நடைபெறும்",
      "Cross-examination": "குறுக்கு விசாரணை நடைபெறும்",
      Compromise: "சமரசம் குறித்துப் பேசப்படும்",
    },
    come: "தயவுசெய்து காலை 10 மணிக்குள் நீதிமன்றத்திற்கு வந்துவிடுங்கள்.",
    bring: "அசல் காசோலையையும் வங்கி மெமோவையும் மறக்காமல் கொண்டு வாருங்கள்.",
    skip: "இந்தத் தேதியில் நீங்கள் வர வேண்டியதில்லை; உங்கள் சார்பில் நான் ஆஜராகிறேன்.",
    sign: (a) => `— ${a.nameEn}`,
  },

  "te-IN": {
    hello: (w) => `${w}, నమస్కారం.`,
    honor: (n) => `${n} గారు`,
    heard: "ఈ రోజు మీ చెక్ బౌన్స్ కేసు విచారణ జరిగింది.",
    next: (d, w) => `తదుపరి తేదీ ${d}. ఆ రోజు ${w}.`,
    what: {
      Evidence: "మీ సాక్ష్యం నమోదు చేస్తారు",
      Arguments: "వాదనలు జరుగుతాయి",
      "Statement of accused": "ముద్దాయి వాంగ్మూలం నమోదు చేస్తారు",
      Judgment: "తీర్పు వెలువడే అవకాశం ఉంది",
      Summons: "సమన్ల విషయంలో విచారణ జరుగుతుంది",
      Appearance: "మీరు స్వయంగా హాజరు కావాలి",
      "Cognizance hearing": "ప్రాథమిక విచారణ జరుగుతుంది",
      Hearing: "విచారణ జరుగుతుంది",
      "Cross-examination": "క్రాస్ ఎగ్జామినేషన్ జరుగుతుంది",
      Compromise: "రాజీ గురించి మాట్లాడతారు",
    },
    come: "దయచేసి ఉదయం 10 గంటలకల్లా కోర్టుకు చేరుకోండి.",
    bring: "అసలు చెక్కు, బ్యాంకు మెమో తప్పకుండా తీసుకురండి.",
    skip: "ఈ తేదీకి మీరు రావాల్సిన అవసరం లేదు; మీ తరఫున నేను హాజరవుతాను.",
    sign: (a) => `— ${a.nameEn}`,
  },

  "kn-IN": {
    hello: (w) => `${w}, ನಮಸ್ಕಾರ.`,
    honor: (n) => `${n} ಅವರೇ`,
    heard: "ಇಂದು ನಿಮ್ಮ ಚೆಕ್ ಬೌನ್ಸ್ ಪ್ರಕರಣದ ವಿಚಾರಣೆ ನಡೆಯಿತು.",
    next: (d, w) => `ಮುಂದಿನ ದಿನಾಂಕ ${d}. ಅಂದು ${w}.`,
    what: {
      Evidence: "ನಿಮ್ಮ ಸಾಕ್ಷ್ಯ ದಾಖಲಾಗಲಿದೆ",
      Arguments: "ವಾದ ನಡೆಯಲಿದೆ",
      "Statement of accused": "ಆರೋಪಿಯ ಹೇಳಿಕೆ ದಾಖಲಾಗಲಿದೆ",
      Judgment: "ತೀರ್ಪು ಪ್ರಕಟವಾಗುವ ಸಾಧ್ಯತೆ ಇದೆ",
      Summons: "ಸಮನ್ಸ್ ಕುರಿತು ವಿಚಾರಣೆ ನಡೆಯಲಿದೆ",
      Appearance: "ನೀವು ಖುದ್ದಾಗಿ ಹಾಜರಾಗಬೇಕು",
      "Cognizance hearing": "ಪ್ರಾಥಮಿಕ ವಿಚಾರಣೆ ನಡೆಯಲಿದೆ",
      Hearing: "ವಿಚಾರಣೆ ನಡೆಯಲಿದೆ",
      "Cross-examination": "ಪಾಟೀ ಸವಾಲು ನಡೆಯಲಿದೆ",
      Compromise: "ರಾಜಿ ಬಗ್ಗೆ ಮಾತುಕತೆ ನಡೆಯಲಿದೆ",
    },
    come: "ದಯವಿಟ್ಟು ಬೆಳಿಗ್ಗೆ 10 ಗಂಟೆಯೊಳಗೆ ನ್ಯಾಯಾಲಯಕ್ಕೆ ಬನ್ನಿ.",
    bring: "ಮೂಲ ಚೆಕ್ ಮತ್ತು ಬ್ಯಾಂಕ್ ಮೆಮೋವನ್ನು ತಪ್ಪದೇ ತನ್ನಿ.",
    skip: "ಈ ದಿನಾಂಕಕ್ಕೆ ನೀವು ಬರುವ ಅಗತ್ಯವಿಲ್ಲ; ನಿಮ್ಮ ಪರವಾಗಿ ನಾನು ಹಾಜರಾಗುತ್ತೇನೆ.",
    sign: (a) => `— ${a.nameEn}`,
  },

  "ml-IN": {
    hello: (w) => `${w}, നമസ്കാരം.`,
    honor: (n) => `ബഹുമാനപ്പെട്ട ${n}`,
    heard: "താങ്കളുടെ ചെക്ക് ബൗൺസ് കേസ് ഇന്ന് കോടതി പരിഗണിച്ചു.",
    next: (d, w) => `അടുത്ത തീയതി ${d} ആണ്. അന്ന് ${w}.`,
    what: {
      Evidence: "താങ്കളുടെ സാക്ഷിമൊഴി രേഖപ്പെടുത്തും",
      Arguments: "വാദം നടക്കും",
      "Statement of accused": "പ്രതിയുടെ മൊഴി രേഖപ്പെടുത്തും",
      Judgment: "വിധി പറയാൻ സാധ്യതയുണ്ട്",
      Summons: "സമൻസ് സംബന്ധിച്ച വാദം കേൾക്കും",
      Appearance: "താങ്കൾ നേരിട്ട് ഹാജരാകണം",
      "Cognizance hearing": "പ്രാഥമിക വാദം കേൾക്കും",
      Hearing: "കേസ് വീണ്ടും പരിഗണിക്കും",
      "Cross-examination": "എതിർവിസ്താരം നടക്കും",
      Compromise: "ഒത്തുതീർപ്പിനെക്കുറിച്ച് ചർച്ച നടക്കും",
    },
    come: "ദയവായി രാവിലെ 10 മണിക്കുള്ളിൽ കോടതിയിൽ എത്തണം.",
    bring: "ഒറിജിനൽ ചെക്കും ബാങ്ക് മെമ്മോയും നിർബന്ധമായും കൊണ്ടുവരണം.",
    skip: "ഈ തീയതിയിൽ താങ്കൾ വരേണ്ടതില്ല; താങ്കൾക്കുവേണ്ടി ഞാൻ ഹാജരാകും.",
    sign: (a) => `— ${a.nameEn}`,
  },

  "od-IN": {
    hello: (w) => `${w}, ନମସ୍କାର।`,
    honor: (n) => `ସମ୍ମାନିତ ${n}`,
    heard: "ଆଜି ଆପଣଙ୍କ ଚେକ୍ ବାଉନ୍ସ ମାମଲାର ଶୁଣାଣି ହେଲା।",
    next: (d, w) => `ପରବର୍ତ୍ତୀ ତାରିଖ ${d}, ସେଦିନ ${w}।`,
    what: {
      Evidence: "ଆପଣଙ୍କ ସାକ୍ଷ୍ୟ ନିଆଯିବ",
      Arguments: "ଯୁକ୍ତିତର୍କ ହେବ",
      "Statement of accused": "ଅଭିଯୁକ୍ତଙ୍କ ବୟାନ ନିଆଯିବ",
      Judgment: "ରାୟ ଶୁଣାଯାଇପାରେ",
      Summons: "ସମନ୍ସ ଉପରେ ଶୁଣାଣି ହେବ",
      Appearance: "ଆପଣଙ୍କୁ ନିଜେ ହାଜର ହେବାକୁ ପଡ଼ିବ",
      "Cognizance hearing": "ପ୍ରାରମ୍ଭିକ ଶୁଣାଣି ହେବ",
      Hearing: "ଶୁଣାଣି ହେବ",
      "Cross-examination": "ଜେରା ହେବ",
      Compromise: "ଆପୋଷ ବିଷୟରେ କଥାବାର୍ତ୍ତା ହେବ",
    },
    come: "ଦୟାକରି ସକାଳ 10ଟା ସୁଦ୍ଧା କୋର୍ଟରେ ପହଞ୍ଚିଯିବେ।",
    bring: "ମୂଳ ଚେକ୍ ଓ ବ୍ୟାଙ୍କ ମେମୋ ନିଶ୍ଚୟ ସାଙ୍ଗରେ ଆଣିବେ।",
    skip: "ଏହି ତାରିଖରେ ଆପଣଙ୍କୁ ଆସିବାକୁ ପଡ଼ିବ ନାହିଁ, ମୁଁ ଆପଣଙ୍କ ତରଫରୁ ହାଜର ରହିବି।",
    sign: (a) => `— ${a.nameEn}`,
  },

  "ur-IN": {
    hello: (w) => `آداب ${w}۔`,
    honor: (n) => `${n} جی`,
    heard: "آج آپ کے چیک باؤنس کے مقدمے کی سماعت ہوئی۔",
    next: (d, w) => `اگلی تاریخ ${d} ہے، اس دن ${w}۔`,
    what: {
      Evidence: "گواہی ہوگی",
      Arguments: "بحث ہوگی",
      "Statement of accused": "ملزم کا بیان ہوگا",
      Judgment: "فیصلہ سنایا جا سکتا ہے",
      Summons: "سمن پر سماعت ہوگی",
      Appearance: "حاضری ہوگی",
      "Cognizance hearing": "ابتدائی سماعت ہوگی",
      Hearing: "سماعت ہوگی",
      "Cross-examination": "جرح ہوگی",
      Compromise: "صلح کے بارے میں بات ہوگی",
    },
    come: "براہِ کرم صبح 10 بجے تک عدالت پہنچ جائیں۔",
    bring: "آپ کو گواہی دینی ہے، اس لیے اصل چیک اور بینک میمو ساتھ لائیں۔",
    skip: "اس تاریخ پر آپ کا آنا ضروری نہیں، ہم آپ کی طرف سے پیش ہو جائیں گے۔",
    sign: (a) => `— ${a.nameEn}`,
  },

  "as-IN": {
    hello: (w) => `${w}, নমস্কাৰ।`,
    honor: (n) => `শ্ৰদ্ধাৰ ${n}`,
    heard: "আজি আপোনাৰ চেক বাউন্স গোচৰৰ শুনানি হ'ল।",
    next: (d, w) => `পৰৱৰ্তী তাৰিখ ${d}; সেইদিনা ${w}।`,
    what: {
      Evidence: "আপোনাৰ সাক্ষ্য লোৱা হ'ব",
      Arguments: "যুক্তি-তৰ্ক হ'ব",
      "Statement of accused": "অভিযুক্তৰ বয়ান লোৱা হ'ব",
      Judgment: "ৰায় দিয়া হ'ব পাৰে",
      Summons: "চমনৰ বিষয়ে শুনানি হ'ব",
      Appearance: "আপুনি নিজে হাজিৰা দিব লাগিব",
      "Cognizance hearing": "প্ৰাথমিক শুনানি হ'ব",
      Hearing: "শুনানি হ'ব",
      "Cross-examination": "জেৰা হ'ব",
      Compromise: "আপোচৰ বিষয়ে আলোচনা হ'ব",
    },
    come: "অনুগ্ৰহ কৰি পুৱা ১০ বজাৰ ভিতৰত আদালতত উপস্থিত হ'ব।",
    bring: "মূল চেক আৰু বেংকৰ মেমো অৱশ্যে লগত আনিব।",
    skip: "এই তাৰিখত আপুনি অহাৰ প্ৰয়োজন নাই; আপোনাৰ হৈ মই উপস্থিত থাকিম।",
    sign: (a) => `— ${a.nameEn}`,
  },

  "en-IN": {
    hello: (w) => `Namaste ${w}.`,
    honor: (n) => `${n} ji`,
    heard: "Your cheque bounce case was heard today.",
    next: (d, w) => `The next date is ${d}, when ${w}.`,
    what: {
      Evidence: "your evidence will be recorded",
      Arguments: "arguments will be heard",
      "Statement of accused": "the accused's statement will be recorded",
      Judgment: "the judgment may be pronounced",
      Summons: "the court will take up the summons",
      Appearance: "you need to appear in person",
      "Cognizance hearing": "there will be a preliminary hearing",
      Hearing: "the case will be heard again",
      "Cross-examination": "the cross-examination will take place",
      Compromise: "the compromise will be discussed",
    },
    come: "Please reach the court by 10 am.",
    bring: "Do bring the original cheque and the bank memo.",
    skip: "You need not come on this date; I will appear on your behalf.",
    sign: (a) => `— ${a.nameEn}`,
  },
};

/** True for the languages that have no offline template and go through the LLM. */
export function needsTranslation(lang: LangCode): boolean {
  return !TEMPLATES[lang];
}

function addressee(c: CaseFile, lang: LangCode, t: Template): string {
  if (lang === "hi-IN") return t.honor(c.clientNameHi || c.clientName);
  if (c.clientNameLocal) return c.clientNameLocal;
  // Marathi shares Devanagari with Hindi, so the Hindi spelling reads naturally.
  return t.honor(lang === "mr-IN" ? c.clientNameHi || c.clientName : c.clientName);
}

export interface ClientUpdate {
  /** language the text is actually written in */
  lang: LangCode;
  text: string;
  /** false when the client's language has no template and Hindi was used instead */
  offline: boolean;
}

export function clientUpdate(c: CaseFile, h: Hearing, adv: Advocate): ClientUpdate {
  const own = TEMPLATES[c.clientLang];
  const lang: LangCode = own ? c.clientLang : "hi-IN";
  const t = own ?? TEMPLATES["hi-IN"]!;
  const key = purposeKey(h.purpose);
  const attend = ATTEND.has(key);

  const lines = [
    t.hello(addressee(c, lang, t)),
    t.heard,
    t.next(formatHearingDate(h.date, lang), t.what[key]),
    attend ? t.come : t.skip,
  ];
  if (key === "Evidence") lines.push(t.bring);

  return { lang, text: `${lines.join(" ")} ${t.sign(adv)}`, offline: !!own };
}
