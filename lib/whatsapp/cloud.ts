import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { describeError } from "./errors";

export { describeError, isRetryable, isWindowClosed, type WaErrorInfo } from "./errors";

/**
 * WhatsApp Cloud API (Meta Graph API) client: send hearing updates, voice notes and documents
 * to clients, and parse/verify the inbound webhook. Every network call goes through global
 * `fetch`; nothing here throws for API errors, it returns `{ ok: false, message, hint }`.
 *
 * Docs: developers.facebook.com/documentation/business-messaging/whatsapp
 */

/** Graph API v27.0 was released on 4 Nov 2026 and is what Meta's WhatsApp docs use in their examples. */
export const DEFAULT_API_VERSION = "v27.0";
export const GRAPH_BASE = "https://graph.facebook.com";

export const LIMITS = {
  textBody: 4096,
  caption: 1024,
  /** WhatsApp shows a play button only for voice notes up to 512 KB; larger ones show a download arrow. */
  voicePlayIconBytes: 512 * 1024,
  /** Media URLs returned by GET /{media-id} stop working after 5 minutes. */
  mediaUrlTtlMs: 5 * 60 * 1000,
} as const;

const MB = 1024 * 1024;

/** Upload types WhatsApp accepts, with their size limits. */
export const SUPPORTED_MEDIA: Record<string, { kind: "audio" | "document" | "image" | "video"; maxBytes: number; ext: string }> = {
  "audio/aac": { kind: "audio", maxBytes: 16 * MB, ext: "aac" },
  "audio/amr": { kind: "audio", maxBytes: 16 * MB, ext: "amr" },
  "audio/mpeg": { kind: "audio", maxBytes: 16 * MB, ext: "mp3" },
  "audio/mp4": { kind: "audio", maxBytes: 16 * MB, ext: "m4a" },
  "audio/ogg": { kind: "audio", maxBytes: 16 * MB, ext: "ogg" },
  "text/plain": { kind: "document", maxBytes: 100 * MB, ext: "txt" },
  "application/pdf": { kind: "document", maxBytes: 100 * MB, ext: "pdf" },
  "application/msword": { kind: "document", maxBytes: 100 * MB, ext: "doc" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { kind: "document", maxBytes: 100 * MB, ext: "docx" },
  "application/vnd.ms-excel": { kind: "document", maxBytes: 100 * MB, ext: "xls" },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { kind: "document", maxBytes: 100 * MB, ext: "xlsx" },
  "application/vnd.ms-powerpoint": { kind: "document", maxBytes: 100 * MB, ext: "ppt" },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": { kind: "document", maxBytes: 100 * MB, ext: "pptx" },
  "image/jpeg": { kind: "image", maxBytes: 5 * MB, ext: "jpg" },
  "image/png": { kind: "image", maxBytes: 5 * MB, ext: "png" },
  "image/webp": { kind: "image", maxBytes: 5 * MB, ext: "webp" },
  "video/mp4": { kind: "video", maxBytes: 16 * MB, ext: "mp4" },
  "video/3gpp": { kind: "video", maxBytes: 16 * MB, ext: "3gp" },
};

/* ------------------------------------------------------------------ config */

export interface WaConfig {
  token?: string;
  phoneNumberId?: string;
  apiVersion: string;
  verifyToken?: string;
  appSecret?: string;
}

function env(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}

function normalizeVersion(raw: string | undefined): string {
  const v = raw?.trim();
  if (!v || !/^v?\d+(\.\d+)?$/i.test(v)) return DEFAULT_API_VERSION;
  const n = v.replace(/^v/i, "");
  return `v${n.includes(".") ? n : `${n}.0`}`;
}

export function waConfig(): WaConfig {
  return {
    token: env("WHATSAPP_TOKEN"),
    phoneNumberId: env("WHATSAPP_PHONE_NUMBER_ID"),
    apiVersion: normalizeVersion(env("WHATSAPP_API_VERSION")),
    verifyToken: env("WHATSAPP_VERIFY_TOKEN"),
    appSecret: env("WHATSAPP_APP_SECRET"),
  };
}

export function whatsappConfigured(): boolean {
  const c = waConfig();
  return Boolean(c.token && c.phoneNumberId);
}

/* ------------------------------------------------------------------ phone numbers */

/** Zero code points of the Indic (and a few other) digit blocks an STT transcript may contain. */
const DIGIT_ZEROS = [0x0660, 0x06f0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x1c50, 0xabf0, 0xff10];

function asciiDigits(s: string): string {
  let out = "";
  for (const ch of s) {
    const cp = ch.codePointAt(0) ?? 0;
    const zero = cp > 0x7f ? DIGIT_ZEROS.find((z) => cp >= z && cp <= z + 9) : undefined;
    out += zero === undefined ? ch : String(cp - zero);
  }
  return out;
}

/**
 * Normalise a phone number to WhatsApp's digits-only form (country code, no plus).
 *   "+91 98390 41207" | "09839041207" | "9839041207" | "919839041207" → "919839041207"
 * Indian numbers must be 10-digit mobiles (starting 6–9). Without a plus, an 11–15 digit number that
 * is not an Indian pattern is taken as already international (that is how webhook `wa_id`s look).
 * Returns null for anything that is not a plausible number.
 */
export function normalizePhone(input: string, defaultCountry = "91"): string | null {
  if (typeof input !== "string") return null;
  const raw = asciiDigits(input).trim();
  if (!raw || !/^\+?[\d\s\-().]+$/.test(raw)) return null;
  const cc = defaultCountry.replace(/\D/g, "") || "91";
  let digits = raw.replace(/\D/g, "");
  let international = raw.startsWith("+");
  if (!international && digits.startsWith("00")) {
    digits = digits.slice(2);
    international = true;
  }
  if (!international) {
    if (digits.startsWith("0")) {
      digits = cc + digits.replace(/^0+/, "");
    } else if (cc === "91") {
      if (digits.length === 10) digits = cc + digits;
      else if (digits.length < 11) return null;
    } else if (!(digits.startsWith(cc) && digits.length >= cc.length + 8)) {
      digits = cc + digits;
    }
  }
  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
  if (digits.startsWith("91") && !/^91[6-9]\d{9}$/.test(digits)) return null;
  return digits;
}

/* ------------------------------------------------------------------ results */

export type WaFailure = {
  ok: false;
  /** Meta's error code, when the failure came from WhatsApp. */
  code?: number;
  message: string;
  /** Plain-English advice for the advocate. */
  hint: string;
  /** HTTP status, when there was a response. */
  status?: number;
  /** Meta's error_data.details, useful in logs. */
  details?: string;
};

export type WaResult<T extends object = object> = ({ ok: true } & T) | WaFailure;

export type SendResult = WaResult<{ messageId: string; waId?: string }>;

function fail(message: string, hint: string, extra: Partial<WaFailure> = {}): WaFailure {
  return { ok: false, message, hint, ...extra };
}

function failFromCode(code: number | undefined, message?: string, extra: Partial<WaFailure> = {}): WaFailure {
  const info = describeError(code, message);
  return { ok: false, code, message: info.message, hint: info.hint, ...extra };
}

const NOT_CONFIGURED = (): WaFailure =>
  fail(
    "WhatsApp is not configured",
    "Set WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID (Meta's dashboard → WhatsApp → API Setup), then restart Munshi.",
  );

const BAD_NUMBER = (to: string): WaFailure =>
  fail(`"${to}" is not a valid WhatsApp number`, "Use the client's 10-digit mobile number, or the full number with + and country code.");

/* ------------------------------------------------------------------ http */

type Dict = Record<string, unknown>;
const dict = (x: unknown): Dict => (x && typeof x === "object" && !Array.isArray(x) ? (x as Dict) : {});
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const str = (x: unknown): string | undefined => (typeof x === "string" ? x : typeof x === "number" ? String(x) : undefined);

const API_TIMEOUT_MS = 20_000;
const MEDIA_TIMEOUT_MS = 60_000;

function timeoutSignal(ms: number): AbortSignal | undefined {
  return typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(ms) : undefined;
}

function networkFailure(e: unknown): WaFailure {
  const name = e instanceof Error ? e.name : "";
  if (name === "TimeoutError" || name === "AbortError") {
    return fail("WhatsApp did not respond in time", "The connection to WhatsApp timed out — try again in a minute.");
  }
  const msg = e instanceof Error ? e.message : String(e);
  return fail(`Could not reach WhatsApp: ${msg}`, "Check the server's internet connection, then try again.");
}

async function graph(
  cfg: WaConfig,
  path: string,
  init: { method: "GET" | "POST"; json?: unknown; form?: FormData },
  timeoutMs = API_TIMEOUT_MS,
): Promise<WaResult<{ data: Dict }>> {
  const headers: Record<string, string> = { Authorization: `Bearer ${cfg.token}` };
  let body: string | FormData | undefined;
  if (init.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.json);
  } else if (init.form) {
    body = init.form;
  }
  let res: Response;
  try {
    res = await fetch(`${GRAPH_BASE}/${cfg.apiVersion}/${path}`, {
      method: init.method,
      headers,
      body,
      signal: timeoutSignal(timeoutMs),
    });
  } catch (e) {
    return networkFailure(e);
  }
  const text = await res.text().catch(() => "");
  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = undefined;
  }
  const data = dict(parsed);
  const err = data.error !== undefined ? dict(data.error) : undefined;
  if (!res.ok || err) {
    const code = typeof err?.code === "number" ? err.code : res.status === 401 ? 190 : undefined;
    const message = str(err?.message) ?? (parsed === undefined ? `WhatsApp returned HTTP ${res.status}` : undefined);
    return failFromCode(code, message, { status: res.status, details: str(dict(err?.error_data).details) });
  }
  if (parsed === undefined) return fail("WhatsApp returned an unreadable response", "Try again in a minute.", { status: res.status });
  return { ok: true, data };
}

