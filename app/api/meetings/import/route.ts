import { sql } from "@/lib/server/db";
import { getPrefs, saveCase } from "@/lib/server/cases";
import { caseFromMeeting, intake } from "@/lib/server/intake";
import { guard, requireUser } from "@/lib/server/session";
import { getTranscript } from "@/lib/wispr/mcp";
import type { TranscriptLine } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Turn a meeting into a case file.
 * body: { meetingId } for a stored meeting, or { wisprId } to pull a transcript live from Wispr Notetaker.
 */
export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const prefs = await getPrefs(user.id);
    let meeting: { id: string; title: string; startedAt: string | null; language: string | null; lines: TranscriptLine[]; source: "wispr" | "upload" | "sample" };

    if (typeof body.wisprId === "string") {
      const origin = process.env.APP_URL || new URL(req.url).origin;
      const t = await getTranscript(user.id, origin, body.wisprId);
      if (!t.lines.length) return Response.json({ error: "empty_transcript" }, { status: 422 });
      const id = `wispr-${body.wisprId}`.slice(0, 80);
      meeting = { id, title: t.meeting.title || "Wispr meeting", startedAt: t.meeting.startedAt ?? null, language: "hi-IN", lines: t.lines, source: "wispr" };
      await sql`
        insert into meetings (user_id, id, source, title, started_at, language, participants, lines)
        values (${user.id}, ${id}, 'wispr', ${meeting.title}, ${meeting.startedAt}, 'hi-IN',
                ${sql.json((t.meeting.participants ?? []) as never)}, ${sql.json(t.lines as never)})
        on conflict (user_id, id) do update set lines = excluded.lines, title = excluded.title`;
    } else if (typeof body.meetingId === "string") {
      const rows = await sql<{ id: string; title: string; started_at: string | null; language: string | null; lines: TranscriptLine[]; source: string; case_id: string | null }[]>`
        select id, title, started_at, language, lines, source, case_id from meetings where user_id = ${user.id} and id = ${body.meetingId}`;
      const m = rows[0];
      if (!m) return Response.json({ error: "not_found" }, { status: 404 });
      if (m.case_id) return Response.json({ ok: true, caseId: m.case_id, existing: true });
      meeting = { id: m.id, title: m.title, startedAt: m.started_at, language: m.language, lines: m.lines ?? [], source: m.source as "upload" | "sample" };
    } else {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }

    const r = await intake(meeting.lines, prefs.asOf, meeting.title);
    const c = caseFromMeeting(meeting, r);
    await saveCase(user.id, c, meeting.source);
    await sql`update meetings set case_id = ${c.id}, imported_at = now() where user_id = ${user.id} and id = ${meeting.id}`;
    return Response.json({ ok: true, caseId: c.id, case: c, engine: r.engine, found: Object.keys(r.facts).length });
  });
}
