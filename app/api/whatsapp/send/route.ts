import { keyNotSet } from "@/lib/ai/client";
import { getPrefs } from "@/lib/server/cases";
import { guard, requireUser } from "@/lib/server/session";
import { sendClientUpdate } from "@/lib/server/whatsapp-send";
import { whatsappConfigured } from "@/lib/whatsapp/cloud";

export const dynamic = "force-dynamic";

/** Send a client update on WhatsApp. A test number in Settings overrides the client's number (Meta test numbers only reach verified phones). */
export async function POST(req: Request) {
  if (!whatsappConfigured()) return keyNotSet("WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID");
  return guard(async () => {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const text = typeof body?.text === "string" ? body.text.slice(0, 4000) : "";
    if (!text) return Response.json({ ok: false, message: "Nothing to send" }, { status: 400 });
    const prefs = await getPrefs(user.id);
    const to = body?.test ? String(body?.to ?? "") : prefs.demoClientPhone || String(body?.to ?? "");
    const out = await sendClientUpdate(user.id, { to, text, lang: typeof body?.lang === "string" ? body.lang : "hi-IN", caseId: body?.caseId ?? null });
    return Response.json(out, { status: out.ok ? 200 : 502 });
  });
}
