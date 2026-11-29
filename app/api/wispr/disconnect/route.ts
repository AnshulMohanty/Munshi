import { guard, requireUser } from "@/lib/server/session";
import { wisprDisconnect } from "@/lib/wispr/mcp";

export const dynamic = "force-dynamic";

/** Forget the Wispr sign-in. Body { forget: true } also forgets the server URL. */
export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as { forget?: unknown } | null;
    await wisprDisconnect(user.id, { forget: body?.forget === true });
    return Response.json({ ok: true });
  });
}
