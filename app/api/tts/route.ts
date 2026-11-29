import { keyNotSet } from "@/lib/ai/client";

export const dynamic = "force-dynamic";

const LANGS = new Set(["hi-IN", "bn-IN", "ta-IN", "te-IN", "gu-IN", "kn-IN", "ml-IN", "mr-IN", "pa-IN", "od-IN", "en-IN"]);

/** Sarvam Bulbul text-to-speech → MP3. Without a key the browser's own voice is used instead. */
export async function POST(req: Request) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return keyNotSet("SARVAM_API_KEY");

  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.slice(0, 2400) : "";
  const lang = LANGS.has(body?.lang) ? body.lang : "hi-IN";
  if (!text) return Response.json({ error: "bad_request" }, { status: 400 });

  try {
    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "api-subscription-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        language_code: lang,
        model: process.env.SARVAM_MODEL || "bulbul:v3",
        speaker: process.env.SARVAM_SPEAKER || "shubh",
        output_audio_codec: "mp3",
        pace: 1.0,
      }),
    });
    if (!res.ok) return Response.json({ error: "tts_failed", status: res.status }, { status: 502 });
    const data = (await res.json()) as { audios?: string[] };
    const b64 = data.audios?.[0];
    if (!b64) return Response.json({ error: "tts_empty" }, { status: 502 });
    return new Response(Buffer.from(b64, "base64"), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "tts_failed" }, { status: 502 });
  }
}
