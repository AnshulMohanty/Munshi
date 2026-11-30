import { resetChamber } from "@/lib/server/cases";
import { guard, requireUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** Put the demo chamber back to its starting state. */
export async function POST() {
  return guard(async () => {
    const user = await requireUser();
    await resetChamber(user.id);
    return Response.json({ ok: true });
  });
}
