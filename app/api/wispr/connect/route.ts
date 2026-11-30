import { guard, requireUser } from "@/lib/server/session";
import { appOrigin, wisprConnect, wisprErrorResponse, WisprError } from "@/lib/wispr/mcp";

export const dynamic = "force-dynamic";

/**
 * Start (or check) the Wispr connection. Body: { serverUrl? }.
 * 200 { status: "connected", tools } — already signed in
 * 200 { status: "redirect", url }    — send the browser to url to sign in to Wispr
 * 4xx/5xx { error, message, hint? }  — e.g. 400 no_server_url
 */
export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as { serverUrl?: unknown } | null;
    const serverUrl = typeof body?.serverUrl === "string" ? body.serverUrl : undefined;
    const r = await wisprConnect(user.id, appOrigin(req), serverUrl);
    if (r.status === "error") return wisprErrorResponse(new WisprError(r.code, r.message))!;
    return Response.json(r);
  });
}