/* ------------------------------------------------------------------ sending */

async function sendMessage(to: string, type: string, content: Dict, extra: Dict = {}): Promise<SendResult> {
  const cfg = waConfig();
  if (!cfg.token || !cfg.phoneNumberId) return NOT_CONFIGURED();
  const phone = normalizePhone(to);
  if (!phone) return BAD_NUMBER(to);
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    // With no plus, Meta prepends the business number's own country code, so always send E.164.
    to: `+${phone}`,
    type,
    [type]: content,
    ...extra,
  };
  const r = await graph(cfg, `${encodeURIComponent(cfg.phoneNumberId)}/messages`, { method: "POST", json: payload });
  if (!r.ok) return r;
  const messageId = str(dict(list(r.data.messages)[0]).id);
  if (!messageId) return fail("WhatsApp accepted the request but returned no message id", "Check the WhatsApp chat; if nothing arrived, send again.");
  return { ok: true, messageId, waId: str(dict(list(r.data.contacts)[0]).wa_id) };
}

export interface SendTextOpts {
  /** Show a link preview for the first URL in the body. Default false. */
  previewUrl?: boolean;
  /** wamid of a message to quote-reply to. */
  replyTo?: string;
}

export function sendText(to: string, body: string, opts: SendTextOpts = {}): Promise<SendResult> {
  if (!body || !body.trim()) return Promise.resolve(fail("Message is empty", "Type or dictate the update before sending."));
  if (body.length > LIMITS.textBody) {
    return Promise.resolve(
      fail(`Message is too long (${body.length} characters; WhatsApp allows ${LIMITS.textBody})`, "Shorten the update or split it into two messages."),
    );
  }
  const extra = opts.replyTo ? { context: { message_id: opts.replyTo } } : {};
  return sendMessage(to, "text", { preview_url: Boolean(opts.previewUrl), body }, extra);
}

