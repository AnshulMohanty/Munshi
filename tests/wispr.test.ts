import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* ───────────── mocks: KV store, transcript parser, MCP SDK client ───────────── */

const h = vi.hoisted(() => {
  type Call = { name: string; args: Record<string, unknown>; transport: string };
  return {
    kv: new Map<string, unknown>(),
    server: {
      tools: [] as unknown[],
      handler: ((): unknown => ({ content: [] })) as (name: string, args: Record<string, unknown>) => unknown,
      calls: [] as Call[],
      notFoundOn: null as string | null,
      connects: [] as string[],
    },
  };
});

vi.mock("@/lib/server/kv", () => ({
  kvGet: async (u: string, k: string) => {
    const v = h.kv.get(`${u}:${k}`);
    return v === undefined ? null : JSON.parse(JSON.stringify(v));
  },
  kvSet: async (u: string, k: string, v: unknown) => {
    h.kv.set(`${u}:${k}`, JSON.parse(JSON.stringify(v)));
  },
  kvDelete: async (u: string, k: string) => {
    h.kv.delete(`${u}:${k}`);
  },
}));

/** Uses the real parser when it exists; a minimal stand-in otherwise. */
vi.mock("@/lib/intake/parse-transcript", async (importOriginal) => {
  try {
    return await importOriginal();
  } catch {
    return {
      parseTranscript: (raw: string) =>
        raw
          .split("\n")
          .filter((l) => l.trim())
          .map((l) => {
            const m = /^\s*(?:\[([\d:]+)\]\s*)?([^:]{1,40}):\s*(.*)$/.exec(l);
            return m ? { at: m[1] ?? "", speaker: m[2].trim(), text: m[3].trim() } : { at: "", speaker: "", text: l.trim() };
          }),
      parseSegments: (arr: unknown[]) =>
        arr.map((s) => {
          const o = s as { at?: string; speaker?: string; text?: string };
          return { at: o.at ?? "", speaker: o.speaker ?? "", text: o.text ?? "" };
        }),
    };
  }
});

vi.mock("@modelcontextprotocol/sdk/client/index.js", () => ({
  Client: class {
    kind = "";
    async connect(transport: { kind: string; opts: { authProvider: Record<string, (...a: unknown[]) => unknown> } }) {
      this.kind = transport.kind;
      h.server.connects.push(transport.kind);
      if (h.server.notFoundOn === transport.kind) throw Object.assign(new Error("Not Found"), { code: 404 });
      const p = transport.opts.authProvider;
      if (!(await p.tokens())) {
        const { UnauthorizedError } = await import("@modelcontextprotocol/sdk/client/auth.js");
        if (!(await p.clientInformation())) await p.saveClientInformation({ client_id: "cid-1" });
        const state = (await p.state()) as string;
        await p.saveCodeVerifier("verifier-1");
        await p.redirectToAuthorization(new URL(`https://auth.wispr.test/authorize?client_id=cid-1&state=${state}`));
        throw new UnauthorizedError();
      }
    }
    async listTools() {
      return { tools: h.server.tools };
    }
    async request(req: { params: { name: string; arguments: Record<string, unknown> } }) {
      h.server.calls.push({ name: req.params.name, args: req.params.arguments, transport: this.kind });
      return h.server.handler(req.params.name, req.params.arguments);
    }
    async close() {}
  },
}));

function fakeTransport(kind: string) {
  return class {
    kind = kind;
    url: URL;
    opts: { authProvider: Record<string, (...a: unknown[]) => unknown> };
    constructor(url: URL, opts: { authProvider: Record<string, (...a: unknown[]) => unknown> }) {
      this.url = url;
      this.opts = opts;
    }
    async finishAuth(code: string) {
      const p = this.opts.authProvider;
      const verifier = await p.codeVerifier();
      if (code !== "good-code" || verifier !== "verifier-1") throw new Error("invalid_grant: bad code");
      await p.saveTokens({ access_token: "at-1", token_type: "Bearer", refresh_token: "rt-1", issuer: "https://auth.wispr.test" });
    }
  };
}
vi.mock("@modelcontextprotocol/sdk/client/streamableHttp.js", () => ({ StreamableHTTPClientTransport: fakeTransport("streamable") }));
vi.mock("@modelcontextprotocol/sdk/client/sse.js", () => ({ SSEClientTransport: fakeTransport("sse") }));

import {
  buildArgs,
  classifyError,
  cleanTranscriptText,
  extractMeetingDetail,
  extractMeetings,
  extractTranscript,
  filterMeetings,
  idFromUrl,
  nextCursor,
  nextIntent,
  normalizeServerUrl,
  paramRoles,
  parseDuration,
  pickTools,
  sortMeetings,
  type PickedTools,
  type ToolLite,
} from "@/lib/wispr/normalize";
import {
  getTranscript,
  listMeetings,
  WisprAuthProvider,
  wisprConnect,
  wisprDisconnect,
  WisprError,
  wisprFinishAuth,
  wisprStatus,
} from "@/lib/wispr/mcp";

