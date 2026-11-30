import { sql } from "@/lib/server/db";
import { guard, requireUser } from "@/lib/server/session";
import type { CaseFile } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Cases changed on the server since a moment (e.g. by a WhatsApp voice note), for live updates in an open tab. */
export async function GET(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const since = new URL(req.url).searchParams.get("since");
    const [{ now }] = await sql<{ now: string }[]>`select now()::text as now`;
    if (!since) return Response.json({ now, cases: [] });
    const rows = await sql<{ data: CaseFile; version: number }[]>`
      select data, version from cases where user_id = ${user.id} and updated_at > ${since}::timestamptz order by updated_at`;
    return Response.json({ now, cases: rows.map((r) => ({ ...r.data, updatedAt: r.version })) });
  });
}
