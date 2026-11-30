import { checkPassword, findAdvocate } from "@/lib/server/cases";
import { createSession, guard } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return guard(async () => {
    const body = await req.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const u = email ? await findAdvocate(email) : null;
    if (!u || !checkPassword(password, u.password_hash)) {
      return Response.json({ error: "wrong_credentials" }, { status: 401 });
    }
    await createSession(u.id);
    return Response.json({ ok: true });
  });
}
