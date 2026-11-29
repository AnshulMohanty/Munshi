import { createDemoChamber } from "@/lib/server/cases";
import { dbAvailable } from "@/lib/server/db";
import { createSession, guard } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** A fresh, private demo chamber for this browser: 39 cases, sample meetings, no sign-up. */
export async function POST() {
  return guard(async () => {
    if (!(await dbAvailable())) return Response.json({ error: "db_unavailable" }, { status: 503 });
    const id = await createDemoChamber();
    await createSession(id);
    return Response.json({ ok: true });
  });
}
