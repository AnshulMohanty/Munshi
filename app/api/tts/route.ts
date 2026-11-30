import { keyNotSet } from "@/lib/ai/client";
import { sarvamKey, tts } from "@/lib/server/sarvam";

export const dynamic = "force-dynamic";

/** Sarvam Bulbul text-to-speech → MP3, in 11 languages. Without a key the browser's own voice is used. */
export async function POST(req: Request) {
  if (!sarvamKey()) return keyNotSet("SARVAM_API_KEY");
  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text : "";
  if (!text) return Response.json({ error: "bad_request" }, { status: 400 });
  try {
    const out = await tts(text, typeof body?.lang === "string" ? body.lang : "hi-IN", "mp3");
    if ("error" in out) return Response.json(out, { status: 502 });
    return new Response(new Uint8Array(out.bytes), { headers: { "Content-Type": out.mime, "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "tts_failed" }, { status: 502 });
  }
}
