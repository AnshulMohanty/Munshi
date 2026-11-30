/**
 * The 22 Eighth-Schedule languages plus English: names, scripts, and which
 * voice and text paths Munshi has for each.
 *
 * Speaker counts are first-language speakers from the 2011 Census
 * (Statement 1, scheduled languages). 1 cr = 10 million, 1 lakh = 100,000.
 */
import type { LangCode } from "../types";

export interface LangInfo {
  code: LangCode;
  /** English name */
  name: string;
  /** endonym, in its own script */
  native: string;
  script: string;
  /** one characteristic letter of the script, for tiles and badges */
  glyph: string;
  /** approximate first-language speakers, 2011 Census */
  speakers: string;
  /** main states and union territories */
  regions: string[];
  /** BCP-47 locale for Intl (Odia is "or-IN" here, "od-IN" at Sarvam) */
  intl: string;
  dir: "ltr" | "rtl";
  /** Sarvam Bulbul text-to-speech code, or null when Bulbul has no voice */
  tts: LangCode | null;
  /** Sarvam Saaras v3 speech-to-text */
  stt: boolean;
  /** Chrome Web Speech API recognition locale, or null */
  webSpeech: string | null;
  /** an offline client-update template ships for it */
  offline: boolean;
  /** CSS font-family hint */
  fontVar: string;
  /** "Your next hearing is on 14 January. Please reach the court by 10 am." */
  sample: string;
}

const DEVA = "var(--font-deva)";
const BENG = "var(--font-beng)";
const ARAB = "var(--font-arab)";