/* ───────────── helpers ───────────── */

const obj = (properties: Record<string, object>, required: string[] = []) => ({ type: "object", properties, required });
const text = (t: string) => ({ content: [{ type: "text", text: t }] });
const json = (v: unknown) => ({ content: [{ type: "text", text: JSON.stringify(v) }] });
const structured = (v: unknown) => ({ content: [{ type: "text", text: JSON.stringify(v) }], structuredContent: v });
const names = (p: PickedTools) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, (v as ToolLite).name]));

/* ───────────── tool discovery ───────────── */

const CLEAN: ToolLite[] = [
  { name: "search_meetings", description: "Search across your Notetaker meetings by keyword", inputSchema: obj({ query: { type: "string" }, limit: { type: "integer" } }, ["query"]) },
  { name: "list_meetings", description: "List recent meetings", inputSchema: obj({ limit: { type: "integer", maximum: 50 }, cursor: { type: "string" } }) },
  { name: "get_meeting", description: "Get a meeting's summary, notes and attendees", inputSchema: obj({ meeting_id: { type: "string" } }, ["meeting_id"]) },
  { name: "get_meeting_transcript", description: "Read the full transcript in portions", inputSchema: obj({ meeting_id: { type: "string" }, cursor: { type: "string" } }, ["meeting_id"]) },
  { name: "list_calendar_events", description: "List calendar events with attendees and linked meeting notes", inputSchema: obj({ start: { type: "string", format: "date-time" } }) },
];

describe("pickTools", () => {
  it("picks the obvious snake_case tools and ignores calendar events", () => {
    expect(names(pickTools(CLEAN))).toEqual({
      search: "search_meetings",
      list: "list_meetings",
      meeting: "get_meeting",
      transcript: "get_meeting_transcript",
    });
  });

  it("handles a search/fetch server (deep-research style)", () => {
    const p = pickTools([
      { name: "search", description: "Search meetings, notes and transcripts. Returns ids.", inputSchema: obj({ query: { type: "string" } }, ["query"]) },
      { name: "fetch", description: "Fetch the full contents of a meeting by id, including its transcript.", inputSchema: obj({ id: { type: "string" } }, ["id"]) },
    ]);
    expect(names(p)).toEqual({ search: "search", meeting: "fetch", transcript: "fetch" });
    expect(p.list).toBeUndefined();
  });

  it("handles camelCase recording tools", () => {
    const p = pickTools([
      { name: "listRecordings", inputSchema: obj({ pageSize: { type: "integer" }, pageToken: { type: "string" } }) },
      { name: "getRecording", inputSchema: obj({ recordingId: { type: "string" } }, ["recordingId"]) },
      { name: "getRecordingTranscript", inputSchema: obj({ recordingId: { type: "string" }, offset: { type: "integer" } }, ["recordingId"]) },
      { name: "searchNotes", inputSchema: obj({ q: { type: "string" } }, ["q"]) },
    ]);
    expect(names(p)).toEqual({ search: "searchNotes", list: "listRecordings", meeting: "getRecording", transcript: "getRecordingTranscript" });
  });

  it("falls back to descriptions when names are vague", () => {
    const p = pickTools([
      { name: "query", description: "Search across meeting notes and transcripts", inputSchema: obj({ q: { type: "string" } }) },
      { name: "read", description: "Read a portion of a meeting transcript by id", inputSchema: obj({ id: { type: "string" }, part: { type: "integer" } }, ["id"]) },
      { name: "meetings", description: "List recent Notetaker meetings", inputSchema: obj({ limit: { type: "number" } }) },
    ]);
    expect(names(p)).toEqual({ search: "query", list: "meetings", meeting: "read", transcript: "read" });
  });

  it("handles dotted namespaces", () => {
    const p = pickTools([
      { name: "meetings.list", inputSchema: obj({}) },
      { name: "meetings.get", inputSchema: obj({ id: { type: "string" } }, ["id"]) },
      { name: "meetings.transcript", inputSchema: obj({ meeting_id: { type: "string" }, offset: { type: "integer" } }, ["meeting_id"]) },
    ]);
    expect(names(p)).toEqual({ list: "meetings.list", meeting: "meetings.get", transcript: "meetings.transcript" });
  });

  it("picks nothing from unrelated tools", () => {
    expect(
      pickTools([
        { name: "get_dictionary", inputSchema: obj({}) },
        { name: "list_snippets", description: "List your saved snippets", inputSchema: obj({}) },
        { name: "search_calendar_events", inputSchema: obj({ query: { type: "string" } }) },
      ]),
    ).toEqual({});
  });
});

/* ───────────── arguments ───────────── */

