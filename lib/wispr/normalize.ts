import type { TranscriptLine } from "@/lib/types";
import { parseSegments, parseTranscript } from "@/lib/intake/parse-transcript";

/**
 * Pure heuristics for talking to Wispr's MCP server.
 * Wispr does not document its tool names or result shapes, so everything here
 * guesses from names, descriptions, JSON keys and markdown layout.
 */

/* ───────────────────────── shapes ───────────────────────── */

export interface WisprMeeting {
  id: string;
  title: string;
  startedAt?: string;
  durationSec?: number;
  participants?: string[];
  summary?: string;
}

export interface JsonSchemaProp {
  type?: string | string[];
  description?: string;
  enum?: unknown[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  format?: string;
  items?: JsonSchemaProp;
}

export interface ToolLite {
  name: string;
  title?: string;
  description?: string;
  inputSchema?: { type?: string; properties?: Record<string, JsonSchemaProp>; required?: string[] };
}

export interface PickedTools {
  search?: ToolLite;
  list?: ToolLite;
  meeting?: ToolLite;
  transcript?: ToolLite;
}

export interface ArgIntent {
  query?: string;
  /** "max" asks for the schema's maximum, when it declares one. */
  limit?: number | "max";
  meetingId?: string;
  cursor?: string;
  offset?: number;
  page?: number;
  /** Ask for the transcript when the tool has an include-transcript flag. */
  transcript?: boolean;
}

/** Where the next portion starts. `more` means "there is more" without saying where. */
export interface PageHint {
  cursor?: string;
  offset?: number;
  page?: number;
  more?: boolean;
}

export interface TranscriptPortion {
  segments: Record<string, unknown>[] | null;
  text: string;
}

/* ───────────────────────── errors ───────────────────────── */

export type WisprErrorCode =
  | "no_server_url"
  | "bad_server_url"
  | "not_connected"
  | "reauth_required"
  | "rate_limited"
  | "timeout"
  | "unreachable"
  | "unsupported_server"
  | "not_found"
  | "state_mismatch"
  | "auth_failed"
  | "mcp_error";

export const NO_SERVER_URL_HINT = "Open Wispr Flow → Settings → MCP and copy the Server URL";

const MESSAGES: Record<WisprErrorCode, string> = {
  no_server_url: "Wispr's MCP server URL is not set.",
  bad_server_url: "That doesn't look like a server URL. Copy it from Wispr Flow → Settings → MCP.",
  not_connected: "Wispr is not connected yet.",
  reauth_required: "Your Wispr sign-in has expired. Sign in to Wispr again.",
  rate_limited: "Wispr says too many requests. Wait about a minute, then try again.",
  timeout: "Wispr took too long to answer. Try again.",
  unreachable: "Couldn't reach the Wispr server. Check the server URL and your internet connection.",
  unsupported_server: "Connected to Wispr, but this server has no tools for Notetaker meetings.",
  not_found: "Wispr couldn't find that meeting.",
  state_mismatch: "That Wispr sign-in link has expired or was already used. Connect again.",
  auth_failed: "Wispr sign-in failed.",
  mcp_error: "Wispr returned an error.",
};

const STATUS: Record<WisprErrorCode, number> = {
  no_server_url: 400,
  bad_server_url: 400,
  not_connected: 409,
  reauth_required: 409,
  rate_limited: 429,
  timeout: 504,
  unreachable: 502,
  unsupported_server: 502,
  not_found: 404,
  state_mismatch: 400,
  auth_failed: 502,
  mcp_error: 502,
};

export interface WisprErrorExtra {
  /** Wispr sign-in URL, when signing in again would fix it. */
  url?: string;
  retryAfterSec?: number;
  tools?: string[];
}

export class WisprError extends Error {
  readonly code: WisprErrorCode;
  readonly extra: WisprErrorExtra;
  constructor(code: WisprErrorCode, message?: string, extra: WisprErrorExtra = {}) {
    super(message || MESSAGES[code]);
    this.name = "WisprError";
    this.code = code;
    this.extra = extra;
  }
  get status(): number {
    return STATUS[this.code];
  }
  toJSON() {
    return {
      error: this.code,
      message: this.message,
      ...(this.code === "no_server_url" ? { hint: NO_SERVER_URL_HINT } : {}),
      ...this.extra,
    };
  }
}

const short = (s: string, n = 200) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Turn any thrown value (or an isError tool text) into a WisprError with a message the UI can show. */
export function classifyError(e: unknown): WisprError {
  if (e instanceof WisprError) return e;
  const err = (typeof e === "object" && e !== null ? e : {}) as {
    code?: unknown;
    message?: unknown;
    name?: unknown;
    cause?: { code?: unknown; message?: unknown };
  };
  const msg = typeof e === "string" ? e : String(err.message ?? "");
  const code = typeof err.code === "number" ? err.code : undefined;
  const cause = `${String(err.cause?.code ?? "")} ${String(err.cause?.message ?? "")}`;
  const name = String(err.name ?? "");

  if (code === 429 || /too many requests|rate.?limit/i.test(msg)) {
    return new WisprError("rate_limited", undefined, { retryAfterSec: 60 });
  }
  if (code === 401 || /\bunauthori[sz]ed\b|invalid[_ ]token|token (?:has )?expired/i.test(msg)) {
    return new WisprError("reauth_required");
  }
  if (code === 403) return new WisprError("auth_failed", "Wispr refused access. Disconnect and connect Wispr again.");
  if (code === -32001 || name === "AbortError" || name === "TimeoutError" || /timed? ?out|\baborted\b/i.test(msg)) {
    return new WisprError("timeout");
  }
  if (code === 404 || code === 405) {
    return new WisprError(
      "unreachable",
      `That URL didn't answer like an MCP server (HTTP ${code}). Re-copy it from Wispr Flow → Settings → MCP.`,
    );
  }
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|ECONNRESET|EAI_AGAIN|getaddrinfo|socket hang up|network|certificate|CERT_/i.test(`${msg} ${cause}`)) {
    return new WisprError("unreachable");
  }
  if (code !== undefined && code >= 500 && code < 600) {
    return new WisprError("unreachable", `Wispr's server had a problem (HTTP ${code}). Try again shortly.`);
  }
  if (/dynamic client registration|client registration|invalid_client|invalid_redirect_uri|redirect_uri|unauthorized_client|invalid_grant|PKCE|code verifier/i.test(msg)) {
    return new WisprError("auth_failed", `Wispr sign-in failed: ${short(msg)}`);
  }
  if (/not found|no such|does not exist|unknown meeting|no meeting/i.test(msg)) {
    return new WisprError("not_found");
  }
  return new WisprError("mcp_error", msg ? `Wispr returned an error: ${short(msg)}` : undefined);
}

/* ───────────────────────── small utils ───────────────────────── */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const norm = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, "");
const str = (v: unknown): string | undefined =>
  typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : undefined;

function normMap(o: Obj): Map<string, unknown> {
  const m = new Map<string, unknown>();
  for (const [k, v] of Object.entries(o)) if (!m.has(norm(k))) m.set(norm(k), v);
  return m;
}

