/**
 * Turns whatever a notetaker exports into TranscriptLine[]:
 * WebVTT, SRT, "[00:04] Name: text", "00:04 Name: text", "Name (00:04): text",
 * "Name: text" without times, plain paragraphs, or a JSON array of segments.
 */
import type { TranscriptLine } from "../types";

interface Seg {
  speaker: string;
  text: string;
  /** seconds from the start of the meeting, null when unknown */
  start: number | null;
}

const DEFAULT_SPEAKER = "Speaker";
/** spacing used when a transcript has no times at all */
const STEP = 6;
/** same-speaker fragments closer than this are one utterance */
const MERGE_GAP = 2;
const MERGE_MAX_CHARS = 600;

const TIME = String.raw`(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?)`;
const NAME = String.raw`([\p{L}][\p{L}\p{M}\p{N}.'’_\-]*(?:[ \t]+[\p{L}\p{N}][\p{L}\p{M}\p{N}.'’_\-]*){0,3})`;

const RE_TIME_NAME_TEXT = new RegExp(String.raw`^[\[(]?${TIME}[\])]?\s*[-–—|·•]?\s*${NAME}\s*[:：]\s*(.*)$`, "u");
const RE_NAME_TIME_TEXT = new RegExp(String.raw`^${NAME}\s*[(\[]\s*${TIME}\s*[)\]]\s*[:：\-–—]?\s*(.*)$`, "u");
const RE_NAME_TIME_HEADER = new RegExp(String.raw`^${NAME}\s+(?:[-–—|·•]\s*)?${TIME}\s*$`, "u");
const RE_TIME_TEXT = new RegExp(String.raw`^[\[(]?${TIME}[\])]?\s*[-–—|·•]?\s*(.+)$`, "u");
const RE_NAME_TEXT = new RegExp(String.raw`^${NAME}\s*[:：]\s*(.+)$`, "u");

/* ------------------------------------------------------------------ times */

/** "01:02", "1:02:03", "00:00:04,500" → seconds */
function clockToSeconds(s: string): number | null {
  const m = s.trim().match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?(?:[.,](\d+))?$/);
  if (!m) return null;
  const frac = m[4] ? Number(`0.${m[4]}`) : 0;
  return m[3] !== undefined
    ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + frac
    : Number(m[1]) * 60 + Number(m[2]) + frac;
}