describe("buildArgs", () => {
  it("fills query and limit, clamped to the schema maximum", () => {
    const tool: ToolLite = { name: "s", inputSchema: obj({ q: { type: "string" }, max_results: { type: "integer", maximum: 20 } }) };
    expect(buildArgs(tool, { query: "Gupta", limit: 50 })).toEqual({ q: "Gupta", max_results: 20 });
  });

  it("prefers meeting_id over a generic id and coerces types", () => {
    const tool: ToolLite = { name: "t", inputSchema: obj({ id: { type: "string" }, meetingId: { type: "string" }, page: { type: "string" } }) };
    expect(paramRoles(tool)).toMatchObject({ id: "meetingId", page: "page" });
    expect(buildArgs(tool, { meetingId: "m1", page: 2 })).toEqual({ meetingId: "m1", page: "2" });
  });

  it("puts paging into cursor, offset or page — whichever exists", () => {
    const cursorTool: ToolLite = { name: "a", inputSchema: obj({ meeting_id: { type: "string" }, next_page_token: { type: "string" } }) };
    const offsetTool: ToolLite = { name: "b", inputSchema: obj({ uuid: { type: "string" }, start_index: { type: "integer" } }) };
    expect(buildArgs(cursorTool, { meetingId: "m", cursor: "abc" })).toEqual({ meeting_id: "m", next_page_token: "abc" });
    expect(buildArgs(offsetTool, { meetingId: "m", offset: 4000 })).toEqual({ uuid: "m", start_index: 4000 });
    expect(buildArgs(offsetTool, { meetingId: "m", cursor: "4000" })).toEqual({ uuid: "m", start_index: 4000 });
  });

  it("keeps a page param whose description says 'one portion at a time'", () => {
    const tool: ToolLite = { name: "t", inputSchema: obj({ id: { type: "string" }, page: { type: "integer", description: "Page number; read the transcript one portion at a time" } }) };
    expect(paramRoles(tool).page).toBe("page");
  });

  it("does not mistake a date filter for an offset", () => {
    const tool: ToolLite = { name: "l", inputSchema: obj({ from: { type: "string", format: "date" }, limit: { type: "integer" } }) };
    expect(paramRoles(tool).offset).toBeUndefined();
    expect(buildArgs(tool, { limit: 10, offset: 5 })).toEqual({ limit: 10 });
  });

  it("asks for the transcript, a meeting type filter and required defaults", () => {
    const tool: ToolLite = {
      name: "get",
      inputSchema: obj(
        {
          id: { type: "string" },
          include_transcript: { type: "boolean" },
          type: { type: "string", enum: ["note", "meeting", "calendar_event"] },
          format: { type: "string", enum: ["markdown", "json"] },
          portion: { type: "integer", minimum: 1 },
        },
        ["id", "format", "portion"],
      ),
    };
    expect(buildArgs(tool, { meetingId: "m9", transcript: true })).toEqual({
      id: "m9",
      include_transcript: true,
      type: "meeting",
      format: "json",
      portion: 1,
    });
  });

  it("uses the schema maximum for limit:max, and the only required string when no id field is named", () => {
    const tool: ToolLite = { name: "x", inputSchema: obj({ ref: { type: "string" }, max_chars: { type: "integer", maximum: 20000 } }, ["ref"]) };
    expect(buildArgs(tool, { meetingId: "m1", limit: "max" })).toEqual({ ref: "m1", max_chars: 20000 });
  });

  it("guesses id/query when the tool has no schema", () => {
    expect(buildArgs({ name: "fetch" }, { meetingId: "m1" })).toEqual({ id: "m1" });
  });

  it("sends an empty query when one is required but we only want a listing", () => {
    expect(buildArgs(CLEAN[0], { limit: 5 })).toEqual({ query: "", limit: 5 });
  });
});

/* ───────────── meetings ───────────── */

