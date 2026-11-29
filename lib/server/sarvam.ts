import "server-only";

/** Sarvam AI: Bulbul text-to-speech (11 languages) and Saaras speech-to-text (22 languages + English). */

export const TTS_LANGS = new Set(["hi-IN", "bn-IN", "ta-IN", "te-IN", "gu-IN", "kn-IN", "ml-IN", "mr-IN", "pa-IN", "od-IN", "en-IN"]);
export const STT_LANGS = new Set([
  "hi-IN", "bn-IN", "kn-IN", "ml-IN", "mr-IN", "od-IN", "pa-IN", "ta-IN", "te-IN", "en-IN", "gu-IN", "as-IN", "ur-IN",
  "ne-IN", "kok-IN", "ks-IN", "sd-IN", "sa-IN", "sat-IN", "mni-IN", "brx-IN", "mai-IN", "doi-IN",
]);

export function sarvamKey(): string | null {
  return process.env.SARVAM_API_KEY || null;
}

export async function tts(text: string, lang: string, codec: "mp3" | "opus" = "mp3"): Promise<{ bytes: Buffer; mime: string } | { error: string; status?: number }> {
  const key = sarvamKey();
  if (!key) return { error: "key_not_set" };
  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: text.slice(0, 2400),
      language_code: TTS_LANGS.has(lang) ? lang : "hi-IN",
      model: process.env.SARVAM_MODEL || "bulbul:v3",
      speaker: process.env.SARVAM_SPEAKER || "shubh",
      pace: 1.0,
      speech_sample_rate: codec === "opus" ? 48000 : 24000,
      output_audio_codec: codec,
    }),
  });
  if (!res.ok) return { error: `tts_failed: ${(await res.text()).slice(0, 300)}`, status: res.status };
  const data = (await res.json()) as { audios?: string[] };
  const b64 = data.audios?.[0];
  if (!b64) return { error: "tts_empty" };
  return { bytes: Buffer.from(b64, "base64"), mime: codec === "opus" ? "audio/ogg" : "audio/mpeg" };
}

export async function stt(
  audio: Blob,
  filename: string,
  lang: string | null,
): Promise<{ transcript: string; lang: string | null } | { error: string; status?: number }> {
  const key = sarvamKey();
  if (!key) return { error: "key_not_set" };
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", process.env.SARVAM_STT_MODEL || "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", lang && STT_LANGS.has(lang) ? lang : "unknown");
  form.append(
    "keyterms",
    JSON.stringify(["cheque", "complaint", "notice", "condonation", "Section 138", "CJM", "agli tareekh", "Lucknow"]),
  );
  const res = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": key },
    body: form,
  });
  if (!res.ok) return { error: `stt_failed: ${(await res.text()).slice(0, 300)}`, status: res.status };
  const data = (await res.json()) as { transcript?: string; language_code?: string | null };
  return { transcript: data.transcript ?? "", lang: data.language_code ?? null };
}
