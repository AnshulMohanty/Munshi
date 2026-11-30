import { randomUUID } from "node:crypto";
import { sql } from "@/lib/server/db";
import { guard, requireUser } from "@/lib/server/session";
import { parseTranscript } from "@/lib/intake/parse-transcript";

export const dynamic = "force-dynamic";

export interface MeetingRow {
  id: string;
  source: string;
  title: string | null;
  startedAt: string | null;
  durationSec: number | null;
  language: string | null;
  participants: string[] | null;
  lineCount: number;
  preview: string;
  caseId: string | null;
  importedAt: string | null;
}

/** Meetings stored for this advocate: bundled samples, uploads, and Wispr meetings already pulled in. */
export async function GET() {
  return guard(async () => {
    const user = await requireUser();
    const rows = await sql<(Omit<MeetingRow, "lineCount" | "preview"> & { lines: { text: string }[] | null })[]>`
      select id, source, title, started_at as "startedAt", duration_sec as "durationSec", language, participants, lines,
             case_id as "caseId", imported_at as "importedAt"
      from meetings where user_id = ${user.id} order by started_at desc nulls last, created_at desc`;
    const meetings: MeetingRow[] = rows.map(({ lines, ...m }) => ({
      ...m,
      lineCount: lines?.length ?? 0,
      preview: (lines ?? []).slice(0, 3).map((l) => l.text).join(" ").slice(0, 220),
    }));
    return Response.json({ meetings });
  });
}

/** Paste or upload a transcript (plain text, VTT, SRT or JSON segments). */
export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const raw = typeof body?.text === "string" ? body.text : "";
    if (raw.trim().length < 40) return Response.json({ error: "too_short" }, { status: 400 });
    const lines = parseTranscript(raw.slice(0, 200_000));
    if (!lines.length) return Response.json({ error: "no_lines" }, { status: 400 });
    const id = `up-${randomUUID().slice(0, 8)}`;
    const title = typeof body?.title === "string" && body.title.trim() ? body.title.trim().slice(0, 120) : "Uploaded meeting";
    await sql`
      insert into meetings (user_id, id, source, title, started_at, language, participants, lines)
      values (${user.id}, ${id}, 'upload', ${title}, now(), ${typeof body?.language === "string" ? body.language : "hi-IN"},
              ${sql.json([...new Set(lines.map((l) => l.speaker))] as never)}, ${sql.json(lines as never)})`;
    return Response.json({ ok: true, id, lines: lines.length });
  });
}
