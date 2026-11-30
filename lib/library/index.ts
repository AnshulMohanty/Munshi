/**
 * Munshi's legal library: verbatim statute text (NI Act Chapter XVII, BNSS s. 223) and landmark
 * Supreme Court judgments on section 138, flattened into one list for retrieval with sources.
 */
import { BNSS_SECTIONS, NI_SECTIONS, type StatuteSection } from "./ni-act";
import { JUDGMENTS, type Judgment } from "./judgments";

export interface LibraryItem {
  id: string;
  kind: "section" | "judgment";
  act?: "NI" | "BNSS";
  number?: string; // "138" etc.
  title: string;
  citation?: string;
  year?: number;
  text: string; // English
  hi?: string;
  hiSummary?: string;
  /** Amendment history and reading notes for sections. Never part of the statutory text. */
  notes?: string[];
  tags: string[];
  source: string; // URL
  verified: boolean; // true only when confirmed from a fetched source
}

export interface LibraryChunk {
  id: string;
  itemId: string;
  title: string;
  text: string;
  lang: "en" | "hi";
}

const ACT_LABEL: Record<"NI" | "BNSS", string> = {
  NI: "Negotiable Instruments Act, 1881",
  BNSS: "Bharatiya Nagarik Suraksha Sanhita, 2023",
};

const ACT_SHORT: Record<"NI" | "BNSS", string> = { NI: "NI Act", BNSS: "BNSS" };

function sectionItem(s: StatuteSection): LibraryItem {
  return {
    id: `${s.act.toLowerCase()}-${s.number.toLowerCase()}`,
    kind: "section",
    act: s.act,
    number: s.number,
    title: s.title,
    citation: `${ACT_LABEL[s.act]}, s. ${s.number}`,
    text: s.text,
    hi: s.hi,
    notes: s.notes,
    tags: s.tags,
    source: s.source,
    verified: true,
  };
}

function judgmentItem(j: Judgment): LibraryItem {
  return {
    id: j.id,
    kind: "judgment",
    title: j.name,
    citation: j.citation,
    year: j.year,
    text: j.summary,
    hiSummary: j.hiSummary,
    tags: j.tags,
    source: j.source,
    verified: true,
  };
}

export const LIBRARY: LibraryItem[] = [
  ...NI_SECTIONS.map(sectionItem),
  ...BNSS_SECTIONS.map(sectionItem),
  ...JUDGMENTS.map(judgmentItem),
];

/** Normalise "142a", "142 A", "१४२क" and similar to "142A". */
function normaliseNumber(n: string): string {
  return n
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/क/g, "A")
    .replace(/\s+/g, "")
    .toUpperCase();
}

export function findSection(act: "NI" | "BNSS", number: string): LibraryItem | undefined {
  const want = normaliseNumber(number);
  return LIBRARY.find((i) => i.kind === "section" && i.act === act && i.number === want);
}

export function findItem(id: string): LibraryItem | undefined {
  return LIBRARY.find((i) => i.id === id);
}

// ---------- chunking ----------

export const CHUNK_TARGET = 900;

/** Split points, tried in order: clause ends, then sentence ends, then commas, then any space. */
const BOUNDARIES: RegExp[] = [/[;:]\s+|—/g, /[.?!।]\s+/g, /,\s+/g, /\s+/g];

interface Piece {
  text: string;
  /** Separator placed before this piece when it joins the previous one. */
  sep: string;
}

function splitAt(text: string, re: RegExp): string[] {
  const out: string[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const end = (m.index ?? 0) + m[0].length;
    if (end <= last || end >= text.length) continue;
    out.push(text.slice(last, end).trim());
    last = end;
  }
  out.push(text.slice(last).trim());
  return out.filter((p) => p.length > 0);
}

function splitLong(text: string, max: number, level = 0): string[] {
  if (text.length <= max) return [text];
  if (level >= BOUNDARIES.length) {
    const out: string[] = [];
    for (let i = 0; i < text.length; i += max) out.push(text.slice(i, i + max));
    return out;
  }
  const parts = splitAt(text, BOUNDARIES[level]);
  if (parts.length < 2) return splitLong(text, max, level + 1);
  return parts.flatMap((p) => splitLong(p, max, level + 1));
}

/**
 * Split text into chunks of at most `max` characters. Paragraph breaks are preferred, then clause
 * and sentence boundaries; a single word longer than `max` is the only thing ever cut mid-way.
 */
export function chunkText(text: string, max = CHUNK_TARGET): string[] {
  const pieces: Piece[] = [];
  for (const para of text.split(/\n+/)) {
    const p = para.trim();
    if (!p) continue;
    splitLong(p, max).forEach((t, i) => pieces.push({ text: t, sep: i === 0 ? "\n" : " " }));
  }
  const chunks: string[] = [];
  let cur = "";
  for (const piece of pieces) {
    if (!cur) {
      cur = piece.text;
    } else if (cur.length + piece.sep.length + piece.text.length <= max) {
      cur += piece.sep + piece.text;
    } else {
      chunks.push(cur);
      cur = piece.text;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function chunkTitle(item: LibraryItem): string {
  if (item.kind === "section" && item.act && item.number) {
    return `${ACT_SHORT[item.act]} s. ${item.number}: ${item.title}`;
  }
  return item.citation ? `${item.title}, ${item.citation}` : item.title;
}

/**
 * Retrieval chunks for every library item: English text, Hindi text (official text for sections,
 * summary for judgments) and section notes, each chunked separately.
 */
export function libraryChunks(): LibraryChunk[] {
  const out: LibraryChunk[] = [];
  for (const item of LIBRARY) {
    const title = chunkTitle(item);
    const push = (kind: string, lang: "en" | "hi", text: string | undefined) => {
      if (!text) return;
      chunkText(text).forEach((t, i) =>
        out.push({ id: `${item.id}:${kind}:${i}`, itemId: item.id, title, text: t, lang }),
      );
    };
    push("en", "en", item.text);
    push("hi", "hi", item.hi ?? item.hiSummary);
    if (item.notes?.length) push("notes", "en", item.notes.map((n) => `Note: ${n}`).join("\n"));
  }
  return out;
}
