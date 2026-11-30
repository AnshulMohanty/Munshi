import { keyNotSet } from "@/lib/ai/client";
import { sarvamKey, stt } from "@/lib/server/sarvam";

export const dynamic = "force-dynamic";

/** Munshi's own microphone: browser recording → Sarvam Saaras → text. Up to 30 seconds per clip. */
export async function POST(req: Request) {
  if (!sarvamKey()) return keyNotSet("SARVAM_API_KEY");
  const form = await req.formData().catch(() => null);
  const file = form?.get("audio");
  if (!(file instanceof Blob) || file.size < 800) return Response.json({ error: "no_audio" }, { status: 400 });
  if (file.size > 6_000_000) return Response.json({ error: "too_long" }, { status: 413 });
  const lang = typeof form?.get("lang") === "string" ? (form!.get("lang") as string) : null;
  const type = file.type || "audio/webm";
  const ext = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : type.includes("wav") ? "wav" : "webm";
  const out = await stt(file, `clip.${ext}`, lang);
  if ("error" in out) return Response.json(out, { status: 502 });
  return Response.json(out);
}
