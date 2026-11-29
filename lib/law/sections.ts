/**
 * Citation guard and old-law → new-law mapper.
 * Munshi only cites sections on this list. Anything else is flagged and
 * blocks approval: the product never invents law.
 */
import { devanagariToAsciiDigits } from "./hindi";

export interface SectionInfo {
  id: string;
  act: string;
  actHi: string;
  section: string;
  sectionHi: string;
  title: string;
  summary: string;
}

export const ALLOWED_SECTIONS: SectionInfo[] = [
  {
    id: "NI-138", act: "Negotiable Instruments Act, 1881", actHi: "परक्राम्य लिखत अधिनियम, 1881",
    section: "138", sectionHi: "138",
    title: "Dishonour of cheque for insufficiency of funds",
    summary: "Offence when a cheque issued for a legally enforceable debt is returned unpaid, provided it was presented within validity, notice was sent within 30 days of the bank's information, and the drawer failed to pay within 15 days of receiving the notice.",
  },
  {
    id: "NI-139", act: "Negotiable Instruments Act, 1881", actHi: "परक्राम्य लिखत अधिनियम, 1881",
    section: "139", sectionHi: "139",
    title: "Presumption in favour of holder",
    summary: "It is presumed, unless the contrary is proved, that the holder of a cheque received it in discharge, in whole or in part, of a debt or other liability.",
  },
  {
    id: "NI-141", act: "Negotiable Instruments Act, 1881", actHi: "परक्राम्य लिखत अधिनियम, 1881",
    section: "141", sectionHi: "141",
    title: "Offences by companies",
    summary: "Where the drawer is a company, every person in charge of and responsible for its business is also liable.",
  },
  {
    id: "NI-142", act: "Negotiable Instruments Act, 1881", actHi: "परक्राम्य लिखत अधिनियम, 1881",
    section: "142", sectionHi: "142",
    title: "Cognizance of offences",
    summary: "Complaint in writing by the payee within one month of the cause of action; the court may condone delay for sufficient cause (proviso). Jurisdiction lies where the payee's bank branch is situated.",
  },
  {
    id: "NI-143A", act: "Negotiable Instruments Act, 1881", actHi: "परक्राम्य लिखत अधिनियम, 1881",
    section: "143A", sectionHi: "143क",
    title: "Power to direct interim compensation",
    summary: "The court may order the drawer to pay interim compensation of up to 20% of the cheque amount: in a summary or summons trial once the accused pleads not guilty, otherwise on framing of charge. Payable within 60 days of the order (extendable by up to 30 days); refundable with interest if the accused is acquitted.",
  },
  {
    id: "NI-145", act: "Negotiable Instruments Act, 1881", actHi: "परक्राम्य लिखत अधिनियम, 1881",
    section: "145", sectionHi: "145",
    title: "Evidence on affidavit",
    summary: "The complainant's evidence may be given on affidavit and read in evidence in any inquiry, trial or other proceeding.",
  },
  {
    id: "NI-147", act: "Negotiable Instruments Act, 1881", actHi: "परक्राम्य लिखत अधिनियम, 1881",
    section: "147", sectionHi: "147",
    title: "Offences to be compoundable",
    summary: "Every offence under the Act is compoundable, notwithstanding anything in the Code of Criminal Procedure.",
  },
  {
    id: "BNSS-223", act: "Bharatiya Nagarik Suraksha Sanhita, 2023", actHi: "भारतीय नागरिक सुरक्षा संहिता, 2023",
    section: "223", sectionHi: "223",
    title: "Examination of complainant",
    summary: "Replaces S.200 CrPC from 1 July 2024. The magistrate examines the complainant, and must give the accused an opportunity of being heard before taking cognizance.",
  },
];

/** Section numbers the scanner accepts, kept in step with the list above. */
const ALLOWED_NUMBERS = new Set(ALLOWED_SECTIONS.map((s) => s.section.toLowerCase()));

/** Old criminal law → new (in force 1 July 2024). Small, high-confidence subset. */
export const LAW_MAP: { from: string; to: string; topic: string }[] = [
  { from: "CrPC 200", to: "BNSS 223", topic: "Complaint to magistrate" },
  { from: "CrPC 154", to: "BNSS 173", topic: "FIR" },
  { from: "CrPC 156(3)", to: "BNSS 175(3)", topic: "Magistrate-directed investigation" },
  { from: "CrPC 125", to: "BNSS 144", topic: "Maintenance" },
  { from: "CrPC 438", to: "BNSS 482", topic: "Anticipatory bail" },
  { from: "CrPC 439", to: "BNSS 483", topic: "Bail by Sessions/High Court" },
  { from: "CrPC 482", to: "BNSS 528", topic: "Inherent powers of High Court" },
  { from: "IPC 420", to: "BNS 318(4)", topic: "Cheating" },
  { from: "IPC 406", to: "BNS 316(2)", topic: "Criminal breach of trust" },
  { from: "IPC 302", to: "BNS 103(1)", topic: "Murder" },
  { from: "IPC 498A", to: "BNS 85", topic: "Cruelty by husband or relatives" },
];

export function mapOldSection(act: string, num: string): { from: string; to: string; topic: string } | null {
  const key = `${act.toUpperCase()} ${num.toUpperCase()}`.replace(/\s+/g, " ").trim();
  return LAW_MAP.find((m) => m.from.toUpperCase() === key || m.from.toUpperCase().startsWith(key + "(")) ?? null;
}

export interface CitationHit {
  raw: string;
  number: string;
  allowed: boolean;
  index: number;
}

// A suffix letter (143A / 143क) counts only when it stands alone, so "धारा 420 के" stays 420.
const CITE_RE = /(धारा|धाराओं|section|sec\.?|s\.|u\/s)\s*([0-9०-९]{1,3})(?:\s?([A-Za-z]|क)(?![\p{L}\p{M}]))?/giu;

/** Scan free text (AI-written or dictated) for section citations. */
export function scanCitations(text: string): CitationHit[] {
  const hits: CitationHit[] = [];
  for (const m of text.matchAll(CITE_RE)) {
    const num = (devanagariToAsciiDigits(m[2]) + (m[3] ?? "")).replace("क", "a").toLowerCase();
    hits.push({ raw: m[0], number: num, allowed: ALLOWED_NUMBERS.has(num), index: m.index ?? 0 });
  }
  return hits;
}

export function guardText(text: string): { ok: boolean; bad: CitationHit[] } {
  const bad = scanCitations(text).filter((h) => !h.allowed);
  return { ok: bad.length === 0, bad };
}

export function sectionById(id: string): SectionInfo | undefined {
  return ALLOWED_SECTIONS.find((s) => s.id === id);
}