/** First present, non-empty value among `keys`, matching keys case- and punctuation-insensitively. */
function field(o: Obj | Map<string, unknown>, keys: string[]): unknown {
  const m = o instanceof Map ? o : normMap(o);
  for (const k of keys) {
    const v = m.get(norm(k));
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return undefined;
}

function words(s: string): string[] {
  return s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}
const stem = (w: string) =>
  w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;

/** Pull the server URL out of whatever the user pasted (a bare URL, a JSON config snippet, a sentence). */
export function normalizeServerUrl(input: string): string | undefined {
  const m = /https?:\/\/[^\s"'`<>()[\]{},]+/i.exec(input.trim());
  if (!m) return undefined;
  const raw = m[0].replace(/[.,;:]+$/, "");
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return undefined;
    return u.href;
  } catch {
    return undefined;
  }
}

/* ───────────────────────── tool discovery ───────────────────────── */

const STRONG = new Set(["meeting", "notetaker", "recording", "conversation"]);
const WEAK = new Set(["note", "call", "session", "document", "doc", "record"]);
const CAL = new Set(["calendar", "event", "schedule", "agenda", "availability"]);
const GET = new Set(["get", "read", "fetch", "retrieve", "show", "open", "view", "load", "download", "export", "detail", "info", "describe"]);
const LIST = new Set(["list", "recent", "browse", "latest", "enumerate"]);
const SEARCH = new Set(["search", "find", "query", "lookup"]);
const TRANSCRIPT = new Set(["transcript", "transcription", "caption", "utterance"]);
const PAGING_WORDS = ["portion", "chunk", "page", "cursor", "offset", "part", "paginate", "paginated", "continue"];

const has = (set: Set<string>, vocab: Set<string>) => [...vocab].some((w) => set.has(w));

interface Features {
  raw: string[];
  name: Set<string>;
  desc: Set<string>;
  roles: ParamRoles;
  req: Set<string>;
  plural: boolean;
  calendarOnly: boolean;
}

function features(t: ToolLite): Features {
  const raw = words(t.name);
  const name = new Set(raw.map(stem));
  const desc = new Set(words(`${t.title ?? ""} ${t.description ?? ""}`).map(stem));
  const isNoun = (w: string) => STRONG.has(stem(w)) || WEAK.has(stem(w));
  return {
    raw,
    name,
    desc,
    roles: paramRoles(t),
    req: new Set(t.inputSchema?.required ?? []),
    plural: raw.some((w) => isNoun(w) && stem(w) !== w),
    calendarOnly: has(name, CAL) && !has(name, STRONG),
  };
}

function scoreTranscript(f: Features): number {
  const inName = has(f.name, TRANSCRIPT);
  const inDesc = has(f.desc, TRANSCRIPT);
  if ((!inName && !inDesc) || f.calendarOnly) return 0;
  let s = 0;
  if (inName) s += 8;
  if (inDesc) s += 3;
  if (has(f.name, STRONG)) s += 1;
  if (has(f.name, GET)) s += 1;
  if (has(f.name, SEARCH) || has(f.name, LIST)) s -= 6;
  if (f.name.has("summary") || f.name.has("summarize")) s -= 4;
  s += f.roles.id ? 2 : -4;
  if (PAGING_WORDS.some((w) => f.desc.has(w))) s += 1;
  return s;
}

function scoreMeeting(f: Features): number {
  const generic = f.raw.length === 1 && GET.has(f.raw[0]);
  const noun = has(f.name, STRONG) || has(f.name, WEAK) || has(f.desc, STRONG);
  if ((!noun && !generic) || f.calendarOnly) return 0;
  let s = 0;
  if (has(f.name, STRONG)) s += 4;
  else if (f.name.has("note")) s += 3;
  else if (has(f.name, WEAK)) s += 2;
  if (has(f.name, GET)) s += 3;
  if (generic) s += 4;
  if (has(f.name, SEARCH) || has(f.name, LIST)) s -= 6;
  if (has(f.name, TRANSCRIPT)) s -= 2;
  if (f.plural && !generic) s -= 3;
  s += f.roles.id ? 2 : -6;
  if (has(f.desc, STRONG)) s += 2;
  return s;
}

function scoreList(f: Features): number {
  const noun = has(f.name, STRONG) || has(f.name, WEAK) || has(f.desc, STRONG);
  if (!noun || f.calendarOnly) return 0;
  let s = 0;
  if (has(f.name, LIST) || f.name.has("all")) s += 5;
  if (has(f.name, STRONG)) s += 4;
  else if (has(f.name, WEAK)) s += 2;
  if (f.plural) s += 3;
  if (has(f.name, SEARCH)) s -= 2;
  if (has(f.name, TRANSCRIPT)) s -= 4;
  if (f.roles.id && f.req.has(f.roles.id)) s -= 8;
  if (f.roles.query && f.req.has(f.roles.query)) s -= 3;
  if (["list", "recent", "latest", "browse"].some((w) => f.desc.has(w))) s += 2;
  if (has(f.desc, STRONG)) s += 2;
  return s;
}

function scoreSearch(f: Features): number {
  const named = has(f.name, SEARCH);
  if ((!named && !(f.roles.query && f.desc.has("search"))) || f.calendarOnly) return 0;
  let s = 0;
  if (named) s += 6;
  if (has(f.name, STRONG)) s += 3;
  else if (has(f.name, WEAK)) s += 1;
  s += f.roles.query ? 3 : -4;
  if (f.desc.has("search")) s += 2;
  if (has(f.desc, STRONG)) s += 2;
  return s;
}

const MIN_SCORE = 5;

/** Pick which of the server's tools to use for each job, by name, description and parameters. */
/** A tool is usable only if Munshi can fill every argument it requires (no folder ids, user ids…). */
function requiredFillable(t: ToolLite): boolean {
  const req = ((t.inputSchema as { required?: unknown } | undefined)?.required ?? []) as unknown[];
  if (!Array.isArray(req)) return true;
  const fillable = new Set(ROLE_KEYS.flatMap(([, ks]) => ks));
  return req.every((r) => {
    const n = String(r).toLowerCase().replace(/[^a-z0-9]/g, "");
    return fillable.has(n) && !NOT_MEETING_ID.test(n);
  });
}

export function pickTools(tools: ToolLite[]): PickedTools {
  const scored = tools.filter(requiredFillable).map((t) => ({ t, f: features(t) }));
  const best = (score: (f: Features) => number): ToolLite | undefined => {
    let top: ToolLite | undefined;
    let topScore = MIN_SCORE - 1;
    for (const { t, f } of scored) {
      const s = score(f);
      if (s > topScore || (s === topScore && top && t.name.length < top.name.length)) {
        top = t;
        topScore = s;
      }
    }
    return topScore >= MIN_SCORE ? top : undefined;
  };
  const out: PickedTools = {};
  const search = best(scoreSearch);
  const list = best(scoreList);
  const meeting = best(scoreMeeting);
  const transcript = best(scoreTranscript);
  if (search) out.search = search;
  // calendar views, series and folders are not "your recorded meetings"
  if (list && !/upcoming|series|calendar|folder|contact|participant|scratchpad/i.test(list.name)) out.list = list;
  if (meeting) out.meeting = meeting;
  if (transcript) out.transcript = transcript;
  return out;
}

/* ───────────────────────── arguments ───────────────────────── */

export interface ParamRoles {
  id?: string;
  query?: string;
  limit?: string;
  cursor?: string;
  offset?: string;
  page?: string;
  transcript?: string;
}

const ROLE_KEYS: [keyof ParamRoles, string[]][] = [
  ["id", ["meetingid", "meetinguuid", "recordingid", "notetakerid", "conversationid", "callid", "sessionid", "documentid", "docid", "noteid", "transcriptid", "resourceid", "itemid", "uuid", "id", "uri", "key"]],
  ["query", ["query", "q", "search", "searchquery", "searchterm", "searchtext", "term", "keywords", "keyword", "querystring", "text", "question", "prompt"]],
  ["cursor", ["cursor", "nextcursor", "pagetoken", "nextpagetoken", "continuationtoken", "continuation", "pagecursor", "after", "startingafter", "startafter"]],
  ["page", ["page", "pagenumber", "pagenum", "pageindex", "portion", "portionindex", "portionnumber", "part", "partnumber", "partindex", "chunk", "chunkindex", "section", "sectionindex"]],
  ["offset", ["offset", "startindex", "startat", "start", "from", "skip", "position", "pos", "startchar", "charoffset", "startline", "lineoffset", "startoffset", "fromindex", "startsegment"]],
  ["limit", ["limit", "maxresults", "pagesize", "perpage", "count", "topk", "k", "n", "num", "numresults", "maxitems", "max", "size", "first", "take", "maxchars", "maxlength", "maxtokens", "maxsegments", "maxlines", "length", "chars"]],
  ["transcript", ["includetranscript", "withtranscript", "fulltranscript", "transcript", "includecontent", "full"]],
];

const NOT_MEETING_ID = /^(user|owner|account|workspace|org|organization|team|calendar|folder|space|tenant|client|project)id$/;

const typeOf = (p: JsonSchemaProp | undefined): string | undefined =>
  Array.isArray(p?.type) ? p.type.find((t) => t !== "null") : p?.type;
const numeric = (p: JsonSchemaProp | undefined) => {
  const t = typeOf(p);
  return t === undefined || t === "integer" || t === "number";
};
const looksLikeDate = (p: JsonSchemaProp | undefined) =>
  !!p &&
  (p.format === "date" ||
    p.format === "date-time" ||
    /\b(?:dates?|datetime|timestamp|iso[\s-]?8601|yyyy|start time|end time)\b/i.test(p.description ?? ""));

/** Which property of a tool plays which role (meeting id, query, paging…). */
export function paramRoles(tool: ToolLite): ParamRoles {
  const props = tool.inputSchema?.properties ?? {};
  const byNorm = new Map(Object.keys(props).map((k) => [norm(k), k]));
  const used = new Set<string>();
  const roles: ParamRoles = {};
  for (const [role, keys] of ROLE_KEYS) {
    for (const k of keys) {
      const name = byNorm.get(k);
      if (!name || used.has(name)) continue;
      const p = props[name];
      if ((role === "offset" || role === "limit") && (!numeric(p) || looksLikeDate(p))) continue;
      if (role === "page" && ((!numeric(p) && typeOf(p) !== "string") || looksLikeDate(p))) continue;
      if (role === "transcript" && typeOf(p) !== "boolean") continue;
      if (role === "query" && typeOf(p) !== undefined && typeOf(p) !== "string") continue;
      if ((role === "cursor" || role === "id") && typeOf(p) !== undefined && typeOf(p) !== "string" && typeOf(p) !== "integer" && typeOf(p) !== "number") continue;
      roles[role] = name;
      used.add(name);
      break;
    }
    if (role === "id" && !roles.id) {
      const name = Object.keys(props).find((k) => /id$/.test(norm(k)) && !NOT_MEETING_ID.test(norm(k)) && !used.has(k));
      if (name) {
        roles.id = name;
        used.add(name);
      }
    }
  }
  return roles;
}

function pageBase(p: JsonSchemaProp | undefined): number {
  if (typeof p?.default === "number") return p.default;
  if (typeof p?.minimum === "number") return p.minimum;
  return 1;
}

function coerce(p: JsonSchemaProp | undefined, v: unknown): unknown {
  const t = typeOf(p);
  if ((t === "integer" || t === "number") && typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v)) v = Number(v);
  if (t === "integer" && typeof v === "number") v = Math.trunc(v);
  if (t === "string" && typeof v === "number") v = String(v);
  if (typeof v === "number" && p) {
    if (typeof p.maximum === "number") v = Math.min(v as number, p.maximum);
    if (typeof p.minimum === "number") v = Math.max(v as number, p.minimum);
  }
  return v;
}