/** Send uploaded audio. `voice: true` makes it a voice note (needs OGG/Opus mono). */
export function sendAudio(to: string, mediaId: string, opts: { voice?: boolean } = {}): Promise<SendResult> {
  if (!mediaId) return Promise.resolve(fail("No audio to send", "Upload the audio first, then send it."));
  return sendMessage(to, "audio", opts.voice ? { id: mediaId, voice: true } : { id: mediaId });
}

/** Send an uploaded document. The filename's extension decides the icon the client sees. */
export function sendDocument(to: string, mediaId: string, filename: string, caption?: string): Promise<SendResult> {
  if (!mediaId) return Promise.resolve(fail("No document to send", "Upload the document first, then send it."));
  if (caption && caption.length > LIMITS.caption) {
    return Promise.resolve(fail(`Caption is too long (${caption.length} characters; WhatsApp allows ${LIMITS.caption})`, "Shorten the caption."));
  }
  const doc: Dict = { id: mediaId, filename };
  if (caption) doc.caption = caption;
  return sendMessage(to, "document", doc);
}

/** WhatsApp rejects template values that contain line breaks, tabs or more than four spaces in a row. */
function cleanParam(v: string): string {
  return v.replace(/[\r\n\t]+/g, " ").replace(/ {4,}/g, "   ").trim();
}

