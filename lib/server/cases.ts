import "server-only";
import { randomUUID, scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import { ensureSchema } from "./migrate";
import { kvGet, kvSet } from "./kv";
import { ensureLibraryIndexed, reindexCase, withChamberLock } from "./indexer";
import { limitationFor } from "../derive";
import { ADVOCATE, DEFAULT_AS_OF, GUPTA_IMPORTED, seedCases } from "../seed";
import { chamberCases } from "../seed/chamber";
import { sampleMeetings } from "../seed/meetings";
import { FIELD_META, type CaseFile, type FieldKey } from "../types";
import type { ISODate } from "../law/dates";

export interface Prefs {
  asOf: ISODate;
  whatsappAdvocate?: string | null;
  demoClientPhone?: string | null;
}

export async function getPrefs(userId: string): Promise<Prefs> {
  const p = await kvGet<Prefs>(userId, "prefs");
  return { asOf: DEFAULT_AS_OF, ...(p ?? {}) };
}

export async function setPrefs(userId: string, patch: Partial<Prefs>): Promise<Prefs> {
  const next = { ...(await getPrefs(userId)), ...patch };
  await kvSet(userId, "prefs", next);
  return next;
}

/* ------------------------------------------------------------- passwords */

export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export function checkPassword(pw: string, stored: string | null): boolean {
  if (!stored?.startsWith("scrypt$")) return false;
  const [, s, k] = stored.split("$");
  const key = Buffer.from(k, "base64");
  const got = scryptSync(pw, Buffer.from(s, "base64"), key.length);
  return timingSafeEqual(key, got);
}

/* ----------------------------------------------------------------- cases */

function derivedColumns(c: CaseFile, asOf: ISODate) {
  let verdict: string | null = null;
  let lastDate: string | null = null;
  try {
    const lim = limitationFor(c, asOf);
    verdict = c.stage === "filed" ? "filed" : lim.verdict.state;
    lastDate = lim.effectiveLastDate ?? null;
  } catch {
    verdict = null;
  }
  const next = c.hearings.map((h) => h.date).filter((d) => d >= asOf).sort()[0] ?? null;
  return {
    title: c.title,
    client_name: c.clientName,
    client_lang: c.clientLang,
    client_phone: c.clientPhone,
    stage: c.stage,
    verdict,
    last_date: lastDate,
    next_hearing: next,
  };
}

export async function listCases(userId: string): Promise<CaseFile[]> {
  const rows = await sql<{ data: CaseFile; version: number }[]>`
    select data, version from cases where user_id = ${userId} order by created_at, id`;
  return rows.map((r) => ({ ...r.data, updatedAt: r.version }));
}

export async function getCase(userId: string, id: string): Promise<CaseFile | null> {
  const rows = await sql<{ data: CaseFile }[]>`select data from cases where user_id = ${userId} and id = ${id}`;
  return rows[0]?.data ?? null;
}

/** What changed between two versions of a case, as audit events. */
function diffEvents(before: CaseFile | null, after: CaseFile): { kind: string; field?: string; before?: string | null; after?: string | null; note?: string }[] {
  if (!before) return [{ kind: "created", note: after.title }];
  const ev: ReturnType<typeof diffEvents> = [];
  for (const key of Object.keys(after.facts) as FieldKey[]) {
    const a = before.facts[key]?.value ?? null;
    const b = after.facts[key]?.value ?? null;
    if (a !== b) ev.push({ kind: "fact", field: FIELD_META[key]?.label ?? key, before: a, after: b });
  }
  const oldH = new Set(before.hearings.map((h) => h.id));
  for (const h of after.hearings) if (!oldH.has(h.id)) ev.push({ kind: "hearing", after: h.date, note: h.purpose });
  const oldD = new Set(before.docs.map((d) => d.kind));
  for (const d of after.docs) if (!oldD.has(d.kind)) ev.push({ kind: "document", after: d.kind });
  const oldN = new Map(before.notes.map((n) => [n.id, n.status]));
  for (const n of after.notes) if (oldN.get(n.id) !== n.status) ev.push({ kind: "client_update", after: n.status, note: n.lang });
  if (!before.imported && after.imported) ev.push({ kind: "imported", note: after.meetingTitle });
  return ev;
}

/** Which parts of a case are searchable; reindex only when they change. */
function searchable(c: CaseFile): string {
  return JSON.stringify([
    c.title, c.clientName, c.aliases,
    Object.values(c.facts).map((f) => f?.value ?? null),
    c.transcript.length, c.docs.map((d) => d.kind), c.hearings.map((h) => h.id), c.notes.map((n) => n.id), c.delayReason?.said,
  ]);
}

export async function saveCase(userId: string, c: CaseFile, via: string = "app"): Promise<number> {
  const prefs = await getPrefs(userId);
  const existing = await sql<{ data: CaseFile; version: number }[]>`
    select data, version from cases where user_id = ${userId} and id = ${c.id}`;
  const before = existing[0]?.data ?? null;
  const d = derivedColumns(c, prefs.asOf);
  const { updatedAt: _ignored, ...data } = c;
  void _ignored;
  const rows = await sql<{ version: number }[]>`
    insert into cases (user_id, id, data, title, client_name, client_lang, client_phone, stage, verdict, last_date, next_hearing)
    values (${userId}, ${c.id}, ${sql.json(data as never)}, ${d.title}, ${d.client_name}, ${d.client_lang}, ${d.client_phone},
            ${d.stage}, ${d.verdict}, ${d.last_date}, ${d.next_hearing})
    on conflict (user_id, id) do update set
      data = excluded.data, title = excluded.title, client_name = excluded.client_name, client_lang = excluded.client_lang,
      client_phone = excluded.client_phone, stage = excluded.stage, verdict = excluded.verdict,
      last_date = excluded.last_date, next_hearing = excluded.next_hearing,
      version = cases.version + 1, updated_at = now()
    returning version`;
  const events = diffEvents(before, c);
  if (events.length) {
    await sql`insert into case_events ${sql(
      events.map((e) => ({ user_id: userId, case_id: c.id, kind: e.kind, field: e.field ?? null, before: e.before ?? null, after: e.after ?? null, via, note: e.note ?? null })),
    )}`;
  }
  if (!before || searchable(before) !== searchable(c)) {
    void reindexCase(userId, c, prefs.asOf).catch((e) => console.warn("[munshi] reindex failed", e));
  }
  return rows[0].version;
}

export async function deleteCase(userId: string, id: string): Promise<void> {
  await sql`delete from chunks where user_id = ${userId} and case_id = ${id}`;
  await sql`delete from cases where user_id = ${userId} and id = ${id}`;
}

export async function caseEvents(userId: string, caseId: string, limit = 40) {
  return sql<{ at: string; kind: string; field: string | null; before: string | null; after: string | null; via: string | null; note: string | null }[]>`
    select at, kind, field, before, after, via, note from case_events
    where user_id = ${userId} and case_id = ${caseId} order by at desc limit ${limit}`;
}

/* ------------------------------------------------------------- the chamber */

/** The Gupta case carries its not-yet-imported meeting facts, so the demo can animate the import. */
function demoCases(): CaseFile[] {
  const gupta = seedCases().map((c) => (c.id === "gupta" ? { ...c, extracted: GUPTA_IMPORTED } : c));
  return [...gupta, ...chamberCases()];
}

async function seedChamber(userId: string): Promise<void> {
  const prefs = await getPrefs(userId);
  for (const c of demoCases()) {
    const d = derivedColumns(c, prefs.asOf);
    await sql`
      insert into cases (user_id, id, data, title, client_name, client_lang, client_phone, stage, verdict, last_date, next_hearing)
      values (${userId}, ${c.id}, ${sql.json(c as never)}, ${d.title}, ${d.client_name}, ${d.client_lang}, ${d.client_phone},
              ${d.stage}, ${d.verdict}, ${d.last_date}, ${d.next_hearing})
      on conflict (user_id, id) do nothing`;
  }
  const meetings = sampleMeetings();
  if (meetings.length) {
    await sql`insert into meetings ${sql(
      meetings.map((m) => ({
        user_id: userId,
        id: m.id,
        source: m.source,
        title: m.title,
        started_at: m.startedAt,
        duration_sec: m.durationSec,
        language: m.language,
        participants: sql.json(m.participants as never),
        lines: sql.json(m.lines as never),
      })) as never,
    )} on conflict do nothing`;
  }
  // index in the background; the chamber opens immediately
  void (async () => {
    for (const c of demoCases()) await reindexCase(userId, c, prefs.asOf);
  })().catch((e) => console.warn("[munshi] seed index failed", e));
}

export async function createDemoChamber(): Promise<string> {
  await ensureSchema();
  void ensureLibraryIndexed().catch(() => {});
  const id = randomUUID();
  await sql`
    insert into users (id, name, name_hi, kind, enrolment, chamber, court)
    values (${id}, ${ADVOCATE.nameEn}, ${ADVOCATE.name}, 'demo', ${ADVOCATE.enrolment}, ${ADVOCATE.chamber}, 'मुख्य न्यायिक मजिस्ट्रेट, लखनऊ')`;
  await seedChamber(id);
  return id;
}

export async function resetChamber(userId: string): Promise<void> {
  await withChamberLock(userId, async (tx) => {
    await tx`delete from chunks where user_id = ${userId}`;
    await tx`delete from cases where user_id = ${userId}`;
    await tx`delete from case_events where user_id = ${userId}`;
    await tx`delete from meetings where user_id = ${userId}`;
    await tx`delete from messages where user_id = ${userId}`;
  });
  await setPrefs(userId, { asOf: DEFAULT_AS_OF });
  await seedChamber(userId);
}

export async function createAdvocate(input: {
  name: string;
  email: string;
  password: string;
  enrolment?: string;
  court?: string;
  withSamples?: boolean;
}): Promise<string> {
  await ensureSchema();
  const id = randomUUID();
  await sql`
    insert into users (id, email, password_hash, name, kind, enrolment, court)
    values (${id}, ${input.email.toLowerCase().trim()}, ${hashPassword(input.password)}, ${input.name.trim()}, 'advocate',
            ${input.enrolment ?? null}, ${input.court ?? null})`;
  if (input.withSamples) await seedChamber(id);
  return id;
}

export async function findAdvocate(email: string) {
  await ensureSchema();
  const rows = await sql<{ id: string; password_hash: string | null }[]>`
    select id, password_hash from users where email = ${email.toLowerCase().trim()}`;
  return rows[0] ?? null;
}

export function newCaseId(): string {
  return `c-${randomUUID().slice(0, 8)}`;
}
