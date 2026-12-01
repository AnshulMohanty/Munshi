import "server-only";
import type postgres from "postgres";
import { sql, vec } from "./db";
import { embed, embedStatus } from "./embed";
import { renderFor } from "../derive";
import { paraText } from "../templates";
import { searchKey } from "../i18n/translit";
import { fmtDot, type ISODate } from "../law/dates";
import { formatINR } from "../law/hindi";
import { FIELDS, LANG_LABEL, type CaseFile } from "../types";
import { LIBRARY, libraryChunks } from "../library";

/** One searchable passage. `ref` points back to where it came from (a timestamp, a doc kind, a hearing date). */
export interface ChunkIn {
  source: "case" | "fact" | "transcript" | "doc" | "hearing" | "note" | "meeting" | "law" | "judgment";
  ref: string | null;
  title: string;
  body: string;
  lang: string | null;
}

const MAX = 900;

function pack(parts: string[], max = MAX): string[] {
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if (cur && (cur + "\n" + p).length > max) {
      out.push(cur);
      cur = p;
    } else cur = cur ? `${cur}\n${p}` : p;
  }
  if (cur) out.push(cur);
  return out;
}

/** Everything about a case that someone might later search for, as passages. */
export function chunksForCase(c: CaseFile, asOf: ISODate): ChunkIn[] {
  const out: ChunkIn[] = [];
  const v = (k: keyof CaseFile["facts"]) => c.facts[k]?.value ?? null;
  const amount = v("amount");

  out.push({
    source: "case",
    ref: null,
    title: c.title,
    lang: null,
    body: [
      `${c.title}. Client ${c.clientName} (${c.clientNameHi}${c.clientNameLocal ? `, ${c.clientNameLocal}` : ""}), speaks ${LANG_LABEL[c.clientLang] ?? c.clientLang}.`,
      v("accusedName") ? `Accused: ${v("accusedName")}.` : "",
      amount ? `Cheque amount ₹${formatINR(Number(amount))}.` : "",
      v("chequeNo") ? `Cheque no. ${v("chequeNo")}.` : "",
      v("draweeBank") ? `Drawn on ${v("draweeBank")}.` : "",
      v("court") ? `Court: ${v("court")}.` : "",
      `Stage: ${c.stage}${c.filedOn ? `, filed on ${fmtDot(c.filedOn)}` : ""}.`,
    ]
      .filter(Boolean)
      .join(" "),
  });

  const facts = FIELDS.filter((f) => c.facts[f.key]?.value).map((f) => {
    const fact = c.facts[f.key];
    const val = f.kind === "date" ? fmtDot(fact.value!) : f.kind === "money" ? `₹${formatINR(Number(fact.value))}` : fact.value;
    return `${f.label} (${f.labelHi}): ${val}${fact.evidence?.quote ? ` — “${fact.evidence.quote}”` : ""}`;
  });
  for (const body of pack(facts)) out.push({ source: "fact", ref: null, title: `${c.title} · case card`, body, lang: "hi" });

  if (c.transcript.length) {
    const lines = c.transcript.map((l) => `[${l.at}] ${l.speaker}: ${l.text}`);
    for (let i = 0; i < lines.length; i += 4) {
      out.push({
        source: "transcript",
        ref: c.transcript[i].at,
        title: `${c.meetingTitle || c.title} · meeting`,
        body: lines.slice(i, i + 5).join("\n"),
        lang: null,
      });
    }
  }

  for (const d of c.docs) {
    try {
      const doc = renderFor(c, d.kind, asOf);
      const paras = doc.paras.map(paraText).filter((t) => t.trim().length > 20);
      for (const body of pack(paras)) out.push({ source: "doc", ref: d.kind, title: `${c.title} · ${doc.title}`, body, lang: "hi" });
    } catch {
      // a half-filled case can fail to render a document; it is still searchable through its facts
    }
  }

  if (c.hearings.length) {
    out.push({
      source: "hearing",
      ref: c.hearings[c.hearings.length - 1].date,
      title: `${c.title} · hearings`,
      lang: null,
      body: c.hearings.map((h) => `${fmtDot(h.date)}: ${h.purpose} (${h.purposeHi})`).join("\n"),
    });
  }

  for (const n of c.notes) {
    out.push({ source: "note", ref: n.id, title: `${c.title} · client update`, body: n.text, lang: n.lang });
  }

  if (c.delayReason?.said) {
    out.push({ source: "fact", ref: "delay", title: `${c.title} · reason for delay`, body: `${c.delayReason.said}\n${c.delayReason.hi}`, lang: null });
  }
  return out;
}

