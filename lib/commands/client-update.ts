/**
 * Two-line hearing update for the litigant, in their own language.
 * Offline templates; with an AI key the server can write it for any language.
 */
import { EN_MONTHS, HI_MONTHS, HI_WEEKDAYS, EN_WEEKDAYS, weekday, type ISODate } from "../law/dates";
import type { Advocate } from "../templates/base";
import type { CaseFile, Hearing, LangCode } from "../types";

export const PURPOSE_HI: Record<string, string> = {
  Evidence: "गवाही",
  Arguments: "बहस",
  "Statement of accused": "अभियुक्त का बयान",
  Judgment: "फ़ैसले की सुनवाई",
  Summons: "सम्मन पर सुनवाई",
  Appearance: "हाज़िरी",
  "Cognizance hearing": "संज्ञान पर सुनवाई",
  Hearing: "सुनवाई",
};

const PURPOSE_BN: Record<string, string> = {
  Evidence: "সাক্ষ্যগ্রহণ হবে",
  Arguments: "সওয়াল-জবাব হবে",
  "Statement of accused": "অভিযুক্তের জবানবন্দি হবে",
  Judgment: "রায় ঘোষণা হতে পারে",
  Summons: "সমনের শুনানি হবে",
  Appearance: "হাজিরা দিতে হবে",
  "Cognizance hearing": "শুনানি হবে",
  Hearing: "শুনানি হবে",
};

const BN_MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const bnNum = (n: number) => String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

function parts(iso: ISODate) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
}

export function clientUpdate(c: CaseFile, h: Hearing, adv: Advocate): { lang: LangCode; text: string } {
  const { y, m, d } = parts(h.date);
  const wd = weekday(h.date);

  if (c.clientLang === "hi-IN") {
    const purpose = PURPOSE_HI[h.purpose] ?? "सुनवाई";
    const bring = h.purpose === "Evidence" ? " आपको गवाही देनी है, इसलिए मूल चेक और बैंक मेमो साथ लाएँ।" : "";
    return {
      lang: "hi-IN",
      text: `नमस्ते ${c.clientNameHi} जी। आज आपके चेक बाउंस मामले की सुनवाई हुई। अगली तारीख ${d} ${HI_MONTHS[m - 1]} ${y}, ${HI_WEEKDAYS[wd]} है, उस दिन ${purpose} होगी। कृपया सुबह 10 बजे कचहरी पहुँचें।${bring} — ${adv.name}, अधिवक्ता`,
    };
  }
  if (c.clientLang === "bn-IN") {
    const name = c.clientNameLocal ?? c.clientName;
    return {
      lang: "bn-IN",
      text: `নমস্কার ${name}। আজ আপনার চেক বাউন্স মামলার শুনানি হয়েছে। পরের তারিখ ${bnNum(d)} ${BN_MONTHS[m - 1]} ${bnNum(y)}, সেদিন ${PURPOSE_BN[h.purpose] ?? "শুনানি হবে"}। অনুগ্রহ করে সকাল ১০টায় আদালতে পৌঁছাবেন। — অ্যাডভোকেট অঞ্জলি মিশ্র`,
    };
  }
  return {
    lang: "en-IN",
    text: `Namaste ${c.clientName}. Your cheque bounce case was heard today. The next date is ${EN_WEEKDAYS[wd]}, ${d} ${EN_MONTHS[m - 1]} ${y}, for ${h.purpose.toLowerCase()}. Please reach the court by 10 am. — ${adv.nameEn}`,
  };
}
