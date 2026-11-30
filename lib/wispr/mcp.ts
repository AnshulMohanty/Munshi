import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import {
  UnauthorizedError,
  type OAuthClientProvider,
  type OAuthDiscoveryState,
} from "@modelcontextprotocol/sdk/client/auth.js";
import type {
  OAuthClientInformationMixed,
  OAuthClientMetadata,
  OAuthTokens,
} from "@modelcontextprotocol/sdk/shared/auth.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { kvDelete, kvGet, kvSet } from "@/lib/server/kv";
import type { TranscriptLine } from "@/lib/types";
import {
  buildArgs,
  classifyError,
  extractMeetingDetail,
  extractMeetings,
  extractTranscript,
  filterMeetings,
  meetingsInPayload,
  mergeMeeting,
  nextCursor,
  nextIntent,
  normalizeServerUrl,
  pickTools,
  portionSize,
  resultError,
  sortMeetings,
  transcriptPortion,
  WisprError,
  type ArgIntent,
  type ToolLite,
  type WisprErrorCode,
  type WisprMeeting,
} from "./normalize";

export { WisprError, NO_SERVER_URL_HINT } from "./normalize";
export type { WisprMeeting, ToolLite, WisprErrorCode } from "./normalize";

/**
 * Munshi as an MCP client of Wispr's remote (read-only) MCP server.
 * Sign-in is OAuth with dynamic client registration and PKCE; everything we
 * need to resume it lives in the per-user KV row "wispr".
 */

const KEY = "wispr";
const CONNECT_MS = 15_000;
const CALL_MS = 20_000;
const DEFAULT_MS = 30_000;
const TRANSCRIPT_MS = 90_000;
const MAX_PORTIONS = 20;
const TOOLS_TTL_MS = 60 * 60 * 1000;
const RATE_LIMIT_MS = 60_000;

type TransportKind = "streamable" | "sse";

export interface WisprStore {
  serverUrl?: string;
  transport?: TransportKind;
  clientInformation?: OAuthClientInformationMixed;
  /** The redirect URI the client was registered with; a different origin re-registers. */
  clientRedirect?: string;
  tokens?: OAuthTokens;
  codeVerifier?: string;
  state?: string;
  discovery?: OAuthDiscoveryState;
  connectedAt?: string;
  toolNames?: string[];
  tools?: ToolLite[];
  toolsAt?: string;
  lastError?: string;
  rateLimitedUntil?: string;
}

/* ───────────────────────── OAuth provider ───────────────────────── */

/** OAuthClientProvider backed by the KV store, for one user and one app origin. */
export class WisprAuthProvider implements OAuthClientProvider {
  /** Set when the SDK wants the browser sent to Wispr's sign-in page. */
  authUrl?: URL;
  readonly userId: string;
  readonly origin: string;
  store: WisprStore;

  private constructor(userId: string, origin: string, store: WisprStore) {
    this.userId = userId;
    this.origin = origin.replace(/\/+$/, "");
    this.store = store;
  }

  static async load(userId: string, origin: string): Promise<WisprAuthProvider> {
    return new WisprAuthProvider(userId, origin, (await kvGet<WisprStore>(userId, KEY)) ?? {});
  }

  /** Merge into the latest stored row, so concurrent requests don't clobber each other's tokens. */
  async patch(p: Partial<WisprStore>): Promise<void> {
    const next: WisprStore = { ...((await kvGet<WisprStore>(this.userId, KEY)) ?? {}), ...p };
    for (const k of Object.keys(next) as (keyof WisprStore)[]) if (next[k] === undefined) delete next[k];
    this.store = next;
    await kvSet(this.userId, KEY, next);
  }

  async resetServer(serverUrl: string): Promise<void> {
    this.store = { serverUrl };
    await kvSet(this.userId, KEY, this.store);
  }

  get redirectUrl(): string {
    return `${this.origin}/api/wispr/callback`;
  }

  get clientMetadata(): OAuthClientMetadata {
    return {
      client_name: "Munshi",
      redirect_uris: [this.redirectUrl],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    };
  }

