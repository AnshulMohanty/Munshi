import type { ISODate } from "./law/dates";

/** The 22 languages of the Eighth Schedule, plus English. Odia keeps Sarvam's "od-IN". */
export type LangCode =
  | "hi-IN" | "bn-IN" | "mr-IN" | "en-IN" | "ta-IN" | "te-IN"
  | "gu-IN" | "kn-IN" | "ml-IN" | "pa-IN" | "od-IN"
  | "ur-IN" | "as-IN" | "ne-IN" | "sa-IN" | "mai-IN" | "kok-IN"
  | "doi-IN" | "brx-IN" | "ks-IN" | "sd-IN" | "mni-IN" | "sat-IN";

export const LANG_LABEL: Record<LangCode, string> = {
  "hi-IN": "Hindi",
  "bn-IN": "Bengali",
  "mr-IN": "Marathi",
  "en-IN": "English",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "gu-IN": "Gujarati",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "pa-IN": "Punjabi",
  "od-IN": "Odia",
  "ur-IN": "Urdu",
  "as-IN": "Assamese",
  "ne-IN": "Nepali",
  "sa-IN": "Sanskrit",
  "mai-IN": "Maithili",
  "kok-IN": "Konkani",
  "doi-IN": "Dogri",
  "brx-IN": "Bodo",
  "ks-IN": "Kashmiri",
  "sd-IN": "Sindhi",
  "mni-IN": "Manipuri",
  "sat-IN": "Santali",
};

export type FieldKey =
  | "complainantName" | "complainantFather" | "complainantAddress"
  | "accusedName" | "accusedFather" | "accusedAddress"
  | "debtNature"
  | "chequeNo" | "amount" | "chequeDate" | "draweeBank"
  | "payeeBank" | "presentedDate" | "memoDate" | "memoReceivedDate" | "dishonourReason"
  | "noticeSentDate" | "noticeServedDate"
  | "court" | "courtDistrict" | "payeeDistrict";

export type FieldKind = "text" | "date" | "money" | "id";

export interface FieldMeta {
  key: FieldKey;
  label: string;
  labelHi: string;
  kind: FieldKind;
  group: "parties" | "cheque" | "dates" | "court";
  critical?: boolean;
}

export const FIELDS: FieldMeta[] = [
  { key: "complainantName", label: "Complainant", labelHi: "परिवादी", kind: "text", group: "parties" },
  { key: "complainantFather", label: "Son/daughter of", labelHi: "पिता", kind: "text", group: "parties" },
  { key: "complainantAddress", label: "Address", labelHi: "पता", kind: "text", group: "parties" },
  { key: "accusedName", label: "Accused", labelHi: "अभियुक्त", kind: "text", group: "parties" },
  { key: "accusedFather", label: "Son/daughter of", labelHi: "पिता", kind: "text", group: "parties" },
  { key: "accusedAddress", label: "Address", labelHi: "पता", kind: "text", group: "parties" },
  { key: "debtNature", label: "Debt", labelHi: "देनदारी", kind: "text", group: "parties" },
  { key: "chequeNo", label: "Cheque no.", labelHi: "चेक संख्या", kind: "id", group: "cheque", critical: true },
  { key: "amount", label: "Amount", labelHi: "राशि", kind: "money", group: "cheque", critical: true },
  { key: "chequeDate", label: "Cheque date", labelHi: "चेक दिनांक", kind: "date", group: "cheque", critical: true },
  { key: "draweeBank", label: "Drawn on", labelHi: "आहरित बैंक", kind: "text", group: "cheque" },
  { key: "payeeBank", label: "Presented at", labelHi: "प्रस्तुत बैंक", kind: "text", group: "cheque" },
  { key: "dishonourReason", label: "Return reason", labelHi: "अनादरण कारण", kind: "text", group: "cheque" },
  { key: "presentedDate", label: "Presented", labelHi: "प्रस्तुत", kind: "date", group: "dates", critical: true },
  { key: "memoDate", label: "Bank memo", labelHi: "बैंक मेमो", kind: "date", group: "dates", critical: true },
  { key: "memoReceivedDate", label: "Memo received", labelHi: "मेमो प्राप्त", kind: "date", group: "dates", critical: true },
  { key: "noticeSentDate", label: "Notice sent", labelHi: "नोटिस प्रेषित", kind: "date", group: "dates", critical: true },
  { key: "noticeServedDate", label: "Notice served", labelHi: "नोटिस तामील", kind: "date", group: "dates", critical: true },
  { key: "court", label: "Court", labelHi: "न्यायालय", kind: "text", group: "court" },
  { key: "courtDistrict", label: "Court district", labelHi: "न्यायालय जनपद", kind: "text", group: "court" },
  { key: "payeeDistrict", label: "Payee bank district", labelHi: "बैंक जनपद", kind: "text", group: "court" },
];

export const FIELD_META: Record<FieldKey, FieldMeta> = Object.fromEntries(
  FIELDS.map((f) => [f.key, f]),
) as Record<FieldKey, FieldMeta>;

export interface Evidence {
  quote: string;
  at?: string; // mm:ss in the meeting
}

export interface Fact {
  value: string | null;
  evidence?: Evidence;
  /** low = unclear in the transcript or not yet read back */
  confidence?: "high" | "low";
  prev?: string | null;
  changedAt?: number;
}

export type Facts = Record<FieldKey, Fact>;

export interface TranscriptLine {
  at: string;
  /** "Advocate" / "Client" for our own meetings; any name for imported ones */
  speaker: string;
  text: string;
}

export interface Hearing {
  id: string;
  date: ISODate;
  purpose: string;
  purposeHi: string;
  createdAt: number;
}

export type DocKind =
  | "notice" | "complaint" | "condonation"
  | "interim" | "affidavit" | "vakalatnama";

/** Language a court document is drafted in. */
export type DocLang = "hi" | "en";

export interface DraftDoc {
  kind: DocKind;
  createdAt: number;
  /** narrative paragraphs written by the AI (formal Hindi with {{placeholders}}) */
  ai?: Partial<Record<string, string>>;
}

export interface ClientNote {
  id: string;
  lang: LangCode;
  text: string;
  createdAt: number;
  status: "draft" | "sent" | "played";
  channel: "preview" | "whatsapp";
}

export interface CaseFile {
  id: string;
  title: string;
  clientName: string;
  clientNameHi: string;
  /** greeting form of the name in the client's own script, when not Hindi */
  clientNameLocal?: string;
  clientPhone: string;
  clientLang: LangCode;
  aliases: string[];
  stage: "notice" | "complaint" | "filed";
  filedOn?: ISODate;
  imported: boolean;
  facts: Facts;
  transcript: TranscriptLine[];
  meetingTitle: string;
  meetingWhen: string;
  docs: DraftDoc[];
  hearings: Hearing[];
  delayReason?: { said: string; hi: string; en?: string };
  notes: ClientNote[];
  /** language the court documents are drafted in (default Hindi) */
  docLang?: DocLang;
  /** facts pulled from the meeting, waiting for the advocate to import them */
  extracted?: Partial<Facts>;
  /** where the case came from */
  source?: "demo" | "wispr" | "upload" | "manual";
  updatedAt?: number;
}
