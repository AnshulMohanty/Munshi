import "server-only";
import { sql, vec } from "./db";
import { embed } from "./embed";
import { searchKey } from "../i18n/translit";

export interface Hit {
  id: string;
  caseId: string | null;
  source: string;
  ref: string | null;
  title: string;
  body: string;
  score: number;
  via: ("meaning" | "words" | "spelling")[];
}

const K = 60; // reciprocal-rank-fusion constant

/** Hinglish and English filler that carries no meaning for search. */
const STOP = new Set([
  "wala", "wali", "wale", "ka", "ki", "ke", "ko", "se", "mein", "me", "hai", "tha", "thi", "the", "wo", "woh", "jo", "jisme",
  "jiska", "jiski", "kya", "kaun", "kis", "kisne", "aur", "bhi", "to", "ek", "is", "us", "ye", "yeh", "a", "an", "of", "and",
  "for", "in", "on", "with", "case", "matter", "batao", "dikhao", "dhoondo", "hua", "gaya", "tha", "par", "pe",
]);
/** Abbreviations advocates say out loud. */
const ABBR: Record<string, string> = {
  pnb: "punjab national bank",
  sbi: "state bank india",
  bob: "bank baroda",
  boi: "bank india",
  ubi: "union bank india",
  chq: "cheque",
  cjm: "chief judicial magistrate",
  acjm: "additional chief judicial magistrate",
  ni: "negotiable instruments",
};

function terms(query: string): string[] {
  const out = new Set<string>();
  for (const raw of searchKey(query).split(/\s+/)) {
    const t = raw.replace(/[^a-z0-9]/g, "");
    if (!t || STOP.has(t)) continue;
    for (const x of (ABBR[t] ?? t).split(" ")) if (x.length >= 2 && !STOP.has(x)) out.add(x);
  }
  return [...out].slice(0, 12);
}

/**
 * Hybrid retrieval over the advocate's own passages plus the shared law library:
 *  - meaning: pgvector cosine distance on local multilingual embeddings
 *  - words: Postgres full-text search
 *  - spelling: trigram word-similarity on romanised keys, so "gupta", "Gupta ji" and "गुप्ता" meet
 * The three rankings are merged with reciprocal-rank fusion.
 */
export async function hybridSearch(
  userId: string,
  q: string,
  opts: { limit?: number; caseId?: string | null; scope?: "all" | "cases" | "law" } = {},
): Promise<Hit[]> {
  const query = q.trim().slice(0, 400);
  if (!query) return [];
  const limit = opts.limit ?? 12;
  const scope = opts.scope ?? "all";
  const caseId = opts.caseId ?? null;
  const key = searchKey(query);

  const owner =
    scope === "law"
      ? sql`user_id is null`
      : scope === "cases"
        ? sql`user_id = ${userId}`
        : sql`(user_id = ${userId} or user_id is null)`;
  const inCase = caseId ? sql`and (case_id = ${caseId} or user_id is null)` : sql``;

  const tokens = terms(query);
  const tsq = tokens.join(" | ");
  const fuzzy = tokens.filter((t) => t.length >= 4);

  const [words, spelling, vecs] = await Promise.all([
    tsq
      ? sql<{ id: string }[]>`
          select id from chunks
          where ${owner} ${inCase} and search @@ to_tsquery('simple', ${tsq})
          order by ts_rank_cd(search, to_tsquery('simple', ${tsq}), 1) desc
          limit 40`
      : Promise.resolve([] as { id: string }[]),
    fuzzy.length
      ? sql<{ id: string }[]>`
          select id from chunks
          where ${owner} ${inCase} and exists (select 1 from unnest(${fuzzy}::text[]) t where t <% keys)
          order by (select sum(word_similarity(t, keys)) from unnest(${fuzzy}::text[]) t) desc
          limit 40`
      : key.length >= 3
        ? sql<{ id: string }[]>`
            select id from chunks where ${owner} ${inCase} and ${key} <% keys
            order by word_similarity(${key}, keys) desc limit 40`
        : Promise.resolve([] as { id: string }[]),
    embed([query], "query").catch(() => null),
  ]);

  let meaning: { id: string }[] = [];
  if (vecs?.[0]) {
    meaning = await sql<{ id: string }[]>`
      select id from chunks
      where ${owner} ${inCase} and embedding is not null
      order by embedding <=> ${vec(vecs[0])}::vector
      limit 40`;
  }

  const fused = new Map<string, { score: number; via: Set<Hit["via"][number]> }>();
  const add = (list: { id: string }[], via: Hit["via"][number], weight = 1) =>
    list.forEach((r, i) => {
      const e = fused.get(String(r.id)) ?? { score: 0, via: new Set() };
      e.score += weight / (K + i + 1);
      e.via.add(via);
      fused.set(String(r.id), e);
    });
  add(meaning, "meaning", 1.1);
  add(words, "words", 1);
  add(spelling, "spelling", 0.9);

  const top = [...fused.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, limit * 3);
  if (!top.length) return [];
  const ids = top.map(([id]) => id);
  const rows = await sql<{ id: string; case_id: string | null; source: string; ref: string | null; title: string; body: string }[]>`
    select id, case_id, source, ref, title, body from chunks where id in ${sql(ids)}`;
  const byId = new Map(rows.map((r) => [String(r.id), r]));
  const perTitle = new Map<string, number>();
  return top
    .map(([id, e]) => {
      const r = byId.get(id);
      if (!r) return null;
      return {
        id,
        caseId: r.case_id,
        source: r.source,
        ref: r.ref,
        title: r.title,
        body: r.body,
        score: Math.round(e.score * 10000) / 10000,
        via: [...e.via],
      } satisfies Hit;
    })
    .filter((h): h is Hit => !!h)
    // at most two passages from the same source, so one long meeting can't crowd out the rest
    .filter((h) => {
      const k = `${h.caseId}|${h.source}|${h.title}`;
      const n = (perTitle.get(k) ?? 0) + 1;
      perTitle.set(k, n);
      return n <= 2;
    })
    .slice(0, limit);
}
