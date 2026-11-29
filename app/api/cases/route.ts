import { listCases, saveCase } from "@/lib/server/cases";
import { guard, requireUser } from "@/lib/server/session";
import type { CaseFile } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return guard(async () => {
    const user = await requireUser();
    return Response.json({ cases: await listCases(user.id) });
  });
}

export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const c = (await req.json().catch(() => null))?.case as CaseFile | undefined;
    if (!c?.id || !c.facts) return Response.json({ error: "bad_request" }, { status: 400 });
    const version = await saveCase(user.id, c, "app");
    return Response.json({ ok: true, version });
  });
}
