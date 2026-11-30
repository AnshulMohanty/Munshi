import { sql } from "@/lib/server/db";
import { guard, requireUser } from "@/lib/server/session";
import { getTranscript } from "@/lib/wispr/mcp";

export const dynamic = "force-dynamic";

/** Bring one Wispr Notetaker meeting into the chamber. It then waits in Cases until made a case. */
export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    if (typeof body.wisprId !== "string") return Response.json({ error: "bad_request" }, { status: 400 });
    const origin = process.env.APP_URL || new URL(req.url).origin;
    const t = await getTranscript(user.id, origin, body.wisprId);
    if (!t.lines.length) return Response.json({ error: "empty_transcript", message: t.warning ?? "Wispr returned no transcript yet" }, { status: 422 });
    const id = `wispr-${body.wisprId}`.slice(0, 80);
    await sql`
      insert into meetings (user_id, id, source, title, started_at, language, participants, lines)
      values (${user.id}, ${id}, 'wispr', ${t.meeting.title || "Wispr meeting"}, ${t.meeting.startedAt ?? null}, 'hi-IN',
              ${sql.json((t.meeting.participants ?? []) as never)}, ${sql.json(t.lines as never)})
      on conflict (user_id, id) do update set lines = excluded.lines, title = excluded.title`;
    return Response.json({ ok: true, id, lines: t.lines.length, partial: !!t.partial });
  });
}
