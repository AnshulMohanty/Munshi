import { getPrefs, setPrefs } from "@/lib/server/cases";
import { dbAvailable } from "@/lib/server/db";
import { ensureSchema } from "@/lib/server/migrate";
import { getSessionUser, guard, requireUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** Who is signed in, and their preferences. `db: false` means the app runs in browser-only mode. */
export async function GET() {
  return guard(async () => {
    if (!(await dbAvailable())) return Response.json({ db: false, user: null });
    await ensureSchema();
    const user = await getSessionUser();
    if (!user) return Response.json({ db: true, user: null });
    return Response.json({ db: true, user, prefs: await getPrefs(user.id) });
  });
}

export async function PATCH(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const patch: Record<string, unknown> = {};
    if (typeof body.asOf === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.asOf)) patch.asOf = body.asOf;
    if (typeof body.whatsappAdvocate === "string" || body.whatsappAdvocate === null) patch.whatsappAdvocate = body.whatsappAdvocate;
    if (typeof body.demoClientPhone === "string" || body.demoClientPhone === null) patch.demoClientPhone = body.demoClientPhone;
    return Response.json({ prefs: await setPrefs(user.id, patch) });
  });
}