function keysFor(ch: ChunkIn, extra: string[] = []): string {
  return [searchKey(`${ch.title} ${ch.body}`), ...extra.map(searchKey)].join(" ").slice(0, 4000);
}

type Tx = postgres.TransactionSql;

/**
 * Run a transaction that rewrites a chamber's passages. A per-chamber advisory lock keeps a reset and a
 * reindex (or two quick saves) from deleting the same rows in different orders and deadlocking;
 * a deadlock that still happens is retried.
 */
export async function withChamberLock(userId: string, fn: (tx: Tx) => Promise<void>): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtext(${"chunks:" + userId}))`;
        await fn(tx);
      });
      return;
    } catch (e) {
      if ((e as { code?: string }).code !== "40P01" || attempt >= 2) throw e;
    }
  }
}

/** Replace a case's passages. Keywords work at once; vectors are filled in by the background embedder. */
export async function reindexCase(userId: string, c: CaseFile, asOf: ISODate): Promise<void> {
  const chunks = chunksForCase(c, asOf);
  const aliases = [c.clientName, c.clientNameHi, ...c.aliases];
  await withChamberLock(userId, async (tx) => {
    await tx`delete from chunks where user_id = ${userId} and case_id = ${c.id}`;
    if (!chunks.length) return;
    const rows = chunks.map((ch) => ({
      user_id: userId,
      case_id: c.id,
      source: ch.source,
      ref: ch.ref,
      title: ch.title,
      body: ch.body,
      lang: ch.lang,
      keys: keysFor(ch, aliases),
    }));
    await tx`insert into chunks ${tx(rows, "user_id", "case_id", "source", "ref", "title", "body", "lang", "keys")}`;
  });
  kickEmbedder();
}

/** The shared law library (bare act sections and judgments), indexed once per database. */
export async function ensureLibraryIndexed(): Promise<void> {
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from chunks where user_id is null`;
  const chunks = libraryChunks();
  if (n >= chunks.length) return;
  await sql`delete from chunks where user_id is null`;
  const kindOf = new Map(LIBRARY.map((i) => [i.id, i.kind]));
  const rows = chunks.map((ch) => ({
    source: kindOf.get(ch.itemId) === "judgment" ? "judgment" : "law",
    ref: ch.itemId,
    title: ch.title,
    body: ch.text,
    lang: ch.lang,
    keys: searchKey(`${ch.title} ${ch.text}`).slice(0, 4000),
  }));
  for (let i = 0; i < rows.length; i += 200) {
    const slice = rows.slice(i, i + 200);
    await sql`insert into chunks ${sql(slice, "source", "ref", "title", "body", "lang", "keys")}`;
  }
  kickEmbedder();
}

/* ------------------------------------------------------------ embedder */

declare global {
  var __munshiEmbedder: Promise<void> | undefined;
}

/** Fill in missing vectors in the background, a batch at a time. */
export function kickEmbedder(): void {
  if (globalThis.__munshiEmbedder) return;
  globalThis.__munshiEmbedder = (async () => {
    try {
      for (let round = 0; round < 500; round++) {
        const rows = await sql<{ id: string; title: string; body: string }[]>`
          select id, title, body from chunks where embedding is null order by user_id nulls first, id limit 48`;
        if (!rows.length) break;
        const vecs = await embed(rows.map((r) => `${r.title}\n${r.body}`), "passage");
        if (!vecs) break; // model unavailable: keyword search keeps working
        // one row per statement: never holds more than one row lock, so it can't deadlock with a reindex
        for (let i = 0; i < rows.length; i++) {
          await sql`update chunks set embedding = ${vec(vecs[i])}::vector where id = ${rows[i].id}`;
        }
      }
    } catch (e) {
      console.warn("[munshi] embedder stopped:", (e as Error).message);
    } finally {
      globalThis.__munshiEmbedder = undefined;
    }
  })();
}

export async function indexStats(): Promise<{ chunks: number; embedded: number; model: string }> {
  const [r] = await sql<{ chunks: number; embedded: number }[]>`
    select count(*)::int as chunks, count(embedding)::int as embedded from chunks`;
  return { ...r, model: embedStatus() };
}