/**
 * Send an approved template — the only kind of message allowed outside the 24-hour window.
 * `bodyParams` as an array fills {{1}}, {{2}}… in order; as an object it fills named {{params}}.
 */
export function sendTemplate(
  to: string,
  name: string,
  lang: string,
  bodyParams?: string[] | Record<string, string>,
): Promise<SendResult> {
  if (!name) return Promise.resolve(fail("No template name given", "Pick an approved template from WhatsApp Manager."));
  const entries: { parameter_name?: string; text: string }[] = Array.isArray(bodyParams)
    ? bodyParams.map((text) => ({ text: cleanParam(String(text)) }))
    : Object.entries(bodyParams ?? {}).map(([k, text]) => ({ parameter_name: k, text: cleanParam(String(text)) }));
  const empty = entries.findIndex((e) => !e.text);
  if (empty >= 0) {
    const label = entries[empty].parameter_name ?? String(empty + 1);
    return Promise.resolve(fail(`Template value {{${label}}} is empty`, "Every placeholder in the template needs a value."));
  }
  const template: Dict = { name, language: { code: lang } };
  if (entries.length) {
    template.components = [
      { type: "body", parameters: entries.map((e) => (e.parameter_name ? { type: "text", parameter_name: e.parameter_name, text: e.text } : { type: "text", text: e.text })) },
    ];
  }
  return sendMessage(to, "template", template);
}

/** Mark an inbound message (and everything before it) as read; optionally show "typing…" for up to 25 s. */
export async function markRead(messageId: string, opts: { typing?: boolean } = {}): Promise<WaResult> {
  const cfg = waConfig();
  if (!cfg.token || !cfg.phoneNumberId) return NOT_CONFIGURED();
  if (!messageId) return fail("No message id given", "Pass the wamid from the inbound webhook.");
  const payload: Dict = { messaging_product: "whatsapp", status: "read", message_id: messageId };
  if (opts.typing) payload.typing_indicator = { type: "text" };
  const r = await graph(cfg, `${encodeURIComponent(cfg.phoneNumberId)}/messages`, { method: "POST", json: payload });
  return r.ok ? { ok: true } : r;
}

/* ------------------------------------------------------------------ media */

function toU8(bytes: Uint8Array | ArrayBuffer): Uint8Array {
  return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
}

/** "audio/ogg; codecs=opus" → "audio/ogg". */
export function baseMime(mime: string): string {
  return mime.split(";")[0].trim().toLowerCase();
}

/** File extension for a MIME type ("ogg", "pdf"…), or "bin". */
export function extForMime(mime: string): string {
  return SUPPORTED_MEDIA[baseMime(mime)]?.ext ?? (baseMime(mime) === "audio/opus" ? "opus" : "bin");
}

/**
 * Upload bytes to WhatsApp and get a media id (valid 30 days) to use in sendAudio/sendDocument.
 * Checks type and size locally first, and for audio/ogg that the bytes really are mono Opus.
 */
