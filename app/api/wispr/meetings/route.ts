import { guard, requireUser } from "@/lib/server/session";
import { appOrigin, listMeetings, wisprErrorResponse } from "@/lib/wispr/mcp";

export const dynamic = "force-dynamic";

/** GET ?q=&limit= → { meetings: WisprMeeting[] }. */
export async function GET(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const sp = new URL(req.url).searchParams;
    const limit = Number(sp.get("limit"));
    try {
      const meetings = await listMeetings(user.id, appOrigin(req), {
        query: sp.get("q") ?? undefined,
        limit: Number.isFinite(limit) && limit > 0 ? limit : undefined,
      });
      return Response.json({ meetings });
    } catch (e) {
      const res = wisprErrorResponse(e);
      if (res) return res;
      throw e;
    }
  });
}
