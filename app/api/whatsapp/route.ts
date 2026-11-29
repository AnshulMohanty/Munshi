import { keyNotSet } from "@/lib/ai/client";

export const dynamic = "force-dynamic";

/**
 * Sends the hearing update to the client on WhatsApp: a text, then the spoken version
 * as audio when a Sarvam key is also configured. Needs an open 24-hour window with the
 * recipient (they message the business number first) when using free-form messages.
 */
export async function POST(req: Request) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) return keyNotSet("WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID");

  const body = await req.json().catch(() => null);
  const to = String(body?.to ?? "").replace(/\D/g, "");
  const text = String(body?.text ?? "");
  if (!to || !text) return Response.json({ error: "bad_request" }, { status: 400 });

  const version = process.env.WHATSAPP_API_VERSION || "v27.0";
  const base = `https://graph.facebook.com/${version}/${phoneId}`;
  const auth = { Authorization: `Bearer ${token}` };

  const send = (payload: object) =>
    fetch(`${base}/messages`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...payload }),
    });

  const out: { text?: number; audio?: number } = {};
  const t = await send({ type: "text", text: { body: text } });
  out.text = t.status;

  const sarvam = process.env.SARVAM_API_KEY;
  if (sarvam) {
    try {
      const tts = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: { "api-subscription-key": sarvam, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.slice(0, 2400),
          language_code: body?.lang || "hi-IN",
          model: process.env.SARVAM_MODEL || "bulbul:v3",
          speaker: process.env.SARVAM_SPEAKER || "shubh",
          output_audio_codec: "mp3",
        }),
      });
      const data = (await tts.json()) as { audios?: string[] };
      if (data.audios?.[0]) {
        const form = new FormData();
        form.append("messaging_product", "whatsapp");
        form.append("type", "audio/mpeg");
        form.append("file", new Blob([Buffer.from(data.audios[0], "base64")], { type: "audio/mpeg" }), "update.mp3");
        const up = await fetch(`${base}/media`, { method: "POST", headers: auth, body: form });
        const media = (await up.json()) as { id?: string };
        if (media.id) {
          const a = await send({ type: "audio", audio: { id: media.id } });
          out.audio = a.status;
        }
      }
    } catch {
      /* text already sent; audio is best-effort */
    }
  }
  return Response.json({ ok: out.text === 200, ...out });
}