export async function uploadMedia(bytes: Uint8Array | ArrayBuffer, mime: string, filename: string): Promise<WaResult<{ id: string }>> {
  const cfg = waConfig();
  if (!cfg.token || !cfg.phoneNumberId) return NOT_CONFIGURED();
  const type = baseMime(mime);
  const spec = SUPPORTED_MEDIA[type];
  const uploadHint = describeError(131053).hint;
  if (!spec) return fail(`WhatsApp does not accept ${type || "this"} files`, uploadHint);
  const u8 = toU8(bytes);
  if (!u8.byteLength) return fail("The file is empty", "Generate the file again, then retry.");
  if (u8.byteLength > spec.maxBytes) {
    return fail(`File is too large (${(u8.byteLength / MB).toFixed(1)} MB; limit ${spec.maxBytes / MB} MB for ${spec.kind})`, uploadHint);
  }
  if (type === "audio/ogg") {
    if (!isOggOpus(u8)) return fail("The OGG file is not Opus-encoded", "Voice notes must be OGG with the Opus codec — re-encode, e.g. ffmpeg -i in.wav -c:a libopus -ac 1 out.ogg.");
    const ch = opusChannels(u8);
    if (ch !== null && ch !== 1) return fail(`The voice note has ${ch} channels; WhatsApp needs mono`, "Re-encode it as mono, e.g. ffmpeg -i in.ogg -c:a libopus -ac 1 out.ogg.");
  }
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", type);
  form.append("file", new Blob([copy], { type }), filename || `file.${spec.ext}`);
  const r = await graph(cfg, `${encodeURIComponent(cfg.phoneNumberId)}/media`, { method: "POST", form }, MEDIA_TIMEOUT_MS);
  if (!r.ok) return r;
  const id = str(r.data.id);
  return id ? { ok: true, id } : fail("WhatsApp accepted the upload but returned no media id", "Try uploading again.");
}

/**
 * Download media a user sent (voice note, document…): GET /{media-id} for a short-lived URL, then
 * GET that URL with the same bearer token. Only the token is needed, not the phone number id.
 */
export async function downloadMedia(
  mediaId: string,
  opts: { maxBytes?: number } = {},
): Promise<WaResult<{ bytes: Uint8Array; mime: string; size: number; sha256?: string }>> {
  const cfg = waConfig();
  if (!cfg.token) return NOT_CONFIGURED();
  if (!mediaId) return fail("No media id given", "Pass the media id from the inbound webhook.");
  const meta = await graph(cfg, encodeURIComponent(mediaId), { method: "GET" });
  if (!meta.ok) return meta;
  const url = str(meta.data.url);
  if (!url) return fail("WhatsApp returned no download link", "The media may have expired (inbound media lasts 7 days) — ask the sender to resend it.");
  const maxBytes = opts.maxBytes ?? 100 * MB;
  const declared = Number(meta.data.file_size);
  if (Number.isFinite(declared) && declared > maxBytes) {
    return fail(`File is too large to fetch (${(declared / MB).toFixed(1)} MB)`, "Ask the sender for a smaller file.");
  }
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Authorization: `Bearer ${cfg.token}`, "User-Agent": "munshi-whatsapp/1.0" },
      signal: timeoutSignal(MEDIA_TIMEOUT_MS),
    });
  } catch (e) {
    return networkFailure(e);
  }
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) return failFromCode(190, `Media download refused (HTTP ${res.status})`, { status: res.status });
    return fail(`Media download failed (HTTP ${res.status})`, "Download links last only 5 minutes — try again to fetch a fresh one.", { status: res.status });
  }
  const contentType = res.headers.get("content-type") ?? "";
  if (baseMime(contentType) === "text/html") {
    return fail("WhatsApp returned a web page instead of the file", "Try the download again; if it persists, generate a new access token.", { status: res.status });
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.byteLength > maxBytes) return fail(`File is too large (${(bytes.byteLength / MB).toFixed(1)} MB)`, "Ask the sender for a smaller file.");
  const mime = str(meta.data.mime_type) || contentType || "application/octet-stream";
  return { ok: true, bytes, mime, size: bytes.byteLength, sha256: str(meta.data.sha256) };
}

/* ------------------------------------------------------------------ audio sniffing */

function indexOfAscii(bytes: Uint8Array, needle: string, limit: number): number {
  const end = Math.min(bytes.length, limit) - needle.length;
  outer: for (let i = 0; i <= end; i++) {
    for (let j = 0; j < needle.length; j++) if (bytes[i + j] !== needle.charCodeAt(j)) continue outer;
    return i;
  }
  return -1;
}

/** True for an Ogg container whose first stream is Opus ("OggS" magic + "OpusHead" in the first page). */
export function isOggOpus(bytes: Uint8Array): boolean {
  return bytes.length >= 36 && indexOfAscii(bytes, "OggS", 4) === 0 && indexOfAscii(bytes, "OpusHead", 108) >= 0;
}