export const LANGUAGES: LangInfo[] = [
  {
    code: "hi-IN", name: "Hindi", native: "हिन्दी", script: "Devanagari", glyph: "अ",
    speakers: "52.8 cr", regions: ["Uttar Pradesh", "Bihar", "Madhya Pradesh", "Rajasthan", "Delhi"],
    intl: "hi-IN", dir: "ltr", tts: "hi-IN", stt: true, webSpeech: "hi-IN", offline: true, fontVar: DEVA,
    sample: "आपकी अगली सुनवाई 14 जनवरी को है। कृपया सुबह 10 बजे तक कचहरी पहुँच जाएँ।",
  },
  {
    code: "bn-IN", name: "Bengali", native: "বাংলা", script: "Bengali", glyph: "অ",
    speakers: "9.7 cr", regions: ["West Bengal", "Tripura", "Assam (Barak Valley)"],
    intl: "bn-IN", dir: "ltr", tts: "bn-IN", stt: true, webSpeech: "bn-IN", offline: true, fontVar: BENG,
    sample: "আপনার পরের শুনানি ১৪ জানুয়ারি। অনুগ্রহ করে সকাল ১০টার মধ্যে আদালতে পৌঁছে যাবেন।",
  },
  {
    code: "mr-IN", name: "Marathi", native: "मराठी", script: "Devanagari", glyph: "ळ",
    speakers: "8.3 cr", regions: ["Maharashtra", "Goa"],
    intl: "mr-IN", dir: "ltr", tts: "mr-IN", stt: true, webSpeech: "mr-IN", offline: true, fontVar: DEVA,
    sample: "तुमची पुढील सुनावणी 14 जानेवारीला आहे. कृपया सकाळी 10 वाजेपर्यंत कोर्टात पोहोचा.",
  },
  {
    code: "te-IN", name: "Telugu", native: "తెలుగు", script: "Telugu", glyph: "అ",
    speakers: "8.1 cr", regions: ["Andhra Pradesh", "Telangana"],
    intl: "te-IN", dir: "ltr", tts: "te-IN", stt: true, webSpeech: "te-IN", offline: true, fontVar: "var(--font-telu)",
    sample: "మీ తదుపరి విచారణ జనవరి 14న జరుగుతుంది. దయచేసి ఉదయం 10 గంటలకల్లా కోర్టుకు చేరుకోండి.",
  },
  {
    code: "ta-IN", name: "Tamil", native: "தமிழ்", script: "Tamil", glyph: "அ",
    speakers: "6.9 cr", regions: ["Tamil Nadu", "Puducherry"],
    intl: "ta-IN", dir: "ltr", tts: "ta-IN", stt: true, webSpeech: "ta-IN", offline: true, fontVar: "var(--font-taml)",
    sample: "உங்கள் அடுத்த விசாரணை ஜனவரி 14 அன்று நடைபெறும். தயவுசெய்து காலை 10 மணிக்குள் நீதிமன்றத்திற்கு வந்துவிடுங்கள்.",
  },
  {
    code: "gu-IN", name: "Gujarati", native: "ગુજરાતી", script: "Gujarati", glyph: "અ",
    speakers: "5.5 cr", regions: ["Gujarat", "Dadra & Nagar Haveli and Daman & Diu"],
    intl: "gu-IN", dir: "ltr", tts: "gu-IN", stt: true, webSpeech: "gu-IN", offline: true, fontVar: "var(--font-gujr)",
    sample: "તમારી આગામી સુનાવણી 14 જાન્યુઆરીએ છે. કૃપા કરીને સવારે 10 વાગ્યા સુધીમાં કોર્ટમાં પહોંચી જજો.",
  },
  {
    code: "ur-IN", name: "Urdu", native: "اردو", script: "Perso-Arabic", glyph: "ا",
    speakers: "5.1 cr", regions: ["Uttar Pradesh", "Bihar", "Telangana", "Maharashtra", "Karnataka", "Jammu & Kashmir"],
    intl: "ur-IN", dir: "rtl", tts: null, stt: true, webSpeech: "ur-IN", offline: true, fontVar: ARAB,
    sample: "آپ کی اگلی سماعت 14 جنوری کو ہے۔ براہِ کرم صبح 10 بجے تک عدالت پہنچ جائیں۔",
  },
  {
    code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ", script: "Kannada", glyph: "ಅ",
    speakers: "4.4 cr", regions: ["Karnataka"],
    intl: "kn-IN", dir: "ltr", tts: "kn-IN", stt: true, webSpeech: "kn-IN", offline: true, fontVar: "var(--font-knda)",
    sample: "ನಿಮ್ಮ ಮುಂದಿನ ವಿಚಾರಣೆ ಜನವರಿ 14ರಂದು ನಡೆಯಲಿದೆ. ದಯವಿಟ್ಟು ಬೆಳಿಗ್ಗೆ 10 ಗಂಟೆಯೊಳಗೆ ನ್ಯಾಯಾಲಯಕ್ಕೆ ಬನ್ನಿ.",
  },
  {
    code: "od-IN", name: "Odia", native: "ଓଡ଼ିଆ", script: "Odia", glyph: "ଅ",
    speakers: "3.8 cr", regions: ["Odisha"],
    intl: "or-IN", dir: "ltr", tts: "od-IN", stt: true, webSpeech: null, offline: true, fontVar: "var(--font-orya)",
    sample: "ଆପଣଙ୍କ ପରବର୍ତ୍ତୀ ଶୁଣାଣି 14 ଜାନୁଆରୀରେ ହେବ। ଦୟାକରି ସକାଳ 10ଟା ସୁଦ୍ଧା କୋର୍ଟରେ ପହଞ୍ଚିଯିବେ।",
  },
  {
    code: "ml-IN", name: "Malayalam", native: "മലയാളം", script: "Malayalam", glyph: "അ",
    speakers: "3.5 cr", regions: ["Kerala", "Lakshadweep", "Puducherry (Mahe)"],
    intl: "ml-IN", dir: "ltr", tts: "ml-IN", stt: true, webSpeech: "ml-IN", offline: true, fontVar: "var(--font-mlym)",
    sample: "താങ്കളുടെ കേസ് ഇനി ജനുവരി 14-ന് പരിഗണിക്കും. ദയവായി രാവിലെ 10 മണിക്കുള്ളിൽ കോടതിയിൽ എത്തണം.",
  },
  {
    code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ", script: "Gurmukhi", glyph: "ਅ",
    speakers: "3.3 cr", regions: ["Punjab", "Haryana", "Delhi", "Chandigarh"],
    intl: "pa-IN", dir: "ltr", tts: "pa-IN", stt: true, webSpeech: null, offline: true, fontVar: "var(--font-guru)",
    sample: "ਤੁਹਾਡੀ ਅਗਲੀ ਸੁਣਵਾਈ 14 ਜਨਵਰੀ ਨੂੰ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਸਵੇਰੇ 10 ਵਜੇ ਤੱਕ ਅਦਾਲਤ ਪਹੁੰਚ ਜਾਣਾ ਜੀ।",
  },
  {
    code: "as-IN", name: "Assamese", native: "অসমীয়া", script: "Assamese", glyph: "ৰ",
    speakers: "1.5 cr", regions: ["Assam"],
    intl: "as-IN", dir: "ltr", tts: null, stt: true, webSpeech: null, offline: true, fontVar: BENG,
    sample: "আপোনাৰ পৰৱৰ্তী শুনানি ১৪ জানুৱাৰীত হ'ব। অনুগ্ৰহ কৰি পুৱা ১০ বজাৰ ভিতৰত আদালতত উপস্থিত হ'ব।",
  },
  {
    code: "mai-IN", name: "Maithili", native: "मैथिली", script: "Devanagari", glyph: "मै",
    speakers: "1.4 cr", regions: ["Bihar", "Jharkhand"],
    intl: "mai-IN", dir: "ltr", tts: null, stt: true, webSpeech: null, offline: false, fontVar: DEVA,
    sample: "अहाँक अगिला सुनवाई 14 जनवरी केँ अछि। कृपया भोर 10 बजे धरि कचहरी पहुँचि जाउ।",
  },
  {
    code: "sat-IN", name: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ", script: "Ol Chiki", glyph: "ᱚ",
    speakers: "74 lakh", regions: ["Jharkhand", "West Bengal", "Odisha"],
    intl: "sat-Olck-IN", dir: "ltr", tts: null, stt: true, webSpeech: null, offline: false, fontVar: "var(--font-olck)",
    sample: "ᱟᱢᱟᱜ ᱛᱟᱭᱚᱢ ᱥᱩᱱᱟᱣᱟᱭ ᱡᱟᱱᱣᱟᱨᱤ 14 ᱨᱮ ᱠᱟᱱᱟ᱾ ᱫᱟᱭᱟ ᱠᱟᱛᱮ ᱥᱮᱛᱟᱜ 10 ᱵᱟᱡᱮ ᱞᱟᱦᱟ ᱨᱮ ᱠᱚᱪᱦᱟᱨᱤ ᱥᱮᱴᱮᱨ ᱢᱮ᱾",
  },
  {
    code: "ks-IN", name: "Kashmiri", native: "کٲشُر", script: "Perso-Arabic", glyph: "ۄ",
    speakers: "68 lakh", regions: ["Jammu & Kashmir"],
    intl: "ks-Arab-IN", dir: "rtl", tts: null, stt: true, webSpeech: null, offline: false, fontVar: ARAB,
    sample: "تُہٕنز اگلی شنوائی چھےٚ 14 جنوری۔ مہربٲنی کٔرِتھ واتِو صُبحٕ 10 بجہِ تام عدالتس۔",
  },
  {
    code: "ne-IN", name: "Nepali", native: "नेपाली", script: "Devanagari", glyph: "ने",
    speakers: "29 lakh", regions: ["Sikkim", "West Bengal (Darjeeling)", "Assam"],
    intl: "ne-IN", dir: "ltr", tts: null, stt: true, webSpeech: "ne-NP", offline: false, fontVar: DEVA,
    sample: "तपाईंको अर्को सुनुवाइ जनवरी 14 मा हुनेछ। कृपया बिहान 10 बजेभित्र अदालत आइपुग्नुहोला।",
  },
  {
    // Sindhi is written in both Perso-Arabic and Devanagari in India. We use
    // Devanagari: ICU resolves sd-IN to it, and clients who read Hindi can
    // read the Hindi fallback in the same script.
    code: "sd-IN", name: "Sindhi", native: "सिन्धी", script: "Devanagari", glyph: "ॻ",
    speakers: "28 lakh", regions: ["Gujarat", "Maharashtra", "Rajasthan"],
    intl: "sd-Deva-IN", dir: "ltr", tts: null, stt: true, webSpeech: null, offline: false, fontVar: DEVA,
    sample: "तव्हां जी ईंदड़ सुणवाई 14 जनवरीअ ते आहे। मेहरबानी करे सुबुह जो 10 वॻे ताईं कोर्ट पहुची वञो।",
  },
  {
    code: "doi-IN", name: "Dogri", native: "डोगरी", script: "Devanagari", glyph: "डो",
    speakers: "26 lakh", regions: ["Jammu & Kashmir", "Himachal Pradesh"],
    intl: "doi-IN", dir: "ltr", tts: null, stt: true, webSpeech: null, offline: false, fontVar: DEVA,
    sample: "तुंदी अगली सुनवाई 14 जनवरी गी ऐ। किरपा करियै सवेरे 10 बजे तगर अदालत पुज्जी जाओ।",
  },
  {
    code: "kok-IN", name: "Konkani", native: "कोंकणी", script: "Devanagari", glyph: "को",
    speakers: "23 lakh", regions: ["Goa", "Karnataka (coast)", "Maharashtra (Konkan)"],
    intl: "kok-IN", dir: "ltr", tts: null, stt: true, webSpeech: null, offline: false, fontVar: DEVA,
    sample: "तुमची फुडली सुनावणी 14 जानेवारीक आसा. उपकार करून सकाळीं 10 वरांमेरेन कोर्टांत पावात.",
  },
  {
    code: "mni-IN", name: "Manipuri", native: "ꯃꯤꯇꯩꯂꯣꯟ", script: "Meetei Mayek", glyph: "ꯑ",
    speakers: "18 lakh", regions: ["Manipur", "Assam", "Tripura"],
    intl: "mni-Mtei-IN", dir: "ltr", tts: null, stt: true, webSpeech: null, offline: false, fontVar: "var(--font-mtei)",
    sample: "ꯑꯗꯣꯃꯒꯤ ꯃꯊꯪꯒꯤ ꯍꯤꯌꯔꯤꯡ ꯖꯥꯅꯨꯋꯥꯔꯤ 14 ꯗ ꯂꯩ꯫ ꯆꯥꯟꯕꯤꯗꯨꯅ ꯑꯌꯨꯛ ꯄꯨꯡ 10 ꯒꯤ ꯃꯃꯥꯡꯗ ꯀꯣꯔꯠꯇ ꯂꯥꯛꯄꯤꯌꯨ꯫",
  },
  {
    code: "brx-IN", name: "Bodo", native: "बर’", script: "Devanagari", glyph: "ब",
    speakers: "15 lakh", regions: ["Assam (Bodoland)"],
    intl: "brx-IN", dir: "ltr", tts: null, stt: true, webSpeech: null, offline: false, fontVar: DEVA,
    sample: "नोंथांनि उननि सुनानिआ जानुवारी 14 आव जागोन। अननानै फुंनि 10 बाजिनि सिगाङाव आदालताव फैनो।",
  },
  {
    code: "sa-IN", name: "Sanskrit", native: "संस्कृतम्", script: "Devanagari", glyph: "ऋ",
    speakers: "25 thousand", regions: ["Uttarakhand", "Himachal Pradesh", "All India"],
    intl: "sa-IN", dir: "ltr", tts: null, stt: true, webSpeech: null, offline: false, fontVar: DEVA,
    sample: "भवतः अभियोगस्य अग्रिमं श्रवणं जनवरीमासस्य 14 दिनाङ्के भविष्यति। कृपया प्रातः दशवादनात् पूर्वं न्यायालयं प्राप्नोतु।",
  },
  {
    code: "en-IN", name: "English", native: "English", script: "Latin", glyph: "A",
    speakers: "2.6 lakh", regions: ["All India"],
    intl: "en-IN", dir: "ltr", tts: "en-IN", stt: true, webSpeech: "en-IN", offline: true, fontVar: "var(--font-sans)",
    sample: "Your next hearing is on 14 January. Please reach the court by 10 am.",
  },
];

