import "server-only";
import { sql } from "./db";
import { sarvamKey, tts, TTS_LANGS } from "./sarvam";
import { isOggOpus, normalizePhone, sendAudio, sendText, uploadMedia, type WaFailure } from "../whatsapp/cloud";

export interface SendOutcome {
  ok: boolean;
  to?: string;
  voice?: boolean;
  messageId?: string;
  message?: string;
  hint?: string;
  code?: number;
}

async function log(userId: string | null, row: { caseId?: string | null; peer: string; lang?: string | null; kind: string; body?: string | null; providerId?: string | null; status: string; error?: string | null; direction?: "out" | "in" }) {
  await sql`
    insert into messages (user_id, case_id, direction, channel, peer, lang, kind, body, provider_id, status, error)
    values (${userId}, ${row.caseId ?? null}, ${row.direction ?? "out"}, 'whatsapp', ${row.peer}, ${row.lang ?? null}, ${row.kind},
            ${row.body ?? null}, ${row.providerId ?? null}, ${row.status}, ${row.error ?? null})`.catch(() => {});
}

const fail = (r: WaFailure): SendOutcome => ({ ok: false, message: r.message, hint: r.hint, code: r.code });

/**
 * A client update on WhatsApp: the text, then the same words as a voice note in the client's
 * language when Sarvam can speak it (Ogg/Opus voice note, or MP3 audio as a fallback).
 */
export async function sendClientUpdate(userId: string | null, input: { to: string; text: string; lang: string; caseId?: string | null }): Promise<SendOutcome> {
  const to = normalizePhone(input.to);
  if (!to) return { ok: false, message: "No valid WhatsApp number", hint: "Add the client's number to the case, or set a test number in Settings." };

  const t = await sendText(to, input.text);
  await log(userId, { caseId: input.caseId, peer: to, lang: input.lang, kind: "text", body: input.text, providerId: t.ok ? t.messageId : null, status: t.ok ? "sent" : "failed", error: t.ok ? null : t.message });
  if (!t.ok) return { ...fail(t), to };

  let voice = false;
  if (sarvamKey() && TTS_LANGS.has(input.lang)) {
    let audio = await tts(input.text, input.lang, "opus");
    let mime = "audio/ogg";
    if ("bytes" in audio && !isOggOpus(new Uint8Array(audio.bytes))) {
      audio = await tts(input.text, input.lang, "mp3");
      mime = "audio/mpeg";
    }
    if ("bytes" in audio) {
      const up = await uploadMedia(new Uint8Array(audio.bytes), mime, mime === "audio/ogg" ? "update.ogg" : "update.mp3");
      if (up.ok) {
        const a = await sendAudio(to, up.id, { voice: mime === "audio/ogg" });
        voice = a.ok;
        await log(userId, { caseId: input.caseId, peer: to, lang: input.lang, kind: "voice", providerId: a.ok ? a.messageId : null, status: a.ok ? "sent" : "failed", error: a.ok ? null : a.message });
      }
    }
  }
  return { ok: true, to, voice, messageId: t.messageId };
}

export async function updateStatus(providerId: string, status: string, error?: string | null) {
  await sql`update messages set status = ${status}, error = coalesce(${error ?? null}, error) where provider_id = ${providerId}`.catch(() => {});
}

export { log as logMessage };