const ENUM_PREFERENCE = ["json", "segments", "structured", "text", "plain", "markdown"];
function pickEnum(values: unknown[]): unknown {
  for (const want of ENUM_PREFERENCE) {
    const hit = values.find((v) => typeof v === "string" && v.toLowerCase() === want);
    if (hit !== undefined) return hit;
  }
  return values[0];
}

/** Fill a tool's input schema from what we want to do. */
export function buildArgs(tool: ToolLite, intent: ArgIntent): Record<string, unknown> {
  const schemaProps = tool.inputSchema?.properties;
  if (!schemaProps) {
    const out: Record<string, unknown> = {};
    if (intent.meetingId !== undefined) out.id = intent.meetingId;
    if (intent.query !== undefined) out.query = intent.query;
    if (typeof intent.limit === "number") out.limit = intent.limit;
    if (intent.cursor !== undefined) out.cursor = intent.cursor;
    return out;
  }
  const props = schemaProps;
  const roles = paramRoles(tool);
  const req = new Set(tool.inputSchema?.required ?? []);
  const out: Record<string, unknown> = {};
  const put = (key: string | undefined, v: unknown) => {
    if (key && v !== undefined) out[key] = coerce(props[key], v);
  };

  if (intent.meetingId !== undefined) {
    if (roles.id) put(roles.id, intent.meetingId);
    else {
      const taken = new Set(Object.values(roles));
      const free = [...req].find((k) => !taken.has(k) && (typeOf(props[k]) ?? "string") === "string");
      put(free, intent.meetingId);
    }
  }
  if (roles.query) put(roles.query, intent.query ?? (req.has(roles.query) ? "" : undefined));
  if (roles.limit && intent.limit !== undefined) {
    put(roles.limit, intent.limit === "max" ? props[roles.limit].maximum : intent.limit);
  }
  if (intent.cursor !== undefined) {
    if (roles.cursor) put(roles.cursor, intent.cursor);
    else if (roles.offset && /^\d+$/.test(intent.cursor)) put(roles.offset, Number(intent.cursor));
  }
  if (intent.offset !== undefined) {
    if (roles.offset) put(roles.offset, intent.offset);
    else if (roles.cursor) put(roles.cursor, String(intent.offset));
  } else if (roles.offset && req.has(roles.offset) && !(roles.offset in out)) {
    put(roles.offset, 0);
  }
  if (intent.page !== undefined && roles.page) put(roles.page, intent.page);
  else if (roles.page && req.has(roles.page)) put(roles.page, pageBase(props[roles.page]));
  if (intent.transcript && roles.transcript) put(roles.transcript, true);

  for (const [k, p] of Object.entries(props)) {
    if (k in out) continue;
    const values = p.enum ?? p.items?.enum;
    if (!values || !["type", "types", "kind", "source", "sources", "scope", "category", "resourcetype", "contenttype"].includes(norm(k))) continue;
    const hit = values.find((v) => typeof v === "string" && /meeting|recording|notetaker/i.test(v));
    if (hit !== undefined) out[k] = typeOf(p) === "array" ? [hit] : hit;
  }
  for (const k of req) {
    if (k in out || !props[k]) continue;
    const p = props[k];
    if (p.default !== undefined) out[k] = p.default;
    else if (p.enum?.length) out[k] = pickEnum(p.enum);
  }
  return out;
}

/* ───────────────────────── reading tool results ───────────────────────── */

function isToolResult(o: Obj): boolean {
  return (
    (Array.isArray(o.content) && o.content.every((i) => isObj(i) && typeof i.type === "string")) ||
    "structuredContent" in o ||
    "toolResult" in o
  );
}

function contentItems(result: unknown): Obj[] {
  return isObj(result) && Array.isArray(result.content) ? result.content.filter(isObj) : [];
}

function rawTexts(result: unknown): string[] {
  if (typeof result === "string") return [result];
  const out: string[] = [];
  for (const item of contentItems(result)) {
    if (item.type === "text" && typeof item.text === "string") out.push(item.text);
    else if (item.type === "resource" && isObj(item.resource) && typeof item.resource.text === "string") {
      out.push(item.resource.text);
    }
  }
  return out;
}