export const LANG: Record<LangCode, LangInfo> = Object.fromEntries(
  LANGUAGES.map((l) => [l.code, l]),
) as Record<LangCode, LangInfo>;

/** Unicode blocks for each `script` value above. */
const SCRIPT_CHARS: Record<string, string> = {
  Latin: "A-Za-z",
  Devanagari: "\\u0900-\\u097F\\uA8E0-\\uA8FF",
  Bengali: "\\u0980-\\u09FF",
  Assamese: "\\u0980-\\u09FF",
  Gurmukhi: "\\u0A00-\\u0A7F",
  Gujarati: "\\u0A80-\\u0AFF",
  Odia: "\\u0B00-\\u0B7F",
  Tamil: "\\u0B80-\\u0BFF",
  Telugu: "\\u0C00-\\u0C7F",
  Kannada: "\\u0C80-\\u0CFF",
  Malayalam: "\\u0D00-\\u0D7F",
  "Perso-Arabic": "\\u0600-\\u06FF\\u0750-\\u077F",
  "Ol Chiki": "\\u1C50-\\u1C7F",
  "Meetei Mayek": "\\uABC0-\\uABFF\\uAAE0-\\uAAFF",
};

/**
 * True when every letter in `text` belongs to the script of `lang`
 * (spaces, digits, punctuation and joiners are ignored).
 */
export function isInScript(text: string, lang: LangCode): boolean {
  const chars = SCRIPT_CHARS[LANG[lang].script];
  const letters = text.replace(/[\s\d.,:;'’\-‌‍،]/g, "");
  return letters.length > 0 && new RegExp(`^[${chars}]+$`).test(letters);
}
