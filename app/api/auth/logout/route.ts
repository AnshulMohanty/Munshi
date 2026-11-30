import { destroySession, guard } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST() {
  return guard(async () => {
    await destroySession();
    return Response.json({ ok: true });
  });
}