function parseJsonLoose(s: string): unknown {
  const t = s.trim();
  const tryParse = (x: string) => {
    try {
      return JSON.parse(x) as unknown;
    } catch {
      return undefined;
    }
  };
  if (/^[[{]/.test(t)) {
    const j = tryParse(t);
    if (j !== undefined) return j;
  }
  const fence = /```(?:json)?\s*\n([\s\S]*?)```/i.exec(t);
  if (fence && /^\s*[[{]/.test(fence[1])) return tryParse(fence[1].trim());
  return undefined;
}

/** Structured payloads in a tool result: structuredContent, then JSON found in text content. */
function payloadsOf(result: unknown): unknown[] {
  if (typeof result === "string") {
    const j = parseJsonLoose(result);
    return j === undefined ? [] : [j];
  }
  if (Array.isArray(result)) return [result];
  if (!isObj(result)) return [];
  if (!isToolResult(result)) return [result];
  const out: unknown[] = [];
  if (result.structuredContent !== undefined && result.structuredContent !== null) out.push(result.structuredContent);
  if (result.toolResult !== undefined && result.toolResult !== null) out.push(result.toolResult);
  for (const t of rawTexts(result)) {
    const j = parseJsonLoose(t);
    if (j !== undefined) out.push(j);
  }
  return out;
}

/** Text content that is not JSON. */
function plainTextsOf(result: unknown): string[] {
  if (Array.isArray(result) || (isObj(result) && !isToolResult(result))) return [];
  return rawTexts(result).filter((t) => !/^\s*[[{]/.test(t) || parseJsonLoose(t) === undefined);
}

/** The error text of an `isError` tool result, or null. */
export function resultError(result: unknown): string | null {
  if (!isObj(result) || result.isError !== true) return null;
  return rawTexts(result).join("\n").trim() || "The Wispr tool reported an error.";
}

/* ───────────────────────── meetings ───────────────────────── */

const ID_KEYS = ["id", "meeting_id", "meetingId", "uuid", "_id", "meeting_uuid", "recording_id", "document_id", "note_id", "conversation_id", "session_id", "key"];
const TITLE_KEYS = ["title", "name", "subject", "topic", "meeting_title", "meeting_name", "heading", "label"];
const START_KEYS = ["started_at", "start_time", "start", "start_date", "date", "datetime", "created_at", "recorded_at", "scheduled_start", "begin", "begins_at", "meeting_date", "occurred_at", "timestamp", "time", "when", "created"];
const END_KEYS = ["ended_at", "end_time", "end", "finished_at", "ends_at"];
const PEOPLE_KEYS = ["participants", "attendees", "speakers", "people", "members", "invitees", "guests"];
const SUMMARY_KEYS = ["summary", "overview", "description", "abstract", "tldr", "snippet", "excerpt", "preview", "text", "notes", "content"];
const SPEAKERISH = ["speaker", "speaker_name", "speaker_label"];
const TEXTISH = ["text", "utterance", "sentence", "content"];

function urlOf(m: Map<string, unknown>): string | undefined {
  return str(field(m, ["uri", "url", "link", "href", "web_url", "permalink"]));
}

function isMeetingLike(o: unknown): o is Obj {
  if (!isObj(o)) return false;
  const m = normMap(o);
  const id = str(field(m, ID_KEYS)) ?? (urlOf(m) ? idFromUrl(urlOf(m)!) : undefined);
  if (!id) return false;
  const title = field(m, TITLE_KEYS);
  if (!title && field(m, SPEAKERISH) !== undefined && field(m, TEXTISH) !== undefined) return false;
  return !!(title || field(m, START_KEYS) || field(m, ["summary", "overview", "description"]) || field(m, PEOPLE_KEYS));
}

const GENERIC_SEGMENTS = new Set(["transcript", "transcripts", "summary", "notes", "view", "details", "detail", "meetings", "meeting", "edit", ""]);

/** The meeting id inside a link like https://…/meetings/abc123/transcript or wispr://meeting/abc123. */
export function idFromUrl(u: string): string | undefined {
  try {
    const url = new URL(u);
    for (const k of ["id", "meeting_id", "meetingId", "uuid"]) {
      const v = url.searchParams.get(k);
      if (v) return v;
    }
    const segs = url.pathname.split("/").filter(Boolean);
    if (url.protocol !== "http:" && url.protocol !== "https:" && url.host) segs.unshift(url.host);
    while (segs.length && GENERIC_SEGMENTS.has(segs[segs.length - 1].toLowerCase())) segs.pop();
    const last = segs[segs.length - 1];
    return last ? decodeURIComponent(last) : undefined;
  } catch {
    const last = u.split(/[/#?]/).filter(Boolean).pop();
    return last && !GENERIC_SEGMENTS.has(last.toLowerCase()) ? last : undefined;
  }
}

function toIso(v: unknown): string | undefined {
  if (isObj(v)) return toIso(field(v, ["dateTime", "date_time", "date", "iso", "value", "start"]));
  if (typeof v === "string" && /^\d{10,13}$/.test(v.trim())) v = Number(v.trim());
  if (typeof v === "number" && Number.isFinite(v)) {
    const ms = v > 1e12 ? v : v > 1e9 ? v * 1000 : NaN;
    return Number.isNaN(ms) ? undefined : new Date(ms).toISOString();
  }
  const s = str(v);
  if (!s) return undefined;
  const t = Date.parse(s.replace(/\s+at\s+/i, " "));
  return Number.isNaN(t) ? s : new Date(t).toISOString();
}

/** "PT1H5M", "01:05:00", "45:10", "1h 5m", "45 min", "90" → seconds. */
export function parseDuration(v: unknown, unitSec = 1): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return Math.round(v * unitSec);
  const s = str(v);
  if (!s) return undefined;
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(Number(s) * unitSec);
  const iso = /^P(?:T)?(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/i.exec(s);
  if (iso && (iso[1] || iso[2] || iso[3])) {
    return Math.round(Number(iso[1] ?? 0) * 3600 + Number(iso[2] ?? 0) * 60 + Number(iso[3] ?? 0));
  }
  const clock = /^(\d+):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (clock) {
    return clock[3] !== undefined
      ? Number(clock[1]) * 3600 + Number(clock[2]) * 60 + Number(clock[3])
      : Number(clock[1]) * 60 + Number(clock[2]);
  }
  const h = /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)\b/i.exec(s);
  const m = /(\d+(?:\.\d+)?)\s*(?:m|min|mins|minutes?)\b/i.exec(s);
  const sec = /(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds?)\b/i.exec(s);
  if (h || m || sec) return Math.round(Number(h?.[1] ?? 0) * 3600 + Number(m?.[1] ?? 0) * 60 + Number(sec?.[1] ?? 0));
  return undefined;
}

function personName(p: unknown): string | undefined {
  if (isObj(p)) return str(field(p, ["name", "display_name", "full_name", "displayName", "email", "speaker"]));
  return str(p);
}

function textOf(v: unknown): string | undefined {
  if (isObj(v)) return str(field(v, ["overview", "text", "short", "content", "summary", "body"]));
  return str(v);
}

function normalizeMeeting(o: Obj): WisprMeeting | null {
  const m = normMap(o);
  const url = urlOf(m);
  const id = str(field(m, ID_KEYS)) ?? (url ? idFromUrl(url) : undefined);
  if (!id) return null;
  const meeting: WisprMeeting = { id, title: str(field(m, TITLE_KEYS))?.replace(/\s+/g, " ") ?? "Untitled meeting" };

  const start = field(m, START_KEYS);
  const startedAt = toIso(start);
  if (startedAt) meeting.startedAt = startedAt;

  let dur =
    parseDuration(field(m, ["duration_sec", "duration_seconds", "duration_secs", "length_seconds"])) ??
    parseDuration(field(m, ["duration_ms", "length_ms"]), 0.001) ??
    parseDuration(field(m, ["duration_min", "duration_mins", "duration_minutes", "length_minutes", "minutes"]), 60);
  if (dur === undefined) {
    const d = field(m, ["duration", "length"]);
    dur = typeof d === "number" && d > 86400 * 2 ? Math.round(d / 1000) : parseDuration(d);
  }
  if (dur === undefined) {
    const s = Date.parse(toIso(start) ?? "");
    const e = Date.parse(toIso(field(m, END_KEYS)) ?? "");
    if (!Number.isNaN(s) && !Number.isNaN(e) && e > s) dur = Math.round((e - s) / 1000);
  }
  if (dur !== undefined && dur >= 0) meeting.durationSec = dur;

  const people = field(m, PEOPLE_KEYS);
  const list = Array.isArray(people)
    ? people.map(personName)
    : typeof people === "string"
      ? people.split(/\s*(?:,|;|\band\b|&)\s*/)
      : [];
  const participants = [...new Set(list.map((p) => p?.trim()).filter((p): p is string => !!p))];
  if (participants.length) meeting.participants = participants;

  const summary = textOf(field(m, SUMMARY_KEYS));
  if (summary) meeting.summary = short(summary.replace(/\s+/g, " "), 600);
  return meeting;
}

const LIST_KEYS = ["meetings", "items", "results", "data", "records", "recordings", "notes", "documents", "hits", "entries", "list", "rows", "conversations", "sessions", "nodes", "edges", "result", "value"];
const PEOPLE_RE = /attendee|participant|speaker|people|member|invitee|guest|user|owner/;
const isListKey = (k: string) => {
  const n = norm(k);
  return LIST_KEYS.includes(n) || (/meeting|recording|result|item|note|conversation|hit|entr/.test(n) && !PEOPLE_RE.test(n));
};
const unwrapNode = (x: unknown) => (isObj(x) && isObj(x.node) ? x.node : x);

/** An array of meeting-like objects, reached only through list-ish keys (never attendees and the like). */
function listArray(node: unknown, depth: number): Obj[] | null {
  if (depth > 3) return null;
  if (Array.isArray(node)) {
    const objs = node.map(unwrapNode).filter(isObj);
    const good = objs.filter(isMeetingLike);
    return good.length && good.length >= Math.ceil(objs.length / 2) ? good : null;
  }
  if (!isObj(node)) return null;
  for (const k of Object.keys(node).filter(isListKey)) {
    const r = listArray(node[k], depth + 1);
    if (r) return r;
  }
  return null;
}

function meetingsFromPayload(p: unknown): WisprMeeting[] {
  const one = (o: Obj) => {
    const m = normalizeMeeting(o);
    return m ? [m] : [];
  };
  const arr = listArray(p, 0);
  if (arr) return arr.map(normalizeMeeting).filter((x): x is WisprMeeting => !!x);
  if (isMeetingLike(p)) return one(p);
  if (isObj(p)) {
    for (const k of ["meeting", "recording", "document", "note", "data", "result", "item"]) {
      const inner = field(p, [k]);
      if (isMeetingLike(inner)) return one(inner);
    }
  }
  return [];
}

/* markdown / plain-text lists */

const FIELD_RE =
  /^\s*(?:[-*+•]\s+|\d+[.)]\s+)?(?:\*\*|__)?\s*(meeting[\s_-]*id|id|uuid|title|name|subject|date|when|time|started(?:\s*at)?|start(?:\s*time)?|created(?:\s*at)?|duration|length|participants|attendees|speakers|people|summary|overview|description)\s*(?:\*\*|__)?\s*[:=]\s*(?:\*\*|__)?\s*(.+?)\s*$/i;
const ITEM_RE = /^\s*(?:[-*+•]|\d+[.)]|#{1,6})\s+(.+)$/;
const BOLD_LINE_RE = /^\s*(\*\*[^*]+\*\*.*)$/;
const UUID_RE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;
const ISO_DATE_RE = /\b\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?\b/;
const MONTH_DATE_RE =
  /\b(?:\d{1,2}\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(?:\d{1,2}(?:st|nd|rd|th)?,?\s+)?\d{4}(?:,?\s+(?:at\s+)?\d{1,2}:\d{2}\s*(?:am|pm)?)?/i;
const DURATION_RE = /\b\d+(?:\.\d+)?\s*(?:h|hr|hrs|hours?)\b(?:\s*\d+\s*(?:m|min|mins|minutes?)\b)?|\b\d+\s*(?:min|mins|minutes)\b/i;

function canonField(k: string): string {
  const n = norm(k);
  if (n === "meetingid" || n === "id" || n === "uuid") return "id";
  if (n === "title" || n === "name" || n === "subject") return "title";
  if (n === "duration" || n === "length") return "duration";
  if (["participants", "attendees", "speakers", "people"].includes(n)) return "participants";
  if (["summary", "overview", "description"].includes(n)) return "summary";
  return "date";
}

const stripMd = (s: string) =>
  s
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|__|`/g, "")
    .replace(/^\s*[#>*-]+\s*/, "")
    .trim();

function inlineMeeting(line: string): Obj {
  const o: Obj = {};
  let rest = line;
  const link = /\[([^\]]+)\]\(([^)\s]+)\)/.exec(rest);
  if (link) {
    o.title = stripMd(link[1]);
    const id = idFromUrl(link[2]);
    if (id) o.id = id;
    rest = rest.replace(link[0], " ");
  }
  const idm =
    /[([]?\s*\b(?:meeting[\s_-]*id|id|uuid)\s*[:=#]\s*`?([A-Za-z0-9][\w\-:.]*?)`?\s*(?=[\s),;|\]]|$)[)\]]?/i.exec(rest) ??
    /`([A-Za-z0-9][\w\-]{3,})`/.exec(rest);
  if (idm) {
    o.id ??= idm[1];
    rest = rest.replace(idm[0], " ");
  } else {
    const uuid = UUID_RE.exec(rest);
    if (uuid) {
      o.id ??= uuid[0];
      rest = rest.replace(uuid[0], " ");
    }
  }
  const date = ISO_DATE_RE.exec(rest) ?? MONTH_DATE_RE.exec(rest);
  if (date) {
    o.date = date[0];
    rest = rest.replace(date[0], " ");
  }
  const dur = DURATION_RE.exec(rest);
  if (dur) {
    o.duration = dur[0];
    rest = rest.replace(dur[0], " ");
  }
  if (!o.title) {
    const bold = /\*\*([^*]+)\*\*/.exec(rest);
    const t = stripMd(bold ? bold[1] : rest)
      .replace(/\(\s*\)|\[\s*\]/g, " ")
      .replace(/\s*(?:[—–|·•,]|\s-\s)\s*/g, " — ")
      .replace(/^(?:\s*—\s*)+|(?:\s*—\s*)+$/g, "")
      .replace(/[\s:;,.]+$/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (t) o.title = t;
  }
  return o;
}

function meetingsFromTable(lines: string[]): WisprMeeting[] {
  const start = lines.findIndex((l, i) => /^\s*\|.*\|\s*$/.test(l) && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1] ?? ""));
  if (start < 0) return [];
  const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const head = cells(lines[start]);
  const out: WisprMeeting[] = [];
  for (const line of lines.slice(start + 2)) {
    if (!/^\s*\|/.test(line)) break;
    const row: Obj = {};
    let linkId: string | undefined;
    cells(line).forEach((c, i) => {
      const link = /\[([^\]]+)\]\(([^)\s]+)\)/.exec(c);
      if (link) linkId ??= idFromUrl(link[2]);
      if (head[i]) row[head[i]] = stripMd(c);
    });
    if (linkId && !field(row, ID_KEYS)) row.id = linkId;
    const m = normalizeMeeting(row);
    if (m) out.push(m);
  }
  return out;
}

function meetingsFromText(text: string): WisprMeeting[] {
  const table = meetingsFromTable(text.split(/\r?\n/));
  if (table.length) return table;
  return textRecords(text)
    .filter((r) => r.id)
    .map(normalizeMeeting)
    .filter((x): x is WisprMeeting => !!x);
}

/** Records (title/id/date/duration/participants/summary) from a markdown list or "Key: value" blocks. */
function textRecords(text: string): Obj[] {
  const lines = text.split(/\r?\n/);
  const recs: Obj[] = [];
  const open = (init: Obj = {}): Obj => {
    const rec = { ...init };
    recs.push(rec);
    return rec;
  };
  let cur: Obj | undefined;
  for (const line of lines) {
    if (!line.trim()) continue;
    const fm = FIELD_RE.exec(line);
    if (fm) {
      const key = canonField(fm[1]);
      const inl = key === "title" || key === "id" ? inlineMeeting(fm[2]) : undefined;
      const value =
        key === "id" ? (str(inl?.id) ?? stripMd(fm[2])) : key === "title" ? (str(inl?.title) ?? stripMd(fm[2])) : stripMd(fm[2]);
      if (!cur || ((key === "id" || key === "title") && key in cur)) cur = open();
      cur[key] = value;
      if (key === "title" && inl?.id && !cur.id) cur.id = inl.id;
      continue;
    }
    const item = ITEM_RE.exec(line) ?? BOLD_LINE_RE.exec(line);
    if (item) {
      cur = open(inlineMeeting(item[1]));
      continue;
    }
    if (cur && !cur.summary && (cur.title || cur.id)) {
      cur.summary = stripMd(line);
    } else {
      const inl = inlineMeeting(line);
      if (inl.id) cur = open(inl);
    }
  }
  return recs;
}

function dedupe(ms: WisprMeeting[]): WisprMeeting[] {
  const seen = new Map<string, WisprMeeting>();
  for (const m of ms) seen.set(m.id, seen.has(m.id) ? mergeMeeting(seen.get(m.id)!, m) : m);
  return [...seen.values()];
}

/** Fill gaps in `base` from `extra`; never changes base.id. */
export function mergeMeeting(base: WisprMeeting, extra?: Partial<WisprMeeting> | null): WisprMeeting {
  if (!extra) return base;
  const out: WisprMeeting = { ...base };
  if ((!out.title || out.title === "Untitled meeting") && extra.title && extra.title !== "Untitled meeting") out.title = extra.title;
  if (!out.title && extra.title) out.title = extra.title;
  out.startedAt ??= extra.startedAt;
  out.durationSec ??= extra.durationSec;
  if (!out.participants?.length && extra.participants?.length) out.participants = extra.participants;
  out.summary ??= extra.summary;
  for (const k of Object.keys(out) as (keyof WisprMeeting)[]) if (out[k] === undefined) delete out[k];
  return out;
}

/** Meetings in structured content only (never guesses from free text). */
export function meetingsInPayload(result: unknown): WisprMeeting[] {
  return dedupe(payloadsOf(result).flatMap(meetingsFromPayload));
}

/** Meetings in a tool result: structuredContent, JSON text, resource links, markdown lists, tables or links. */
export function extractMeetings(result: unknown): WisprMeeting[] {
  const fromJson = meetingsInPayload(result);
  if (fromJson.length) return fromJson;

  const links: WisprMeeting[] = [];
  for (const item of contentItems(result)) {
    const link = item.type === "resource_link" ? item : item.type === "resource" && isObj(item.resource) ? item.resource : null;
    if (!link || typeof link.uri !== "string") continue;
    const id = idFromUrl(link.uri);
    if (!id) continue;
    const m: WisprMeeting = { id, title: str(link.title) ?? str(link.name) ?? "Untitled meeting" };
    const d = str(link.description);
    if (d) m.summary = short(d, 600);
    links.push(m);
  }
  if (links.length) return dedupe(links);

  return dedupe(plainTextsOf(result).flatMap(meetingsFromText));
}

/**
 * Details of one meeting whose id we already know: from structured content, or from a
 * markdown page whose heading and "Date:"/"Attendees:" lines don't repeat the id.
 */
export function extractMeetingDetail(result: unknown, id: string): WisprMeeting | undefined {
  const all = extractMeetings(result);
  const hit = all.find((m) => m.id === id) ?? all[0];
  if (hit) return hit;
  for (const t of plainTextsOf(result)) {
    const rec = textRecords(t).find((r) => r.title || r.date);
    if (rec) return normalizeMeeting({ ...rec, id }) ?? undefined;
  }
  return undefined;
}

/** Case-insensitive match on title, summary or participants. */
export function filterMeetings(ms: WisprMeeting[], query: string): WisprMeeting[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return ms;
  return ms.filter((m) => {
    const hay = `${m.title} ${m.summary ?? ""} ${(m.participants ?? []).join(" ")}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}

/** Newest first when every meeting has a date; otherwise the server's order. */
export function sortMeetings(ms: WisprMeeting[]): WisprMeeting[] {
  const times = ms.map((m) => Date.parse(m.startedAt ?? ""));
  if (!ms.length || times.some(Number.isNaN)) return ms;
  return ms.map((m, i) => ({ m, t: times[i] })).sort((a, b) => b.t - a.t).map((x) => x.m);
}

/* ───────────────────────── paging hints ───────────────────────── */

const CURSOR_KEYS = ["next_cursor", "nextCursor", "next_page_token", "nextPageToken", "next_page_cursor", "continuation_token", "continuationToken", "next_token", "nextToken"];
const NEXT_OFFSET_KEYS = ["next_offset", "nextOffset", "next_start", "nextStart", "next_index", "nextIndex", "next_position", "next_char", "next_start_index"];
const NEXT_PAGE_KEYS = ["next_page", "nextPage", "next_portion", "nextPortion", "next_part", "nextPart", "next_chunk"];
const CUR_PAGE_KEYS = ["page", "current_page", "page_number", "portion", "portion_index", "part", "part_number", "chunk", "chunk_index"];
const TOTAL_PAGE_KEYS = ["total_pages", "totalPages", "page_count", "pages", "total_portions", "portions", "portion_count", "total_parts", "parts", "num_portions", "total_chunks", "chunks"];
const OFFSET_KEYS = ["offset", "start", "start_index", "from"];
const RETURNED_KEYS = ["returned", "count", "length", "limit", "size", "returned_count", "num_returned"];
const TOTAL_KEYS = ["total", "total_count", "totalCount", "total_length", "total_chars", "total_characters", "total_segments", "total_lines", "total_items"];
const MORE_KEYS = ["has_more", "hasMore", "more", "truncated", "is_truncated", "isTruncated", "incomplete", "partial", "has_next_page", "hasNextPage", "more_available"];
const DONE_KEYS = ["done", "complete", "is_last", "isLast", "end_of_transcript", "finished"];
const NESTED_PAGING = ["pagination", "page_info", "pageInfo", "paging", "meta", "_meta", "cursor", "links", "_links", "info", "next"];

const int = (v: unknown): number | undefined => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && /^\d+$/.test(v.trim())) return Number(v.trim());
  return undefined;
};

function hintFromUrl(u: string): PageHint | null {
  try {
    const url = new URL(u, "http://x");
    const sp = url.searchParams;
    const cursor = sp.get("cursor") ?? sp.get("page_token") ?? sp.get("pageToken") ?? sp.get("next_cursor");
    if (cursor) return { cursor };
    const offset = int(sp.get("offset") ?? sp.get("start") ?? undefined);
    if (offset !== undefined) return { offset };
    const page = int(sp.get("page") ?? sp.get("portion") ?? undefined);
    if (page !== undefined) return { page };
  } catch {}
  return null;
}

function hintFromObj(o: Obj, depth: number): PageHint | "done" | null {
  const m = normMap(o);
  const get = (keys: string[]) => {
    for (const k of keys) if (m.has(norm(k))) return { found: true, v: m.get(norm(k)) };
    return { found: false, v: undefined };
  };
  const more = get(MORE_KEYS);
  const done = get(DONE_KEYS);
  if ((more.found && more.v === false) || (done.found && done.v === true)) return "done";

  const cur = get(CURSOR_KEYS);
  if (cur.found) {
    const c = str(cur.v);
    if (!c) return "done";
    return /^https?:\/\//.test(c) ? (hintFromUrl(c) ?? { more: true }) : { cursor: c };
  }
  const endCursor = str(m.get("endcursor"));
  if (endCursor && m.get("hasnextpage") !== false) return { cursor: endCursor };
  const next = m.get("next");
  if (typeof next === "string" && next.trim()) {
    return /^(?:https?:)?\/|\?/.test(next) ? (hintFromUrl(next) ?? { more: true }) : { cursor: next.trim() };
  }
  if (next === null) return "done";

  const nOff = int(get(NEXT_OFFSET_KEYS).v);
  if (nOff !== undefined) return { offset: nOff };
  const nPage = get(NEXT_PAGE_KEYS);
  if (nPage.found) {
    const p = int(nPage.v);
    return p === undefined ? "done" : { page: p };
  }

  const page = int(get(CUR_PAGE_KEYS).v);
  const pages = int(get(TOTAL_PAGE_KEYS).v);
  if (page !== undefined && pages !== undefined) {
    const zeroBased = page === 0;
    return (zeroBased ? page + 1 < pages : page < pages) ? { page: page + 1 } : "done";
  }

  const total = int(get(TOTAL_KEYS).v);
  const offset = int(get(OFFSET_KEYS).v);
  const end = int(m.get("end") ?? m.get("endindex") ?? m.get("endoffset"));
  if (total !== undefined) {
    if (end !== undefined) return end < total ? { offset: end } : "done";
    const returned = int(get(RETURNED_KEYS).v);
    if (offset !== undefined && returned !== undefined) return offset + returned < total ? { offset: offset + returned } : "done";
  }

  if (more.found && more.v === true) return { more: true };
  const remaining = int(m.get("remaining") ?? m.get("remainingchars") ?? m.get("remainingsegments"));
  if (remaining !== undefined) return remaining > 0 ? { more: true } : "done";

  if (depth < 3) {
    for (const k of NESTED_PAGING) {
      const v = m.get(norm(k));
      if (isObj(v)) {
        const h = hintFromObj(v, depth + 1);
        if (h) return h;
      }
    }
  }
  return null;
}

/** "Next cursor: …", "Call again with offset=4000", "[truncated]", "Part 1 of 3". */
const HINT_START =
  /^[^A-Za-z0-9]*(?:transcript\b[\s:([-]*)?(?:next|cursor|offset|page|portion|part|chunk|section|showing|returned|truncated|continue[sd]?|call|use|more|has[_\s]?more|remaining|output\s+truncated|end\s+of|no\s+more|transcript\s+(?:truncated|continues))\b/i;
const HINT_BODY =
  /(cursor|page[_\s-]?token|continuation|offset|call (?:this tool |it )?again|to continue|continue (?:with|from|reading)|more (?:available|remaining)|\btruncated\b|\b(?:page|portion|part|chunk|section)\s*\d+\s*(?:of|\/)\s*\d+|\b(?:showing|returned)\b.*\bof\s+\d+|has[_\s]?more|end of (?:the )?transcript|no more)/i;

const PART_OF_RE = /^[^:]*\b(?:page|portion|part|chunk|section)\s*\d+\s*(?:of|\/)\s*\d+/i;
const RANGE_OF_RE = /^[^:]*\b\d+\s*[-–]\s*\d+\s+of\s+\d+\b/i;

function isHintLine(line: string): boolean {
  return (
    (HINT_START.test(line) && HINT_BODY.test(line)) ||
    (line.length < 120 && (PART_OF_RE.test(line) || RANGE_OF_RE.test(line)))
  );
}

/** Header and footer lines that are paging hints (never lines in the middle of a transcript). */
function hintLineIndexes(lines: string[]): number[] {
  const idx: number[] = [];
  const nonEmpty = lines.map((l, i) => (l.trim() ? i : -1)).filter((i) => i >= 0);
  const edge = new Set([...nonEmpty.slice(0, 3), ...nonEmpty.slice(-5)]);
  for (const i of edge) if (isHintLine(lines[i])) idx.push(i);
  return idx.sort((a, b) => a - b);
}

function hintFromText(text: string): PageHint | "done" | null {
  const lines = text.split(/\r?\n/);
  const hints = hintLineIndexes(lines).map((i) => lines[i]);
  if (!hints.length) return null;
  const all = hints.join("\n");
  if (/\b(?:end of (?:the )?transcript|no more (?:portions|pages|content)|has[_\s]?more\s*[:=]\s*false)\b/i.test(all)) return "done";
  const quoted = /(?:next[_\s-]?cursor|cursor|page[_\s-]?token|continuation[_\s-]?token)\s*(?:[:=]\s*|is\s+)?["'`]([^"'`\s]+)["'`]/i.exec(all);
  if (quoted) return { cursor: quoted[1] };
  const bare = /(?:next[_\s-]?cursor|cursor|page[_\s-]?token|continuation[_\s-]?token)\s*[:=]\s*([A-Za-z0-9_\-+/=.:]+)/i.exec(all);
  if (bare) return { cursor: bare[1] };
  const off = /\b(?:next[_\s-]?)?offset\s*(?:[:=]|of|to)?\s*(\d+)/i.exec(all) ?? /\b(?:start|start_index|from)\s*[:=]\s*(\d+)/i.exec(all);
  if (off) return { offset: Number(off[1]) };
  const nextPage = /\bnext[_\s-]?(?:page|portion|part|chunk)\s*[:=]?\s*(\d+)/i.exec(all);
  if (nextPage) return { page: Number(nextPage[1]) };
  const ofN = /\b(?:page|portion|part|chunk|section)\s*(\d+)\s*(?:of|\/)\s*(\d+)/i.exec(all);
  if (ofN) {
    const [a, b] = [Number(ofN[1]), Number(ofN[2])];
    return a < b ? { page: a + 1 } : "done";
  }
  const range = /\b(\d+)\s*[-–]\s*(\d+)\s+of\s+(\d+)/i.exec(all);
  if (range) {
    const [end, total] = [Number(range[2]), Number(range[3])];
    return end < total ? { offset: end } : "done";
  }
  if (/truncated|continue|more (?:available|remaining)|has[_\s]?more|call (?:this tool |it )?again/i.test(all)) return { more: true };
  return null;
}

/** Where the next portion of a paged result starts, or null when this was the last. */
export function nextCursor(result: unknown): PageHint | null {
  if (isObj(result) && isObj(result._meta)) {
    const h = hintFromObj(result._meta, 1);
    if (h === "done") return null;
    if (h) return h;
  }
  for (const p of payloadsOf(result)) {
    if (!isObj(p)) continue;
    const h = hintFromObj(p, 0);
    if (h === "done") return null;
    if (h) return h;
  }
  for (const t of plainTextsOf(result)) {
    const h = hintFromText(t);
    if (h === "done") return null;
    if (h) return h;
  }
  return null;
}

/** The arguments for the next portion, or null when the tool can't be asked for one. */
export function nextIntent(tool: ToolLite, cur: ArgIntent, hint: PageHint, consumed: number): ArgIntent | null {
  const r = paramRoles(tool);
  const base: ArgIntent = {};
  if (cur.meetingId !== undefined) base.meetingId = cur.meetingId;
  if (cur.query !== undefined) base.query = cur.query;
  if (cur.limit !== undefined) base.limit = cur.limit;
  if (cur.transcript) base.transcript = true;
  if (hint.cursor !== undefined && (r.cursor || (r.offset && /^\d+$/.test(hint.cursor)))) return { ...base, cursor: hint.cursor };
  if (hint.offset !== undefined && (r.offset || r.cursor)) return { ...base, offset: hint.offset };
  if (hint.page !== undefined && r.page) return { ...base, page: hint.page };
  if (r.offset && consumed > 0) return { ...base, offset: (cur.offset ?? 0) + consumed };
  if (r.page) {
    const p = tool.inputSchema?.properties?.[r.page];
    return { ...base, page: (cur.page ?? pageBase(p)) + 1 };
  }
  return null;
}

/* ───────────────────────── transcripts ───────────────────────── */

const SEG_LIST_KEYS = ["segments", "utterances", "transcript", "entries", "lines", "sentences", "turns", "blocks", "messages", "paragraphs", "captions", "items", "results", "data", "chunks", "portion", "content", "result"];
const SEG_TEXT_KEYS = ["text", "content", "transcript", "utterance", "sentence", "body", "message", "line", "words", "caption"];
const SEG_SPEAKER_KEYS = ["speaker", "speaker_name", "speakerName", "speaker_label", "name", "participant", "author", "from", "user", "role", "who", "person"];
const SEG_TIME_KEYS = ["at", "start", "start_time", "start_ms", "start_seconds", "start_sec", "offset", "timestamp", "time", "ts", "begin", "t"];
const TEXT_DOC_KEYS = ["transcript", "transcript_text", "full_transcript", "transcript_markdown", "text", "content", "body", "markdown", "raw", "plain_text", "result", "data"];
const SEG_RANK = (k: string) => {
  const i = SEG_LIST_KEYS.indexOf(norm(k));
  return i < 0 ? SEG_LIST_KEYS.length : i;
};

function segText(o: Obj): string | undefined {
  const v = field(o, SEG_TEXT_KEYS);
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function isSegment(o: unknown): o is Obj {
  return isObj(o) && !!segText(o) && (field(o, SEG_SPEAKER_KEYS) !== undefined || field(o, SEG_TIME_KEYS) !== undefined);
}

function findSegments(node: unknown, depth: number): Obj[] | null {
  if (depth > 4) return null;
  if (Array.isArray(node)) {
    const objs = node.filter(isObj);
    if (!objs.length) return null;
    const segs = objs.filter(isSegment);
    if (segs.length && segs.length >= Math.ceil(objs.length / 2)) return segs;
    return null;
  }
  if (!isObj(node)) return null;
  for (const k of Object.keys(node).sort((a, b) => SEG_RANK(a) - SEG_RANK(b))) {
    const r = findSegments(node[k], depth + 1);
    if (r) return r;
  }
  return null;
}

function findTranscriptText(node: unknown, depth: number): string | undefined {
  if (typeof node === "string") return node.trim() ? node : undefined;
  if (!isObj(node) || depth > 3) return undefined;
  const m = normMap(node);
  for (const k of TEXT_DOC_KEYS) {
    const v = m.get(norm(k));
    if (typeof v === "string" && v.trim()) return v;
  }
  for (const k of [...TEXT_DOC_KEYS, "meeting", "document", "portion"]) {
    const v = m.get(norm(k));
    if (isObj(v)) {
      const t = findTranscriptText(v, depth + 1);
      if (t) return t;
    }
    if (Array.isArray(v) && v.length && v.every((x) => isObj(x) && segText(x))) {
      return v.map((x) => segText(x as Obj)).join("\n");
    }
  }
  return undefined;
}

/** A heading or "Transcript of …" title line at the top of a portion. */
const TITLE_LINE_RE = /^\s*(?:#{1,6}\s+.+|\*\*[^*]+\*\*\s*|(?:full\s+)?transcript\b(?!\s*:\s*\S).{0,100})$/i;

/** Keep only the transcript section of a meeting document, and drop paging hint and title lines. */
export function cleanTranscriptText(text: string): string {
  let lines = text.split(/\r?\n/);
  const head = lines.findIndex((l) => /^\s*(?:#{1,6}\s*|\*\*\s*)?(?:full\s+)?transcript\b\s*(?:\*\*)?\s*:?\s*(?:\*\*)?\s*$/i.test(l));
  if (head >= 0 && lines.slice(head + 1).some((l) => l.trim())) {
    const level = /^\s*(#{1,6})/.exec(lines[head])?.[1].length;
    let end = lines.length;
    if (level) {
      for (let i = head + 1; i < lines.length; i++) {
        const h = /^\s*(#{1,6})\s/.exec(lines[i]);
        if (h && h[1].length <= level) {
          end = i;
          break;
        }
      }
    }
    lines = lines.slice(head + 1, end);
  }
  const drop = new Set(hintLineIndexes(lines));
  const first = lines.findIndex((l, i) => l.trim() && !drop.has(i));
  if (first >= 0 && lines.some((l, i) => i > first && l.trim()) && TITLE_LINE_RE.test(lines[first])) drop.add(first);
  return lines.filter((_, i) => !drop.has(i)).join("\n").replace(/^\s*\n/, "");
}

/** The transcript content of one tool result: segment objects when structured, otherwise text. */
export function transcriptPortion(result: unknown): TranscriptPortion {
  const payloads = payloadsOf(result);
  for (const p of payloads) {
    const segs = findSegments(p, 0);
    if (segs) return { segments: segs, text: "" };
  }
  for (const p of payloads) {
    const t = findTranscriptText(p, 0);
    if (t) return { segments: null, text: cleanTranscriptText(t) };
  }
  return { segments: null, text: cleanTranscriptText(plainTextsOf(result).join("\n")) };
}

/** Size of a portion, in the unit an offset most likely counts (segments, else characters). */
export function portionSize(p: TranscriptPortion): number {
  return p.segments ? p.segments.length : p.text.length;
}

function clockToSec(s: string): number | undefined {
  const c = /^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d+))?$/.exec(s.trim());
  if (!c) return undefined;
  return Number(c[1] ?? 0) * 3600 + Number(c[2]) * 60 + Number(c[3]);
}

export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

interface NormSegment {
  speaker: string;
  text: string;
  at: string;
  /** Clock string, so parseSegments never has to guess seconds vs milliseconds. */
  start?: string;
}

function speakerOf(o: Obj): string {
  const v = field(o, SEG_SPEAKER_KEYS);
  if (typeof v === "number") return `Speaker ${v + 1}`;
  if (isObj(v)) return personName(v) ?? "";
  return str(v) ?? "";
}

function normalizeSegments(segs: Obj[]): NormSegment[] {
  const raw = segs.map((o) => {
    const m = normMap(o);
    let key = "";
    let v: unknown;
    for (const k of SEG_TIME_KEYS) {
      if (m.get(norm(k)) !== undefined && m.get(norm(k)) !== null) {
        key = norm(k);
        v = m.get(key);
        break;
      }
    }
    let sec: number | undefined;
    let abs = false;
    if (typeof v === "number") sec = key.endsWith("ms") ? v / 1000 : v;
    else if (typeof v === "string") {
      sec = clockToSec(v);
      if (sec === undefined && /^\d+(\.\d+)?$/.test(v)) sec = Number(v);
      if (sec === undefined && !Number.isNaN(Date.parse(v))) {
        sec = Date.parse(v) / 1000;
        abs = true;
      }
    }
    return { o, sec, abs, explicitMs: key.endsWith("ms") };
  });
  const nums = raw.filter((r) => r.sec !== undefined && !r.abs && !r.explicitMs).map((r) => r.sec!);
  const looksMs = nums.length > 0 && Math.max(...nums) > 50_000;
  const firstAbs = raw.find((r) => r.abs)?.sec;
  return raw.map(({ o, sec, abs, explicitMs }) => {
    let s = sec;
    if (s !== undefined && abs && firstAbs !== undefined) s -= firstAbs;
    else if (s !== undefined && looksMs && !explicitMs) s /= 1000;
    const atRaw = field(o, ["at"]);
    const at = typeof atRaw === "string" && clockToSec(atRaw) !== undefined ? atRaw : s !== undefined ? formatClock(s) : "";
    const seg: NormSegment = { speaker: speakerOf(o), text: segText(o)!, at };
    if (at) seg.start = at;
    return seg;
  });
}

const lineText = (l: TranscriptLine) => `${l.at ? `[${l.at}] ` : ""}${l.speaker ? `${l.speaker}: ` : ""}${l.text}`;

function linesFromSegments(segs: Obj[]): TranscriptLine[] {
  const ns = normalizeSegments(segs);
  try {
    const parsed = parseSegments(ns);
    if (parsed.length) return parsed;
  } catch {}
  return ns.map((s) => ({ at: s.at, speaker: s.speaker || "Speaker", text: s.text }));
}

const SIMPLE_LINE = /^\s*(?:\[?((?:\d+:)?\d{1,2}:\d{2})\]?\s*[-–—]?\s*)?(?:([^:\n]{1,40}?):\s+)?(.+?)\s*$/;

function linesFromText(raw: string): TranscriptLine[] {
  try {
    const parsed = parseTranscript(raw);
    if (parsed.length) return parsed;
  } catch {}
  return raw
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => {
      const m = SIMPLE_LINE.exec(l)!;
      return { at: m[1] ?? "", speaker: m[2]?.trim() ?? "", text: m[3] };
    });
}

/** Join portions without breaking a line that was split mid-way. */
function joinPortions(texts: string[]): string {
  let out = "";
  for (const t of texts) {
    if (!t.trim()) continue;
    if (!out) out = t;
    else if (/\s$/.test(out) || /^\s/.test(t)) out += t;
    else if (/[.?!।…"')\]]$/.test(out) || SIMPLE_LINE.exec(t.split("\n")[0])?.[2]) out += `\n${t}`;
    else out += t;
  }
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Transcript lines from one or more portions (tool results), in order.
 * Segment arrays go through parseSegments; plain text through parseTranscript.
 */
export function extractTranscript(...results: unknown[]): { lines: TranscriptLine[]; raw: string } {
  const portions = results.map(transcriptPortion);
  const segs = portions.flatMap((p) => p.segments ?? []);
  if (segs.length) {
    const lines = linesFromSegments(segs);
    return { lines, raw: lines.map(lineText).join("\n") };
  }
  const raw = joinPortions(portions.map((p) => p.text));
  return { lines: raw ? linesFromText(raw) : [], raw };
}