describe("extractMeetings", () => {
  it("reads structuredContent with nested objects, epoch dates and attendee objects", () => {
    const res = structured({
      meetings: [
        {
          meeting_id: "m1",
          title: "Bail hearing prep — Ramesh",
          start: { dateTime: "2026-11-20T10:00:00Z" },
          duration_ms: 2_700_000,
          attendees: [{ name: "Adv. Sharma", email: "a@x.in" }, { email: "ramesh@x.in" }],
          summary: { overview: "Discussed bail grounds." },
        },
        { id: 42, name: "Cheque bounce consult", created_at: 1_763_200_000, duration: "PT30M" },
      ],
      next_cursor: null,
    });
    const ms = extractMeetings(res);
    expect(ms).toEqual([
      {
        id: "m1",
        title: "Bail hearing prep — Ramesh",
        startedAt: "2026-11-20T10:00:00.000Z",
        durationSec: 2700,
        participants: ["Adv. Sharma", "ramesh@x.in"],
        summary: "Discussed bail grounds.",
      },
      { id: "42", title: "Cheque bounce consult", startedAt: new Date(1_763_200_000_000).toISOString(), durationSec: 1800 },
    ]);
  });

  it("reads JSON in text content, including fenced JSON and GraphQL edges", () => {
    const res = text("Here you go:\n```json\n" + JSON.stringify({ data: { recordings: { edges: [{ node: { uuid: "r-1", subject: "Land dispute", date: "2026-11-02" } }] } } }) + "\n```");
    expect(extractMeetings(res)).toEqual([{ id: "r-1", title: "Land dispute", startedAt: "2026-11-02T00:00:00.000Z" }]);
  });

  it("does not treat attendee arrays in a single meeting as meetings", () => {
    const res = json({ id: "m7", title: "Property partition", attendees: [{ id: "u1", name: "Ravi" }, { id: "u2", name: "Sita" }] });
    expect(extractMeetings(res)).toEqual([{ id: "m7", title: "Property partition", participants: ["Ravi", "Sita"] }]);
  });

  it("reads deep-research style search results", () => {
    const res = json({ results: [{ id: "doc_1", title: "Client call: Verma", text: "Talked about the cheque", url: "https://flow.wispr.ai/m/doc_1" }] });
    expect(extractMeetings(res)).toEqual([{ id: "doc_1", title: "Client call: Verma", summary: "Talked about the cheque" }]);
  });

  it("reads a markdown list with inline ids, dates and durations", () => {
    const md = [
      "Found 2 meetings:",
      "",
      "1. **Bail hearing prep** (id: m_1) — 20 Nov 2026, 45 min",
      "   Client wants bail before Monday.",
      "2. **Cheque bounce consult** (id: `m_2`) · 2026-11-18T09:30:00Z",
    ].join("\n");
    const ms = extractMeetings(text(md));
    expect(ms.map((m) => [m.id, m.title, m.durationSec])).toEqual([
      ["m_1", "Bail hearing prep", 2700],
      ["m_2", "Cheque bounce consult", undefined],
    ]);
    expect(ms[0].summary).toBe("Client wants bail before Monday.");
    expect(ms[0].startedAt?.startsWith("2026-11-")).toBe(true);
    expect(ms[1].startedAt).toBe("2026-11-18T09:30:00.000Z");
  });

  it("reads heading + field blocks", () => {
    const md = [
      "## Bail hearing prep",
      "",
      "- **ID:** abc123",
      "- **Date:** 2026-11-20T10:00:00Z",
      "- **Duration:** 1h 5m",
      "- **Attendees:** Adv. Sharma, Ramesh Gupta",
      "",
      "## Rent agreement",
      "- ID: def456",
    ].join("\n");
    expect(extractMeetings(text(md))).toEqual([
      {
        id: "abc123",
        title: "Bail hearing prep",
        startedAt: "2026-11-20T10:00:00.000Z",
        durationSec: 3900,
        participants: ["Adv. Sharma", "Ramesh Gupta"],
      },
      { id: "def456", title: "Rent agreement" },
    ]);
  });

  it("reads markdown links and tables", () => {
    const links = "- [Partition suit](https://flow.wispr.ai/meetings/8f9e/transcript) Nov 3, 2026\n- [Divorce consult](https://flow.wispr.ai/meetings/77ab)";
    expect(extractMeetings(text(links)).map((m) => [m.id, m.title])).toEqual([
      ["8f9e", "Partition suit"],
      ["77ab", "Divorce consult"],
    ]);
    const table = "| ID | Title | Date | Duration |\n|---|---|---|---|\n| m1 | FIR quashing | 2026-11-01 | 30 min |\n| m2 | Will probate | 2026-10-30 | 1:10:00 |";
    expect(extractMeetings(text(table)).map((m) => [m.id, m.title, m.durationSec])).toEqual([
      ["m1", "FIR quashing", 1800],
      ["m2", "Will probate", 4200],
    ]);
  });

  it("reads resource links", () => {
    const res = { content: [{ type: "resource_link", uri: "wispr://meetings/abc-1", name: "abc-1", title: "Consult with Mehta" }] };
    expect(extractMeetings(res)).toEqual([{ id: "abc-1", title: "Consult with Mehta" }]);
  });

  it("reads a markdown meeting page whose id we already know", () => {
    const md = "# Consult with Mehta\nDate: 2026-11-21T08:00:00Z\nAttendees: Mehta, Adv. Rao\n\n## Summary\nTenant eviction.";
    expect(extractMeetingDetail(text(md), "known-id")).toEqual({
      id: "known-id",
      title: "Consult with Mehta",
      startedAt: "2026-11-21T08:00:00.000Z",
      participants: ["Mehta", "Adv. Rao"],
    });
  });

  it("filters and sorts", () => {
    const ms = [
      { id: "a", title: "Older", startedAt: "2026-01-01T00:00:00.000Z" },
      { id: "b", title: "Newer gupta", startedAt: "2026-02-01T00:00:00.000Z" },
    ];
    expect(sortMeetings(ms).map((m) => m.id)).toEqual(["b", "a"]);
    expect(filterMeetings(ms, "GUPTA").map((m) => m.id)).toEqual(["b"]);
  });
});

