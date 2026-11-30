import { hybridSearch } from "@/lib/server/search";
import { guard, requireUser } from "@/lib/server/session";
import { embedStatus } from "@/lib/server/embed";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const url = new URL(req.url);
    const q = url.searchParams.get("q") ?? "";
    const scope = (url.searchParams.get("scope") as "all" | "cases" | "law" | null) ?? "all";
    const caseId = url.searchParams.get("case");
    const t0 = Date.now();
    const hits = await hybridSearch(user.id, q, { scope, caseId, limit: 14 });
    return Response.json({ hits, ms: Date.now() - t0, model: embedStatus() });
  });
}