  async state(): Promise<string> {
    const s = randomBytes(24).toString("base64url");
    await this.patch({ state: s });
    return s;
  }

  clientInformation(): OAuthClientInformationMixed | undefined {
    const c = this.store.clientInformation;
    if (!c) return undefined;
    if (this.store.clientRedirect && this.store.clientRedirect !== this.redirectUrl) return undefined;
    return c;
  }

  async saveClientInformation(info: OAuthClientInformationMixed): Promise<void> {
    await this.patch({ clientInformation: info, clientRedirect: this.redirectUrl });
  }

  tokens(): OAuthTokens | undefined {
    return this.store.tokens;
  }

  async saveTokens(tokens: OAuthTokens): Promise<void> {
    await this.patch({ tokens });
  }

  redirectToAuthorization(url: URL): void {
    this.authUrl = url;
  }

  async saveCodeVerifier(codeVerifier: string): Promise<void> {
    await this.patch({ codeVerifier });
  }

  codeVerifier(): string {
    const v = this.store.codeVerifier;
    if (!v) throw new WisprError("state_mismatch", "No Wispr sign-in is in progress. Connect Wispr again.");
    return v;
  }

  async invalidateCredentials(scope: "all" | "client" | "tokens" | "verifier" | "discovery"): Promise<void> {
    const p: Partial<WisprStore> = {};
    if (scope === "all" || scope === "client") {
      p.clientInformation = undefined;
      p.clientRedirect = undefined;
    }
    if (scope === "all" || scope === "tokens") p.tokens = undefined;
    if (scope === "all" || scope === "verifier") p.codeVerifier = undefined;
    if (scope === "all" || scope === "discovery") p.discovery = undefined;
    await this.patch(p);
  }

  discoveryState(): OAuthDiscoveryState | undefined {
    return this.store.discovery;
  }

  async saveDiscoveryState(discovery: OAuthDiscoveryState): Promise<void> {
    await this.patch({ discovery });
  }
}

/* ───────────────────────── plumbing ───────────────────────── */

const envServerUrl = () => {
  const v = process.env.WISPR_MCP_URL?.trim();
  return v ? normalizeServerUrl(v) : undefined;
};

/** The public origin of this app: env APP_URL when set, else the request's own origin. */
export function appOrigin(req: Request): string {
  const env = process.env.APP_URL?.trim();
  if (env) {
    try {
      return new URL(env).origin;
    } catch {}
  }
  // behind Docker or a proxy, req.url carries the server's bind address (0.0.0.0); the browser's Host header is the truth
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (host) {
    const proto = req.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : new URL(req.url).protocol.replace(":", ""));
    return `${proto}://${host}`;
  }
  return new URL(req.url).origin;
}

/** JSON error response for a WisprError (with Retry-After when rate limited), or null for anything else. */
export function wisprErrorResponse(e: unknown): Response | null {
  if (!(e instanceof WisprError)) return null;
  const headers: HeadersInit = {};
  if (e.code === "rate_limited") headers["Retry-After"] = String(e.extra.retryAfterSec ?? 60);
  return Response.json(e.toJSON(), { status: e.status, headers });
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const t = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new WisprError("timeout")), ms);
  });
  return Promise.race([p, t]).finally(() => clearTimeout(timer));
}