/* ───────────── transcripts & portions ───────────── */

describe("extractTranscript", () => {
  it("turns segment arrays (ms timestamps, numeric speakers) into lines", () => {
    const res = structured({
      meeting: { id: "m1", title: "Bail" },
      utterances: [
        { speaker: "Advocate", start_ms: 4000, text: "Haan Gupta ji, bataiye." },
        { speaker: 1, start_ms: 9000, text: "Madam, cheque bounce ho gaya." },
        { speaker: { name: "Advocate" }, start_ms: 3_725_000, text: "Theek hai." },
      ],
    });
    const { lines, raw } = extractTranscript(res);
    expect(lines.map((l) => [l.speaker, l.text])).toEqual([
      ["Advocate", "Haan Gupta ji, bataiye."],
      ["Speaker 2", "Madam, cheque bounce ho gaya."],
      ["Advocate", "Theek hai."],
    ]);
    expect(lines[0].at).toMatch(/^0?0:04$/);
    expect(lines[2].at).toMatch(/1:02:05/);
    expect(raw).toContain("Madam, cheque bounce ho gaya.");
  });

  it("takes the transcript section of a meeting document and drops paging hints", () => {
    const doc = [
      "# Bail hearing prep",
      "## Summary",
      "Client wants bail.",
      "## Transcript",
      "[00:04] Advocate: Haan, bataiye.",
      "[00:09] Client: Madam, page 3 of 10 dekhiye FIR ka.",
      "",
      "[Truncated. Call again with offset=4000 to continue.]",
    ].join("\n");
    expect(cleanTranscriptText(doc)).toBe("[00:04] Advocate: Haan, bataiye.\n[00:09] Client: Madam, page 3 of 10 dekhiye FIR ka.\n");
    const { lines } = extractTranscript(text(doc));
    expect(lines.map((l) => l.speaker)).toEqual(["Advocate", "Client"]);
    expect(lines[1].text).toContain("page 3 of 10");
  });

  it("joins portions, including one split mid-line", () => {
    const p1 = text("Transcript (part 1 of 2)\n[00:04] Advocate: Cheque kab mila aapko?\n[00:09] Client: Das September ko, Punjab Nat");
    const p2 = text("ional Bank ka tha.\n[00:15] Advocate: Theek hai.");
    const { lines, raw } = extractTranscript(p1, p2);
    expect(raw).toContain("Punjab National Bank");
    expect(raw).not.toMatch(/part 1 of 2/);
    expect(lines.map((l) => l.speaker)).toEqual(["Advocate", "Client", "Advocate"]);
  });

  it("reads transcript text from a JSON field", () => {
    const { lines } = extractTranscript(json({ meeting_id: "m1", transcript: "Advocate: Namaste.\nClient: Namaste ji.", has_more: false }));
    expect(lines.map((l) => l.text)).toEqual(["Namaste.", "Namaste ji."]);
  });
});

