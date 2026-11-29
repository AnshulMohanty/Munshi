import { caseEvents, deleteCase, getCase, saveCase } from "@/lib/server/cases";
import { guard, requireUser } from "@/lib/server/session";
import type { CaseFile } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/api/cases/[id]">) {
  return guard(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const c = await getCase(user.id, id);
    if (!c) return Response.json({ error: "not_found" }, { status: 404 });
    return Response.json({ case: c, events: await caseEvents(user.id, id) });
  });
}

export async function PUT(req: Request, ctx: RouteContext<"/api/cases/[id]">) {
  return guard(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await req.json().catch(() => null);
    const c = body?.case as CaseFile | undefined;
    if (!c || c.id !== id) return Response.json({ error: "bad_request" }, { status: 400 });
    const version = await saveCase(user.id, c, typeof body.via === "string" ? body.via : "app");
    return Response.json({ ok: true, version });
  });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/cases/[id]">) {
  return guard(async () => {
    const user = await requireUser();
    const { id } = await ctx.params;
    await deleteCase(user.id, id);
    return Response.json({ ok: true });
  });
}
