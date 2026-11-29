import { guard, requireUser, Unauthorized } from "@/lib/server/session";
import { appOrigin, wisprFinishAuth } from "@/lib/wispr/mcp";

export const dynamic = "force-dynamic";

/** Wispr redirects here after sign-in with ?code&state (or ?error). Lands the browser back on the meetings page. */
export async function GET(req: Request) {
  return guard(async () => {
    const origin = appOrigin(req);
    const back = (params: Record<string, string>) =>
      Response.redirect(new URL(`/app/meetings?${new URLSearchParams(params)}`, origin), 303);

    let userId: string;
    try {
      userId = (await requireUser()).id;
    } catch (e) {
      if (e instanceof Unauthorized) {
        return back({ wispr: "error", message: "Sign in to Munshi first, then connect Wispr again." });
      }
      throw e;
    }

    const sp = new URL(req.url).searchParams;
    const oauthError = sp.get("error");
    if (oauthError) {
      const message =
        oauthError === "access_denied"
          ? "Wispr sign-in was cancelled."
          : sp.get("error_description") || `Wispr sign-in failed (${oauthError}).`;
      return back({ wispr: "error", message });
    }
    const code = sp.get("code");
    if (!code) return back({ wispr: "error", message: "Wispr didn't send a sign-in code. Connect again." });

    const r = await wisprFinishAuth(userId, origin, code, sp.get("state") ?? "");
    if (r.status === "error") return back({ wispr: "error", message: r.message });
    return back(r.warning ? { wispr: "connected", message: r.warning } : { wispr: "connected" });
  });
}