describe("nextCursor", () => {
  it("reads structured cursors, offsets and page counts", () => {
    expect(nextCursor(structured({ transcript: "…", next_cursor: "c2" }))).toEqual({ cursor: "c2" });
    expect(nextCursor(structured({ transcript: "…", next_cursor: null }))).toBeNull();
    expect(nextCursor(json({ text: "…", pagination: { has_more: true, next_offset: 8000 } }))).toEqual({ offset: 8000 });
    expect(nextCursor(json({ text: "…", portion: 1, total_portions: 3 }))).toEqual({ page: 2 });
    expect(nextCursor(json({ text: "…", portion: 3, total_portions: 3 }))).toBeNull();
    expect(nextCursor(json({ items: [], offset: 0, count: 25, total: 60 }))).toEqual({ offset: 25 });
    expect(nextCursor(json({ items: [], has_more: false, next_cursor: "stale" }))).toBeNull();
    expect(nextCursor(json({ data: [], links: { next: "https://api.x/meetings?page_token=p2" } }))).toEqual({ cursor: "p2" });
    expect(nextCursor(json({ items: [], pageInfo: { endCursor: "e1", hasNextPage: true } }))).toEqual({ cursor: "e1" });
    expect(nextCursor(json({ transcript: "…", truncated: true }))).toEqual({ more: true });
  });

  it("reads text hints only from header/footer lines", () => {
    expect(nextCursor(text("A: hi\nB: hello\n\nNext cursor: abc123"))).toEqual({ cursor: "abc123" });
    expect(nextCursor(text("A: hi\n[Truncated. Call again with offset=4000 to continue.]"))).toEqual({ offset: 4000 });
    expect(nextCursor(text("Portion 1 of 3\nA: hi"))).toEqual({ page: 2 });
    expect(nextCursor(text('A: hi\n_Use cursor "zz9" to continue._'))).toEqual({ cursor: "zz9" });
    expect(nextCursor(text("A: hi\n… (truncated)"))).toEqual({ more: true });
    expect(nextCursor(text("A: hi\nShowing lines 1-200 of 950"))).toEqual({ offset: 200 });
    expect(nextCursor(text("Part 3 of 3\nA: bye\n— End of transcript —"))).toBeNull();
    expect(nextCursor(text("Client: please see page 3 of 10 of the FIR\nAdvocate: ok"))).toBeNull();
  });

  it("works out the next request for the tool at hand", () => {
    const offsetTool: ToolLite = { name: "t", inputSchema: obj({ id: { type: "string" }, offset: { type: "integer" } }) };
    const pageTool: ToolLite = { name: "t", inputSchema: obj({ id: { type: "string" }, part: { type: "integer", minimum: 0 } }) };
    const bareTool: ToolLite = { name: "t", inputSchema: obj({ id: { type: "string" } }) };
    expect(nextIntent(offsetTool, { meetingId: "m", offset: 100 }, { more: true }, 50)).toEqual({ meetingId: "m", offset: 150 });
    expect(nextIntent(pageTool, { meetingId: "m" }, { more: true }, 50)).toEqual({ meetingId: "m", page: 1 });
    expect(nextIntent(pageTool, { meetingId: "m" }, { page: 5 }, 50)).toEqual({ meetingId: "m", page: 5 });
    expect(nextIntent(bareTool, { meetingId: "m" }, { cursor: "x" }, 50)).toBeNull();
  });
});

/* ───────────── small parsers & errors ───────────── */

describe("helpers", () => {
  it("finds the server URL in whatever was pasted", () => {
    expect(normalizeServerUrl("  https://mcp.wispr.ai/mcp  ")).toBe("https://mcp.wispr.ai/mcp");
    expect(normalizeServerUrl('{"mcpServers":{"wispr":{"url":"https://mcp.wispr.ai/u/abc/mcp"}}}')).toBe("https://mcp.wispr.ai/u/abc/mcp");
    expect(normalizeServerUrl("not a url")).toBeUndefined();
  });

  it("parses durations and ids from urls", () => {
    expect(parseDuration("PT1H2M3S")).toBe(3723);
    expect(parseDuration("45:10")).toBe(2710);
    expect(parseDuration("1h 5m")).toBe(3900);
    expect(idFromUrl("https://flow.wispr.ai/meetings/abc/summary")).toBe("abc");
    expect(idFromUrl("https://x.test/view?meeting_id=q1")).toBe("q1");
  });

  it("classifies errors into messages the UI can show", () => {
    expect(classifyError(new Error("Too many requests")).code).toBe("rate_limited");
    expect(classifyError("Too many requests. Please wait.").extra.retryAfterSec).toBe(60);
    expect(classifyError(Object.assign(new Error("x"), { code: 401 })).code).toBe("reauth_required");
    expect(classifyError(Object.assign(new Error("Request timed out"), { code: -32001 })).code).toBe("timeout");
    expect(classifyError(Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } })).code).toBe("unreachable");
    expect(classifyError(Object.assign(new Error("Not Found"), { code: 404 })).code).toBe("unreachable");
    expect(classifyError(new Error("Meeting not found")).code).toBe("not_found");
    expect(classifyError(new Error("Incompatible auth server: does not support dynamic client registration")).code).toBe("auth_failed");
    expect(new WisprError("no_server_url").toJSON()).toEqual({
      error: "no_server_url",
      message: "Wispr's MCP server URL is not set.",
      hint: "Open Wispr Flow → Settings → MCP and copy the Server URL",
    });
  });
});

/* ───────────── KV-backed OAuth provider and the connection flow ───────────── */

const ORIGIN = "http://localhost:3000";