/** Channel count from the OpusHead packet, or null if it is not Ogg/Opus. */
export function opusChannels(bytes: Uint8Array): number | null {
  if (indexOfAscii(bytes, "OggS", 4) !== 0) return null;
  const i = indexOfAscii(bytes, "OpusHead", 108);
  return i >= 0 && i + 9 < bytes.length ? bytes[i + 9] : null;
}

/** True for MP3: an ID3v2 tag, or an MPEG-1/2/2.5 Layer III frame header. */
export function isMp3(bytes: Uint8Array): boolean {
  if (bytes.length >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  if (bytes.length < 4 || bytes[0] !== 0xff || (bytes[1] & 0xe0) !== 0xe0) return false;
  const version = (bytes[1] >> 3) & 0x03;
  const layer = (bytes[1] >> 1) & 0x03;
  const bitrate = (bytes[2] >> 4) & 0x0f;
  const rate = (bytes[2] >> 2) & 0x03;
  return version !== 0x01 && layer === 0x01 && bitrate !== 0x0f && bitrate !== 0x00 && rate !== 0x03;
}

/* ------------------------------------------------------------------ webhook */

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * Meta's subscription handshake: GET ?hub.mode=subscribe&hub.verify_token=…&hub.challenge=…
 * Respond 200 with `challenge` as plain text when ok, otherwise 403.
 */
export function verifyWebhook(
  params: URLSearchParams,
  verifyToken: string | undefined = waConfig().verifyToken,
): { ok: true; challenge: string } | { ok: false } {
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");
  if (!verifyToken || mode !== "subscribe" || token === null || challenge === null) return { ok: false };
  return safeEqual(token, verifyToken) ? { ok: true, challenge } : { ok: false };
}

/**
 * Check X-Hub-Signature-256 ("sha256=<hex HMAC of the raw body, keyed by the app secret>").
 * Pass the body exactly as received (`await req.text()`), never a re-serialised JSON object.
 * Returns true when no app secret is configured, so local testing works without one.
 */
export function verifySignature(
  rawBody: string | Uint8Array,
  header: string | null,
  appSecret: string | undefined = waConfig().appSecret,
): boolean {
  if (!appSecret) return true;
  if (!header) return false;
  const m = /^sha256=([0-9a-f]{64})$/i.exec(header.trim());
  if (!m) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(m[1], "hex"));
}

export type InboundKind = "text" | "audio" | "document" | "image" | "button" | "other";

export interface InboundMessage {
  /** wamid — use it to de-duplicate (Meta retries webhooks) and for markRead. */
  id: string;
  /** Sender's WhatsApp number, digits only. Falls back to the business-scoped user id if the number is hidden. */
  from: string;
  /** Business-scoped user id (from_user_id), present on newer payloads. */
  userId?: string;
  /** Sender's WhatsApp profile name. */
  name?: string;
  /** Unix seconds. */
  timestamp: number;
  kind: InboundKind;
  /** WhatsApp's own type string: text, audio, interactive, reaction, video… */
  type: string;
  /** Text body, media caption, or the title of the tapped button. */
  text?: string;
  /** Button payload or interactive reply id. */
  payload?: string;
  mediaId?: string;
  mime?: string;
  filename?: string;
  /** True when the audio was recorded with WhatsApp's mic button (a voice note). */
  voice?: boolean;
  /** Reaction emoji (type "reaction"). */
  emoji?: string;
  /** wamid of the message this one replies or reacts to. */
  replyTo?: string;
  /** Business phone number id that received it. */
  phoneNumberId?: string;
}

export type StatusValue = "sent" | "delivered" | "read" | "played" | "failed";

export interface StatusUpdate {
  /** wamid of the message we sent. */
  id: string;
  status: StatusValue | (string & {});
  timestamp: number;
  /** Recipient's number (or business-scoped user id). */
  recipient: string;
  phoneNumberId?: string;
  /** Present on failed statuses: Meta's first error, with an advocate-facing hint. */
  error?: { code?: number; title?: string; message: string; details?: string; hint: string };
}

const MEDIA_TYPES = new Set(["audio", "document", "image", "video", "sticker"]);

