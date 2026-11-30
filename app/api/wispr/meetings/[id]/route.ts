import { guard, requireUser } from "@/lib/server/session";
import { appOrigin, getTranscript, wisprErrorResponse } from "@/lib/wispr/mcp";

export const dynamic = "force-dynamic";

function decodeId(id: string): string {
  if (!id.includes("%")) return id;
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

/** GET → { meeting, lines, raw?, portions, partial?, warning? } for one Notetaker meeting. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return guard(async () => {
    const user = await requireUser();
    const { id } = await params;
    try {
      return Response.json(await getTranscript(user.id, appOrigin(req), decodeId(id)));
    } catch (e) {
      const res = wisprErrorResponse(e);
      if (res) return res;
      throw e;
    }
  });
}