describe("WisprAuthProvider", () => {
  beforeEach(() => h.kv.clear());

  it("saves and reloads tokens, verifier, state and client info", async () => {
    const p = await WisprAuthProvider.load("u1", `${ORIGIN}/`);
    expect(p.redirectUrl).toBe(`${ORIGIN}/api/wispr/callback`);
    expect(p.clientMetadata).toEqual({
      client_name: "Munshi",
      redirect_uris: [`${ORIGIN}/api/wispr/callback`],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    });
    expect(p.tokens()).toBeUndefined();
    expect(() => p.codeVerifier()).toThrow(WisprError);

    await p.saveClientInformation({ client_id: "cid", issuer: "https://auth.x" } as never);
    await p.saveCodeVerifier("v-123");
    const state = await p.state();
    await p.saveTokens({ access_token: "a", token_type: "Bearer", refresh_token: "r" });
    p.redirectToAuthorization(new URL("https://auth.x/authorize?x=1"));
    expect(p.authUrl?.href).toBe("https://auth.x/authorize?x=1");

    const again = await WisprAuthProvider.load("u1", ORIGIN);
    expect(again.tokens()).toEqual({ access_token: "a", token_type: "Bearer", refresh_token: "r" });
    expect(again.codeVerifier()).toBe("v-123");
    expect(again.store.state).toBe(state);
    expect(again.clientInformation()).toEqual({ client_id: "cid", issuer: "https://auth.x" });
    expect(await (await WisprAuthProvider.load("u2", ORIGIN)).tokens()).toBeUndefined();

    const elsewhere = await WisprAuthProvider.load("u1", "https://munshi.example.in");
    expect(elsewhere.clientInformation()).toBeUndefined();

    await again.invalidateCredentials("tokens");
    expect((await WisprAuthProvider.load("u1", ORIGIN)).tokens()).toBeUndefined();
    expect((await WisprAuthProvider.load("u1", ORIGIN)).codeVerifier()).toBe("v-123");
    await again.invalidateCredentials("all");
    expect((await WisprAuthProvider.load("u1", ORIGIN)).clientInformation()).toBeUndefined();
  });

  it("does not lose a concurrent token refresh when patching", async () => {
    const a = await WisprAuthProvider.load("u1", ORIGIN);
    const b = await WisprAuthProvider.load("u1", ORIGIN);
    await a.saveTokens({ access_token: "fresh", token_type: "Bearer" });
    await b.patch({ lastError: "x" });
    expect((await WisprAuthProvider.load("u1", ORIGIN)).tokens()?.access_token).toBe("fresh");
  });
});