function parseMessage(m: Dict, names: Map<string, string>, phoneNumberId: string | undefined): InboundMessage | null {
  const id = str(m.id);
  const type = str(m.type) ?? "unknown";
  const userId = str(m.from_user_id);
  const from = str(m.from) ?? userId;
  if (!id || !from) return null;
  const msg: InboundMessage = {
    id,
    from,
    timestamp: Number(m.timestamp) || 0,
    kind: "other",
    type,
  };
  if (userId) msg.userId = userId;
  const name = names.get(from) ?? (userId ? names.get(userId) : undefined);
  if (name) msg.name = name;
  if (phoneNumberId) msg.phoneNumberId = phoneNumberId;
  const replyTo = str(dict(m.context).id);
  if (replyTo) msg.replyTo = replyTo;

  if (MEDIA_TYPES.has(type)) {
    const media = dict(m[type]);
    msg.mediaId = str(media.id);
    msg.mime = str(media.mime_type);
    const caption = str(media.caption);
    if (caption) msg.text = caption;
    const filename = str(media.filename);
    if (filename) msg.filename = filename;
    if (type === "audio") msg.voice = media.voice === true;
  }

  switch (type) {
    case "text":
      msg.kind = "text";
      msg.text = str(dict(m.text).body) ?? "";
      break;
    case "audio":
    case "document":
    case "image":
      msg.kind = type;
      break;
    case "button": {
      const b = dict(m.button);
      msg.kind = "button";
      msg.text = str(b.text);
      msg.payload = str(b.payload);
      break;
    }
    case "interactive": {
      const it = dict(m.interactive);
      const reply = dict(it[str(it.type) ?? ""] ?? it.button_reply ?? it.list_reply);
      msg.kind = "button";
      msg.text = str(reply.title);
      msg.payload = str(reply.id);
      break;
    }
    case "reaction": {
      const r = dict(m.reaction);
      msg.emoji = str(r.emoji);
      const target = str(r.message_id);
      if (target) msg.replyTo = target;
      break;
    }
  }
  return msg;
}

function parseStatus(s: Dict, phoneNumberId: string | undefined): StatusUpdate | null {
  const id = str(s.id);
  const status = str(s.status);
  if (!id || !status) return null;
  const out: StatusUpdate = {
    id,
    status,
    timestamp: Number(s.timestamp) || 0,
    recipient: str(s.recipient_id) ?? str(s.recipient_user_id) ?? "",
  };
  if (phoneNumberId) out.phoneNumberId = phoneNumberId;
  const first = list(s.errors)[0];
  if (first !== undefined) {
    const e = dict(first);
    const code = typeof e.code === "number" ? e.code : undefined;
    const info = describeError(code, str(e.message) ?? str(e.title));
    out.error = { code, title: str(e.title), message: info.message, details: str(dict(e.error_data).details), hint: info.hint };
  }
  return out;
}

/** Flatten a webhook POST body into inbound messages and delivery statuses. Never throws. */
export function parseWebhook(body: unknown): { messages: InboundMessage[]; statuses: StatusUpdate[] } {
  const messages: InboundMessage[] = [];
  const statuses: StatusUpdate[] = [];
  const root = dict(body);
  if (root.object !== undefined && root.object !== "whatsapp_business_account") return { messages, statuses };
  for (const entry of list(root.entry)) {
    for (const change of list(dict(entry).changes)) {
      const c = dict(change);
      if (c.field !== undefined && c.field !== "messages") continue;
      const value = dict(c.value);
      const phoneNumberId = str(dict(value.metadata).phone_number_id);
      const names = new Map<string, string>();
      for (const contact of list(value.contacts)) {
        const ct = dict(contact);
        const name = str(dict(ct.profile).name);
        if (!name) continue;
        const waId = str(ct.wa_id);
        const userId = str(ct.user_id);
        if (waId) names.set(waId, name);
        if (userId) names.set(userId, name);
      }
      for (const m of list(value.messages)) {
        const parsed = parseMessage(dict(m), names, phoneNumberId);
        if (parsed) messages.push(parsed);
      }
      for (const s of list(value.statuses)) {
        const parsed = parseStatus(dict(s), phoneNumberId);
        if (parsed) statuses.push(parsed);
      }
    }
  }
  return { messages, statuses };
}
