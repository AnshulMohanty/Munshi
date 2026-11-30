import { guard, requireUser } from "@/lib/server/session";
import { wisprStatus } from "@/lib/wispr/mcp";

export const dynamic = "force-dynamic";

/** { connected, serverUrl, serverUrlFromEnv, tools, lastError, connectedAt, rateLimitedUntil }. Never calls Wispr. */
export async function GET() {
  return guard(async () => {
    const user = await requireUser();
    return Response.json(await wisprStatus(user.id));
  });
}