describe("connection flow (fake MCP server)", () => {
  const MEETINGS = [
    { id: "m1", title: "Older consult", started_at: "2026-11-01T10:00:00Z" },
    { id: "m2", title: "Bail hearing prep", started_at: "2026-11-20T10:00:00Z" },
  ];

  beforeEach(() => {
    h.kv.clear();
    h.server.calls = [];
    h.server.connects = [];
    h.server.notFoundOn = null;
    h.server.tools = CLEAN;
    h.server.handler = (name, args) => {
      if (name === "list_meetings") return structured({ meetings: MEETINGS, next_cursor: null });
      if (name === "get_meeting") return json({ id: args.meeting_id, title: "Bail hearing prep", attendees: ["Adv. Sharma", "Ramesh"] });
      if (name === "get_meeting_transcript") {
        const parts: Record<string, unknown> = {
          "": { segments: [{ speaker: "Advocate", start: 4, text: "Bataiye." }], next_cursor: "c2" },
          c2: { segments: [{ speaker: "Client", start: 9, text: "Cheque bounce hua." }], next_cursor: "c3" },
          c3: { segments: [{ speaker: "Advocate", start: 15, text: "Notice bhejte hain." }], next_cursor: null },
        };
        return structured(parts[String(args.cursor ?? "")]);
      }
      return { content: [{ type: "text", text: "unknown tool" }], isError: true };
    };
    delete process.env.WISPR_MCP_URL;
  });

  afterEach(() => {
    delete process.env.WISPR_MCP_URL;
  });

  async function signIn() {
    const r = await wisprConnect("u1", ORIGIN, "https://mcp.wispr.test/mcp");
    expect(r.status).toBe("redirect");
    const state = new URL((r as { url: string }).url).searchParams.get("state")!;
    return wisprFinishAuth("u1", ORIGIN, "good-code", state);
  }

  it("asks for the server URL when none is set", async () => {
    expect(await wisprConnect("u1", ORIGIN)).toMatchObject({ status: "error", code: "no_server_url" });
    expect(await wisprConnect("u1", ORIGIN, "hello")).toMatchObject({ status: "error", code: "bad_server_url" });
    await expect(listMeetings("u1", ORIGIN)).rejects.toMatchObject({ code: "no_server_url" });
  });

  it("redirects to sign in, finishes auth, then lists meetings and reads a paged transcript", async () => {
    const first = await wisprConnect("u1", ORIGIN, "https://mcp.wispr.test/mcp");
    expect(first).toMatchObject({ status: "redirect" });
    const stored = h.kv.get("u1:wispr") as Record<string, unknown>;
    expect(stored).toMatchObject({ serverUrl: "https://mcp.wispr.test/mcp", codeVerifier: "verifier-1", clientInformation: { client_id: "cid-1" } });
    expect((await wisprStatus("u1")).connected).toBe(false);

    expect(await wisprFinishAuth("u1", ORIGIN, "good-code", "wrong-state")).toMatchObject({ status: "error", code: "state_mismatch" });
    const state = new URL((first as { url: string }).url).searchParams.get("state")!;
    const done = await wisprFinishAuth("u1", ORIGIN, "good-code", state);
    expect(done).toEqual({ status: "connected", tools: CLEAN.map((t) => t.name) });

    const after = h.kv.get("u1:wispr") as Record<string, unknown>;
    expect(after.tokens).toMatchObject({ access_token: "at-1", refresh_token: "rt-1" });
    expect(after.codeVerifier).toBeUndefined();
    expect(after.state).toBeUndefined();
    const status = await wisprStatus("u1");
    expect(status).toMatchObject({ connected: true, serverUrl: "https://mcp.wispr.test/mcp", lastError: null });
    expect(status.tools).toContain("get_meeting_transcript");

    const meetings = await listMeetings("u1", ORIGIN);
    expect(meetings.map((m) => m.id)).toEqual(["m2", "m1"]);

    const t = await getTranscript("u1", ORIGIN, "m2");
    expect(t.meeting).toMatchObject({ id: "m2", title: "Bail hearing prep", participants: ["Adv. Sharma", "Ramesh"] });
    expect(t.lines.map((l) => l.text)).toEqual(["Bataiye.", "Cheque bounce hua.", "Notice bhejte hain."]);
    expect(t.portions).toBe(3);
    expect(t.partial).toBeUndefined();
    const tCalls = h.server.calls.filter((c) => c.name === "get_meeting_transcript").map((c) => c.args);
    expect(tCalls).toEqual([{ meeting_id: "m2" }, { meeting_id: "m2", cursor: "c2" }, { meeting_id: "m2", cursor: "c3" }]);
  });

  it("filters a list client-side when the server has no search tool", async () => {
    h.server.tools = CLEAN.filter((t) => t.name !== "search_meetings");
    expect((await signIn()).status).toBe("connected");
    const ms = await listMeetings("u1", ORIGIN, { query: "bail" });
    expect(ms.map((m) => m.id)).toEqual(["m2"]);
  });

  it("rejects a reused or bad sign-in code", async () => {
    const r = await wisprConnect("u1", ORIGIN, "https://mcp.wispr.test/mcp");
    const state = new URL((r as { url: string }).url).searchParams.get("state")!;
    expect(await wisprFinishAuth("u1", ORIGIN, "bad-code", state)).toMatchObject({ status: "error", code: "auth_failed" });
    expect(await wisprFinishAuth("u1", ORIGIN, "good-code", state)).toMatchObject({ status: "error", code: "state_mismatch" });
  });

  it("backs off for a minute after 'Too many requests'", async () => {
    await signIn();
    h.server.handler = () => ({ content: [{ type: "text", text: "Too many requests" }], isError: true });
    await expect(listMeetings("u1", ORIGIN)).rejects.toMatchObject({ code: "rate_limited", status: 429 });
    const calls = h.server.calls.length;
    await expect(listMeetings("u1", ORIGIN)).rejects.toMatchObject({ code: "rate_limited" });
    expect(h.server.calls.length).toBe(calls);
    expect((await wisprStatus("u1")).rateLimitedUntil).not.toBeNull();
  });

  it("returns a partial transcript when rate-limited mid-way", async () => {
    await signIn();
    const base = h.server.handler;
    h.server.handler = (name, args) =>
      name === "get_meeting_transcript" && args.cursor === "c3"
        ? { content: [{ type: "text", text: "Too many requests" }], isError: true }
        : base(name, args);
    const t = await getTranscript("u1", ORIGIN, "m2");
    expect(t.lines).toHaveLength(2);
    expect(t.partial).toBe(true);
    expect(t.warning).toMatch(/minute/);
  });

  it("falls back to SSE when Streamable HTTP answers 404, and remembers it", async () => {
    h.server.notFoundOn = "streamable";
    await signIn();
    expect((h.kv.get("u1:wispr") as Record<string, unknown>).transport).toBe("sse");
    h.server.connects = [];
    await listMeetings("u1", ORIGIN);
    expect(h.server.connects).toEqual(["sse"]);
  });

  it("disconnect keeps the server URL unless asked to forget", async () => {
    await signIn();
    await wisprDisconnect("u1");
    expect(await wisprStatus("u1")).toMatchObject({ connected: false, serverUrl: "https://mcp.wispr.test/mcp", tools: [] });
    await expect(listMeetings("u1", ORIGIN)).rejects.toMatchObject({ code: "not_connected", status: 409 });
    await wisprDisconnect("u1", { forget: true });
    expect((await wisprStatus("u1")).serverUrl).toBeNull();
  });

  it("uses WISPR_MCP_URL when nothing was pasted", async () => {
    process.env.WISPR_MCP_URL = "https://env.wispr.test/mcp";
    const r = await wisprConnect("u1", ORIGIN);
    expect(r.status).toBe("redirect");
    expect((await wisprStatus("u1")).serverUrl).toBe("https://env.wispr.test/mcp");
  });
});