function sameString(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

interface Session {
  client: Client;
  transport: StreamableHTTPClientTransport | SSEClientTransport;
  kind: TransportKind;
}

const wrongTransport = (e: unknown) => {
  const c = (e as { code?: unknown } | null)?.code;
  return c === 404 || c === 405;
};

function makeTransport(kind: TransportKind, url: URL, provider: WisprAuthProvider) {
  return kind === "sse"
    ? new SSEClientTransport(url, { authProvider: provider })
    : new StreamableHTTPClientTransport(url, { authProvider: provider });
}

/** Connect over Streamable HTTP, falling back to the older SSE transport on 404/405. */
async function openSession(serverUrl: string, provider: WisprAuthProvider): Promise<Session> {
  const url = new URL(serverUrl);
  const order: TransportKind[] = provider.store.transport === "sse" ? ["sse", "streamable"] : ["streamable", "sse"];
  let last: unknown;
  for (const kind of order) {
    const client = new Client({ name: "Munshi", version: "0.1.0" });
    const transport = makeTransport(kind, url, provider);
    try {
      await withTimeout(client.connect(transport, { timeout: CONNECT_MS }), CONNECT_MS + 2_000);
      return { client, transport, kind };
    } catch (e) {
      await closeQuietly(client);
      if (!wrongTransport(e)) throw e;
      last = e;
    }
  }
  throw last;
}

async function closeQuietly(client: Client): Promise<void> {
  await withTimeout(client.close(), 1_500).catch(() => {});
}

async function closeSession(s: Session): Promise<void> {
  if (s.transport instanceof StreamableHTTPClientTransport && s.transport.sessionId) {
    await withTimeout(s.transport.terminateSession(), 1_500).catch(() => {});
  }
  await closeQuietly(s.client);
}

function liteTool(t: { name: string; title?: string; description?: string; inputSchema?: unknown }): ToolLite {
  const out: ToolLite = { name: t.name };
  if (t.title) out.title = t.title;
  if (t.description) out.description = t.description.slice(0, 800);
  if (t.inputSchema && typeof t.inputSchema === "object") out.inputSchema = t.inputSchema as ToolLite["inputSchema"];
  return out;
}

async function fetchTools(client: Client): Promise<ToolLite[]> {
  const out: ToolLite[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < 5; i++) {
    const res = await client.listTools(cursor ? { cursor } : undefined, { timeout: CALL_MS });
    out.push(...res.tools.map(liteTool));
    cursor = res.nextCursor;
    if (!cursor) break;
  }
  return out;
}

async function cachedTools(client: Client, provider: WisprAuthProvider): Promise<ToolLite[]> {
  const st = provider.store;
  if (st.tools?.length && Date.now() - Date.parse(st.toolsAt ?? "") < TOOLS_TTL_MS) return st.tools;
  const tools = await fetchTools(client);
  await provider.patch({ tools, toolsAt: new Date().toISOString(), toolNames: tools.map((t) => t.name) });
  return tools;
}

/**
 * Call a tool without the SDK's strict output-schema check (we read results heuristically anyway).
 * An isError result becomes a WisprError.
 */
async function callTool(client: Client, tool: ToolLite, args: Record<string, unknown>): Promise<unknown> {
  const res = await client.request(
    { method: "tools/call", params: { name: tool.name, arguments: args } },
    CallToolResultSchema,
    { timeout: CALL_MS },
  );
  const err = resultError(res);
  if (err) throw classifyError(err);
  return res;
}

function toWisprError(e: unknown, provider: WisprAuthProvider): WisprError {
  if (e instanceof UnauthorizedError) {
    return provider.authUrl
      ? new WisprError("reauth_required", undefined, { url: provider.authUrl.href })
      : new WisprError("reauth_required");
  }
  return classifyError(e);
}

async function recordFailure(provider: WisprAuthProvider, err: WisprError): Promise<void> {
  const p: Partial<WisprStore> = { lastError: err.message };
  if (err.code === "rate_limited") p.rateLimitedUntil = new Date(Date.now() + RATE_LIMIT_MS).toISOString();
  if (err.code === "reauth_required") {
    p.tokens = undefined;
    p.connectedAt = undefined;
  }
  if (err.code === "mcp_error" || err.code === "unsupported_server") {
    p.tools = undefined;
    p.toolsAt = undefined;
  }
  await provider.patch(p).catch(() => {});
}

const fail = (e: WisprError) => ({ status: "error" as const, code: e.code, message: e.message });

/* ───────────────────────── connection lifecycle ───────────────────────── */

export type ConnectResult =
  | { status: "connected"; tools: string[]; warning?: string }
  | { status: "redirect"; url: string }
  | { status: "error"; code: WisprErrorCode; message: string };

/**
 * Connect to Wispr. Returns "redirect" with Wispr's sign-in URL when the user must sign in,
 * "connected" with the server's tool names when the stored tokens already work.
 */
export async function wisprConnect(userId: string, origin: string, serverUrl?: string): Promise<ConnectResult> {
  const provider = await WisprAuthProvider.load(userId, origin);
  let url: string | undefined;
  if (serverUrl?.trim()) {
    url = normalizeServerUrl(serverUrl);
    if (!url) return fail(new WisprError("bad_server_url"));
  } else {
    url = provider.store.serverUrl ?? envServerUrl();
  }
  if (!url) return fail(new WisprError("no_server_url"));
  if (url !== provider.store.serverUrl) await provider.resetServer(url);

  let session: Session | undefined;
  try {
    session = await openSession(url, provider);
    const tools = await fetchTools(session.client);
    const now = new Date().toISOString();
    await provider.patch({
      transport: session.kind,
      tools,
      toolsAt: now,
      toolNames: tools.map((t) => t.name),
      connectedAt: provider.store.connectedAt ?? now,
      lastError: undefined,
      rateLimitedUntil: undefined,
    });
    return { status: "connected", tools: tools.map((t) => t.name) };
  } catch (e) {
    if (e instanceof UnauthorizedError && provider.authUrl) {
      await provider.patch({ connectedAt: undefined, lastError: undefined });
      return { status: "redirect", url: provider.authUrl.href };
    }
    const err = toWisprError(e, provider);
    await recordFailure(provider, err);
    return fail(err);
  } finally {
    if (session) await closeSession(session);
  }
}

/** Finish sign-in after Wispr redirects back with ?code&state. */
export async function wisprFinishAuth(
  userId: string,
  origin: string,
  code: string,
  state: string,
): Promise<Exclude<ConnectResult, { status: "redirect" }>> {
  const provider = await WisprAuthProvider.load(userId, origin);
  const st = provider.store;
  const url = st.serverUrl ?? envServerUrl();
  if (!url) return fail(new WisprError("no_server_url"));
  if (!st.state || !st.codeVerifier || !state || !sameString(st.state, state)) {
    const err = new WisprError("state_mismatch");
    await provider.patch({ lastError: err.message });
    return fail(err);
  }

  try {
    const transport = makeTransport(st.transport ?? "streamable", new URL(url), provider);
    await withTimeout(transport.finishAuth(code), CONNECT_MS);
  } catch (e) {
    const c = classifyError(e);
    const err = ["unreachable", "timeout", "rate_limited"].includes(c.code)
      ? c
      : new WisprError("auth_failed", `Wispr sign-in failed: ${(e as Error)?.message ?? String(e)}`.slice(0, 240));
    await provider.patch({ state: undefined, codeVerifier: undefined, lastError: err.message });
    return fail(err);
  }

  const now = new Date().toISOString();
  await provider.patch({
    state: undefined,
    codeVerifier: undefined,
    connectedAt: now,
    lastError: undefined,
    rateLimitedUntil: undefined,
  });

  let session: Session | undefined;
  try {
    session = await openSession(url, provider);
    const tools = await fetchTools(session.client);
    await provider.patch({ transport: session.kind, tools, toolsAt: now, toolNames: tools.map((t) => t.name) });
    return { status: "connected", tools: tools.map((t) => t.name) };
  } catch (e) {
    const err = toWisprError(e, provider);
    await recordFailure(provider, err);
    if (err.code === "reauth_required") return fail(err);
    return { status: "connected", tools: [], warning: err.message };
  } finally {
    if (session) await closeSession(session);
  }
}

export interface WisprStatus {
  connected: boolean;
  serverUrl: string | null;
  serverUrlFromEnv: boolean;
  tools: string[];
  lastError: string | null;
  connectedAt: string | null;
  rateLimitedUntil: string | null;
}

export async function wisprStatus(userId: string): Promise<WisprStatus> {
  const st = (await kvGet<WisprStore>(userId, KEY)) ?? {};
  const env = envServerUrl();
  const limited = Date.parse(st.rateLimitedUntil ?? "") > Date.now() ? st.rateLimitedUntil! : null;
  return {
    connected: !!st.connectedAt,
    serverUrl: st.serverUrl ?? env ?? null,
    serverUrlFromEnv: !st.serverUrl && !!env,
    tools: st.toolNames ?? [],
    lastError: st.lastError ?? null,
    connectedAt: st.connectedAt ?? null,
    rateLimitedUntil: limited,
  };
}

/**
 * Forget the Wispr sign-in. Keeps the server URL and client registration so reconnecting is one click,
 * unless `forget` is set, which removes everything.
 */
export async function wisprDisconnect(userId: string, opts: { forget?: boolean } = {}): Promise<void> {
  const st = (await kvGet<WisprStore>(userId, KEY)) ?? {};
  if (opts.forget || !st.serverUrl) {
    await kvDelete(userId, KEY);
    return;
  }
  const keep: WisprStore = { serverUrl: st.serverUrl };
  if (st.transport) keep.transport = st.transport;
  if (st.clientInformation) keep.clientInformation = st.clientInformation;
  if (st.clientRedirect) keep.clientRedirect = st.clientRedirect;
  if (st.discovery) keep.discovery = st.discovery;
  await kvSet(userId, KEY, keep);
}

export interface WisprCtx {
  provider: WisprAuthProvider;
  /** The server's tools, cached in KV for an hour. */
  tools(): Promise<ToolLite[]>;
}

/**
 * Open an authenticated MCP session, run `fn`, and always close the session.
 * Errors come out as WisprError; sign-in expiry carries a fresh sign-in URL in `extra.url`.
 */
export async function withWispr<T>(
  userId: string,
  origin: string,
  fn: (client: Client, ctx: WisprCtx) => Promise<T>,
  opts: { timeoutMs?: number } = {},
): Promise<T> {
  const provider = await WisprAuthProvider.load(userId, origin);
  const st = provider.store;
  const serverUrl = st.serverUrl ?? envServerUrl();
  if (!serverUrl) throw new WisprError("no_server_url");
  if (!st.connectedAt) throw new WisprError("not_connected");
  const until = Date.parse(st.rateLimitedUntil ?? "");
  if (until > Date.now()) {
    throw new WisprError("rate_limited", undefined, { retryAfterSec: Math.ceil((until - Date.now()) / 1000) });
  }

  let session: Session | undefined;
  try {
    session = await openSession(serverUrl, provider);
    const client = session.client;
    const out = await withTimeout(
      fn(client, { provider, tools: () => cachedTools(client, provider) }),
      opts.timeoutMs ?? DEFAULT_MS,
    );
    const clean: Partial<WisprStore> = {};
    if (provider.store.lastError) clean.lastError = undefined;
    if (provider.store.rateLimitedUntil) clean.rateLimitedUntil = undefined;
    if (provider.store.transport !== session.kind) clean.transport = session.kind;
    if (Object.keys(clean).length) await provider.patch(clean);
    return out;
  } catch (e) {
    const err = toWisprError(e, provider);
    await recordFailure(provider, err);
    throw err;
  } finally {
    if (session) await closeSession(session);
  }
}

/* ───────────────────────── meetings ───────────────────────── */

function unsupported(tools: ToolLite[], what: string): WisprError {
  return new WisprError(
    "unsupported_server",
    `Connected to Wispr, but couldn't find a tool to ${what}.`,
    { tools: tools.map((t) => t.name) },
  );
}

/** The user's Notetaker meetings, newest first when dates are known. `query` searches when the server can. */
export async function listMeetings(
  userId: string,
  origin: string,
  { query, limit = 25 }: { query?: string; limit?: number } = {},
): Promise<WisprMeeting[]> {
  const q = query?.trim() || undefined;
  const max = Math.max(1, Math.min(100, Math.floor(limit)));
  return withWispr(userId, origin, async (client, ctx) => {
    const tools = await ctx.tools();
    const picked = pickTools(tools);
    const tool = (q && picked.search) || picked.list || picked.search;
    if (!tool) throw unsupported(tools, "list meetings");
    const viaSearch = tool === picked.search;

    const run = async (start: ArgIntent): Promise<WisprMeeting[]> => {
      const out: WisprMeeting[] = [];
      const seen = new Set<string>();
      let intent = start;
      for (let page = 0; page < 3 && out.length < max; page++) {
        const args = buildArgs(tool, intent);
        const key = JSON.stringify(args);
        if (seen.has(key)) break;
        seen.add(key);
        let res: unknown;
        try {
          res = await callTool(client, tool, args);
        } catch (e) {
          const c = e instanceof UnauthorizedError ? null : classifyError(e);
          if (page === 0 || !c || c.code === "rate_limited" || c.code === "reauth_required") throw e;
          break;
        }
        const got = extractMeetings(res);
        if (!got.length) break;
        out.push(...got);
        const hint = nextCursor(res);
        if (!hint) break;
        const next = nextIntent(tool, intent, hint, got.length);
        if (!next) break;
        intent = next;
      }
      return out;
    };

    const start: ArgIntent = { limit: max };
    if (q) start.query = q;
    let meetings: WisprMeeting[];
    try {
      meetings = await run(start);
    } catch (e) {
      if (!(viaSearch && !q && classifyError(e).code === "mcp_error")) throw e;
      meetings = [];
    }
    if (!meetings.length && viaSearch && !q) meetings = await run({ ...start, query: "meeting" });

    // Wispr search matches titles and summaries; a fresh or very short recording may have neither yet.
    // Fall back to walking the folders, which list every recorded meeting.
    if (!meetings.length && !q) {
      const folders = tools.find((t) => t.name === "list_folders");
      const inFolder = tools.find((t) => t.name === "list_folder_meetings");
      if (folders && inFolder) {
        try {
          const fr = await callTool(client, folders, {});
          const ids = extractMeetings(fr).map((f) => f.id).slice(0, 6);
          for (const id of ids) {
            const props = Object.keys(inFolder.inputSchema?.properties ?? {});
            const args: Record<string, unknown> = { [props.find((k) => /folder/i.test(k)) ?? "folder_id"]: id };
            const lim = props.find((k) => /limit|page_size|max/i.test(k));
            if (lim) args[lim] = max;
            try {
              meetings.push(...extractMeetings(await callTool(client, inFolder, args)));
            } catch {
              // one unreadable folder shouldn't hide the rest
            }
          }
        } catch {
          // no folders: nothing more to try
        }
      }
    }

    const unique = [...new Map(meetings.map((m) => [m.id, m])).values()];
    const filtered = q && !viaSearch ? filterMeetings(unique, q) : unique;
    return sortMeetings(filtered).slice(0, max);
  });
}

export interface WisprTranscript {
  meeting: WisprMeeting;
  lines: TranscriptLine[];
  raw?: string;
  /** How many tool calls the transcript took. */
  portions: number;
  /** True when we stopped before Wispr said the transcript ended. */
  partial?: boolean;
  warning?: string;
}

/** One meeting's details and full transcript, following Wispr's portions/cursors up to 20 calls. */
/** Switch on whatever "include the transcript / full content" option the meeting tool offers. */
function withTranscriptFlags(tool: ToolLite, args: Record<string, unknown>): Record<string, unknown> {
  const props = (tool.inputSchema?.properties ?? {}) as Record<string, { type?: string | string[]; enum?: unknown[]; items?: { enum?: unknown[] } }>;
  const out = { ...args };
  for (const [name, p] of Object.entries(props)) {
    if (name in out) continue;
    const type = Array.isArray(p.type) ? p.type.find((t) => t !== "null") : p.type;
    const wantsTranscript = (v: unknown) => /transcript|segments|utterance|full/i.test(String(v));
    if (type === "boolean" && /transcript|segment|utterance|full|content|detail|text/i.test(name)) out[name] = true;
    else if (Array.isArray(p.enum) && p.enum.some(wantsTranscript)) out[name] = p.enum.find(wantsTranscript);
    else if (type === "array" && p.items?.enum?.some(wantsTranscript)) out[name] = p.items.enum.filter((v) => wantsTranscript(v) || /summary|notes|participants/i.test(String(v)));
    else if (/^(include|fields|sections|expand|parts|with)$/i.test(name)) out[name] = type === "array" ? ["transcript"] : "transcript";
  }
  return out;
}

export async function getTranscript(userId: string, origin: string, meetingId: string): Promise<WisprTranscript> {
  return withWispr(
    userId,
    origin,
    async (client, ctx) => {
      const deadline = Date.now() + TRANSCRIPT_MS - 10_000;
      const tools = await ctx.tools();
      const picked = pickTools(tools);
      const tTool = picked.transcript ?? picked.meeting;
      if (!tTool) throw unsupported(tools, "read meeting transcripts");

      let meeting: WisprMeeting = { id: meetingId, title: "" };
      if (picked.meeting && picked.meeting !== tTool) {
        try {
          const res = await callTool(client, picked.meeting, buildArgs(picked.meeting, { meetingId }));
          meeting = mergeMeeting(meeting, extractMeetingDetail(res, meetingId));
        } catch (e) {
          const c = e instanceof UnauthorizedError ? null : classifyError(e);
          if (!c || ["rate_limited", "reauth_required", "timeout", "not_found"].includes(c.code)) throw e;
        }
      }

      const results: unknown[] = [];
      let first: unknown;
      let partial = false;
      let warning: string | undefined;
      let intent: ArgIntent = { meetingId, transcript: true, limit: "max" };
      const seenArgs = new Set<string>();
      const seenPortions = new Set<string>();
      for (let i = 0; i < MAX_PORTIONS; i++) {
        if (i > 0 && Date.now() > deadline) {
          partial = true;
          warning = "Wispr was slow, so only part of the transcript was imported. Import again to get the rest.";
          break;
        }
        const args = withTranscriptFlags(tTool, buildArgs(tTool, intent));
        if (i === 0) console.warn("[munshi] wispr transcript call", tTool.name, JSON.stringify(tTool.inputSchema ?? {}).slice(0, 1500), "args", JSON.stringify(args));
        const key = JSON.stringify(args);
        if (seenArgs.has(key)) break;
        seenArgs.add(key);

        let res: unknown;
        try {
          res = await callTool(client, tTool, args);
        } catch (e) {
          if (i === 0 || e instanceof UnauthorizedError) throw e;
          const c = classifyError(e);
          if (c.code === "reauth_required") throw e;
          if (c.code === "rate_limited" || c.code === "timeout" || c.code === "unreachable") {
            partial = true;
            warning = `Wispr stopped answering after ${results.length} part(s) of the transcript (${c.message}) Import again in a minute for the rest.`;
            if (c.code === "rate_limited") {
              await ctx.provider.patch({ rateLimitedUntil: new Date(Date.now() + RATE_LIMIT_MS).toISOString() });
            }
          }
          break;
        }
        first ??= res;
        const portion = transcriptPortion(res);
        const sig = portion.segments ? JSON.stringify(portion.segments) : portion.text.trim();
        if (!sig || seenPortions.has(sig)) break;
        seenPortions.add(sig);
        results.push(res);

        const hint = nextCursor(res);
        if (!hint) break;
        const next = nextIntent(tTool, intent, hint, portionSize(portion));
        if (!next) break;
        if (i === MAX_PORTIONS - 1) {
          partial = true;
          warning = `The transcript is longer than ${MAX_PORTIONS} parts; only the first ${MAX_PORTIONS} were imported.`;
        }
        intent = next;
      }

      if (first !== undefined) {
        if (tTool === picked.meeting) {
          meeting = mergeMeeting(meeting, extractMeetingDetail(first, meetingId));
        } else {
          const found = meetingsInPayload(first);
          meeting = mergeMeeting(meeting, found.find((m) => m.id === meetingId) ?? found[0]);
        }
      }
      if (!meeting.title) meeting.title = "Wispr meeting";

      const { lines, raw } = extractTranscript(...results);
      if (!lines.length) {
        const sample = JSON.stringify(first ?? null);
        console.warn("[munshi] wispr returned no transcript lines; reply starts:", sample.slice(0, 2500));
      }
      const out: WisprTranscript = { meeting, lines, portions: results.length };
      if (raw) out.raw = raw;
      if (partial) out.partial = true;
      if (!lines.length && !warning) warning = "Wispr returned no transcript for this meeting.";
      if (warning) out.warning = warning;
      return out;
    },
    { timeoutMs: TRANSCRIPT_MS },
  );
}