function fmtAt(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(ss)}` : `${pad(m)}:${pad(ss)}`;
}

/** Fill gaps, merge same-speaker fragments under 2 s apart, format times. */
function finish(segs: Seg[]): TranscriptLine[] {
  const clean = segs
    .map((s) => ({ ...s, speaker: s.speaker.trim() || DEFAULT_SPEAKER, text: s.text.replace(/\s+/g, " ").trim() }))
    .filter((s) => s.text);
  let t = 0;
  const timed = clean.map((s, i) => {
    const start = s.start ?? (i === 0 ? 0 : t + STEP);
    t = start;
    return { ...s, start };
  });
  const out: { speaker: string; text: string; start: number; last: number }[] = [];
  for (const s of timed) {
    const prev = out[out.length - 1];
    if (
      prev &&
      prev.speaker === s.speaker &&
      s.start - prev.last < MERGE_GAP &&
      s.start >= prev.last &&
      prev.text.length + s.text.length < MERGE_MAX_CHARS
    ) {
      prev.text = /^[,.;:!?…]/.test(s.text) ? prev.text + s.text : `${prev.text} ${s.text}`;
      prev.last = s.start;
      continue;
    }
    out.push({ speaker: s.speaker, text: s.text, start: s.start, last: s.start });
  }
  return out.map((s) => ({ at: fmtAt(s.start), speaker: s.speaker, text: s.text }));
}

/* ------------------------------------------------------------------- JSON */

const SPEAKER_KEYS = ["speaker", "name", "participant", "speaker_name", "speakerName", "speaker_label", "speakerLabel", "author", "user"];
const TEXT_KEYS = ["text", "content", "transcript", "words", "sentence", "utterance", "value"];
const START_KEYS = [
  "start", "startTime", "start_time", "startMs", "start_ms", "timestamp", "offset", "offsetMs", "offset_ms", "begin", "time", "from",
];

function pick(o: Record<string, unknown>, keys: string[]): [string, unknown] | null {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== "") return [k, o[k]];
  return null;
}

function speakerOf(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "number") return `Speaker ${v}`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const n = pick(o, ["name", "displayName", "display_name", "label", "id"]);
    if (n) return speakerOf(n[1]);
  }
  return DEFAULT_SPEAKER;
}

function textOf(v: unknown): string {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) {
    const parts = v.map((w) =>
      typeof w === "string" ? w : w && typeof w === "object" ? textOf(pick(w as Record<string, unknown>, ["word", "text", "punctuated_word", "content", "value"])?.[1]) : "",
    );
    return parts.join(" ").replace(/\s+([,.;:!?…])/g, "$1");
  }
  return "";
}

type RawTime = { kind: "num"; n: number } | { kind: "clock"; s: number } | { kind: "abs"; ms: number };

function rawTime(v: unknown): RawTime | null {
  if (typeof v === "number" && Number.isFinite(v)) return { kind: "num", n: v };
  if (typeof v === "string") {
    const t = v.trim();
    if (/^\d+(\.\d+)?$/.test(t)) return { kind: "num", n: Number(t) };
    const c = clockToSeconds(t);
    if (c !== null) return { kind: "clock", s: c };
    if (/^\d{4}-\d{2}-\d{2}T/.test(t)) {
      const ms = Date.parse(t);
      if (!Number.isNaN(ms)) return { kind: "abs", ms };
    }
  }
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o.seconds === "number") return { kind: "num", n: o.seconds + (typeof o.nanos === "number" ? o.nanos / 1e9 : 0) };
  }
  return null;
}

/** more than 10 hours, if read as seconds */
const MS_THRESHOLD = 36000;

/**
 * Plain numbers may be seconds or milliseconds; decide once for the whole array.
 * Milliseconds only when the key says so (startMs, start_ms, offset_ms) or a value
 * is too large to be seconds. Wide gaps alone prove nothing: a long monologue can
 * put segments minutes apart.
 */
function numbersAreMs(nums: number[], keys: string[]): boolean {
  if (keys.some((k) => /(?:^|_|[a-z])(?:ms|Ms|MS)$|millis/.test(k))) return true;
  return nums.length > 0 && Math.max(...nums) > MS_THRESHOLD;
}

/** Segments from a JSON export (array of objects or strings). */
export function parseSegments(arr: unknown[]): TranscriptLine[] {
  if (!Array.isArray(arr)) return [];
  const rows: { speaker: string; text: string; t: RawTime | null; tKey: string | null }[] = [];
  for (const item of arr) {
    if (typeof item === "string") {
      rows.push({ speaker: DEFAULT_SPEAKER, text: item, t: null, tKey: null });
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const sp = pick(o, SPEAKER_KEYS);
    const tx = pick(o, TEXT_KEYS);
    let st = pick(o, START_KEYS);
    if (!st && tx && Array.isArray(tx[1]) && tx[1].length && typeof tx[1][0] === "object" && tx[1][0]) {
      st = pick(tx[1][0] as Record<string, unknown>, START_KEYS);
    }
    const text = tx ? textOf(tx[1]) : "";
    if (!text.trim()) continue;
    rows.push({ speaker: sp ? speakerOf(sp[1]) : DEFAULT_SPEAKER, text, t: st ? rawTime(st[1]) : null, tKey: st?.[0] ?? null });
  }
  const nums = rows.flatMap((r) => (r.t?.kind === "num" ? [r.t.n] : []));
  const ms = numbersAreMs(nums, rows.flatMap((r) => (r.t?.kind === "num" && r.tKey ? [r.tKey] : [])));
  const abs = rows.flatMap((r) => (r.t?.kind === "abs" ? [r.t.ms] : []));
  const abs0 = abs.length ? Math.min(...abs) : 0;
  return finish(
    rows.map((r) => ({
      speaker: r.speaker,
      text: r.text,
      start: !r.t ? null : r.t.kind === "num" ? (ms ? r.t.n / 1000 : r.t.n) : r.t.kind === "clock" ? r.t.s : (r.t.ms - abs0) / 1000,
    })),
  );
}

const WRAPPER_KEYS = ["segments", "transcript", "utterances", "results", "entries", "lines", "items", "monologues", "captions", "data", "messages"];

function segmentsIn(j: unknown, depth = 0): unknown[] | string | null {
  if (Array.isArray(j)) return j;
  if (!j || typeof j !== "object" || depth > 2) return null;
  const o = j as Record<string, unknown>;
  for (const k of WRAPPER_KEYS) {
    const v = o[k];
    if (Array.isArray(v)) return v;
    if (v && typeof v === "object") {
      const inner = segmentsIn(v, depth + 1);
      if (inner) return inner;
    }
    if (typeof v === "string" && v.trim()) return v;
  }
  if (typeof o.text === "string") return o.text;
  return null;
}

/* --------------------------------------------------------------- VTT / SRT */

function parseCues(text: string): TranscriptLine[] {
  const segs: Seg[] = [];
  for (const block of text.split(/\n\s*\n/)) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const ti = lines.findIndex((l) => l.includes("-->"));
    if (ti < 0) continue;
    const start = clockToSeconds(lines[ti].split("-->")[0].trim());
    let body = lines.slice(ti + 1).join(" ");
    let speaker: string | null = null;
    const voice = body.match(/<v(?:\.[^\s>]+)*\s+([^>]+)>/);
    if (voice) speaker = voice[1].trim();
    body = body.replace(/<[^>]+>/g, "").replace(/\{\\[^}]*\}/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").trim();
    if (!speaker) {
      const m = body.match(RE_NAME_TEXT);
      if (m && looksLikeName(m[1])) {
        speaker = m[1];
        body = m[2];
      } else {
        const dash = body.match(/^-\s*(.+)$/);
        if (dash) body = dash[1];
      }
    }
    segs.push({ speaker: speaker ?? DEFAULT_SPEAKER, text: body, start });
  }
  return finish(segs);
}

/* ----------------------------------------------------------- line formats */

const NOT_NAMES = new Set(["http", "https", "note", "notes", "summary", "action items", "title", "date", "time", "subject", "re", "ps"]);

function looksLikeName(s: string): boolean {
  const t = s.trim();
  if (!t || t.length > 40) return false;
  if (NOT_NAMES.has(t.toLowerCase())) return false;
  if (/^\d/.test(t)) return false;
  return t.split(/\s+/).length <= 4;
}

/** Sentence split that keeps "Rs. 500", "no. 4517", "Mr. Gupta" and "…" intact. */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  const re = /([.?!।]+)(\s+|$)/g;
  let from = 0;
  for (const m of text.matchAll(re)) {
    const end = m.index! + m[1].length;
    const before = text.slice(from, m.index!);
    const lastWord = before.split(/\s+/).pop()?.toLowerCase() ?? "";
    if (m[1] === "." && /^(rs|no|nos|mr|mrs|ms|dr|smt|shri|sri|st|vs|adv|ltd|co|a\/c|s\/o|d\/o|w\/o|r\/o|[a-z])$/.test(lastWord)) continue;
    if (/^\.{2,}$/.test(m[1])) continue;
    const piece = text.slice(from, end).trim();
    if (piece) out.push(piece);
    from = end;
  }
  const rest = text.slice(from).trim();
  if (rest) out.push(rest);
  return out;
}

function parseLines(text: string): TranscriptLine[] {
  const lines = text.split("\n").map((l) => l.trim());
  const nonEmpty = lines.filter(Boolean);
  const labelled = nonEmpty.filter((l) => {
    const a = l.match(RE_TIME_NAME_TEXT);
    if (a && looksLikeName(a[2])) return true;
    const b = l.match(RE_NAME_TIME_TEXT) ?? l.match(RE_NAME_TIME_HEADER);
    if (b && looksLikeName(b[1])) return true;
    if (RE_TIME_TEXT.test(l)) return true;
    const c = l.match(RE_NAME_TEXT);
    return !!c && looksLikeName(c[1]);
  }).length;

  if (!nonEmpty.length) return [];
  if (labelled < Math.max(1, Math.ceil(nonEmpty.length * 0.4))) {
    // plain paragraphs
    const segs: Seg[] = [];
    for (const para of text.split(/\n\s*\n|\n/)) {
      for (const s of splitSentences(para.trim())) segs.push({ speaker: DEFAULT_SPEAKER, text: s, start: null });
    }
    return finish(segs);
  }

  const segs: Seg[] = [];
  const push = (s: Seg) => segs.push(s);
  for (const l of lines) {
    if (!l) continue;
    let m = l.match(RE_TIME_NAME_TEXT);
    if (m && looksLikeName(m[2])) {
      push({ speaker: m[2], text: m[3], start: clockToSeconds(m[1]) });
      continue;
    }
    m = l.match(RE_NAME_TIME_TEXT);
    if (m && looksLikeName(m[1])) {
      push({ speaker: m[1], text: m[3], start: clockToSeconds(m[2]) });
      continue;
    }
    m = l.match(RE_NAME_TIME_HEADER);
    if (m && looksLikeName(m[1])) {
      push({ speaker: m[1], text: "", start: clockToSeconds(m[2]) });
      continue;
    }
    m = l.match(RE_TIME_TEXT);
    if (m) {
      push({ speaker: DEFAULT_SPEAKER, text: m[2], start: clockToSeconds(m[1]) });
      continue;
    }
    m = l.match(RE_NAME_TEXT);
    if (m && looksLikeName(m[1])) {
      push({ speaker: m[1], text: m[2], start: null });
      continue;
    }
    // continuation of the previous utterance
    const last = segs[segs.length - 1];
    if (last) last.text += ` ${l}`;
    else push({ speaker: DEFAULT_SPEAKER, text: l, start: null });
  }
  return finish(segs);
}

/* -------------------------------------------------------------------- API */

/** Any supported transcript export → TranscriptLine[] (at = "mm:ss", or "h:mm:ss" past an hour). */
export function parseTranscript(raw: string): TranscriptLine[] {
  const text = (raw ?? "").replace(/^﻿/, "").replace(/\r\n?/g, "\n").trim();
  if (!text) return [];
  if (/^[[{]/.test(text)) {
    try {
      const found = segmentsIn(JSON.parse(text));
      if (Array.isArray(found)) return parseSegments(found);
      if (typeof found === "string") return parseTranscript(found);
    } catch {
      // not JSON: "[00:04] Name: text" also starts with a bracket
    }
  }
  if (/^WEBVTT/.test(text) || /^\s*[\d:.,]+\s*-->\s*[\d:.,]+/m.test(text)) return parseCues(text);
  return parseLines(text);
}
