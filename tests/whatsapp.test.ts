import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_API_VERSION,
  describeError,
  downloadMedia,
  extForMime,
  isMp3,
  isOggOpus,
  isWindowClosed,
  markRead,
  normalizePhone,
  opusChannels,
  parseWebhook,
  sendAudio,
  sendDocument,
  sendTemplate,
  sendText,
  uploadMedia,
  verifySignature,
  verifyWebhook,
  waConfig,
  whatsappConfigured,
} from "@/lib/whatsapp/cloud";

const PHONE_ID = "106540352242922";
const TOKEN = "EAAJBtest";
const MSG_URL = `https://graph.facebook.com/v27.0/${PHONE_ID}/messages`;
const MEDIA_URL = `https://graph.facebook.com/v27.0/${PHONE_ID}/media`;

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const sentOk = (wamid = "wamid.HBgLOTE5ODM5MDQxMjA3FQIAERgSMDA=") =>
  jsonRes({
    messaging_product: "whatsapp",
    contacts: [{ input: "+919839041207", wa_id: "919839041207" }],
    messages: [{ id: wamid }],
  });

let fetchMock: ReturnType<typeof vi.fn>;

function queue(...responses: (Response | Error)[]) {
  for (const r of responses) {
    if (r instanceof Error) fetchMock.mockRejectedValueOnce(r);
    else fetchMock.mockResolvedValueOnce(r);
  }
}

function call(i = 0): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls[i] as [string, RequestInit];
  return { url, init };
}

const bodyOf = (i = 0) => JSON.parse(call(i).init.body as string);

beforeEach(() => {
  vi.stubEnv("WHATSAPP_TOKEN", TOKEN);
  vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", PHONE_ID);
  vi.stubEnv("WHATSAPP_API_VERSION", "");
  vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "munshi-verify");
  vi.stubEnv("WHATSAPP_APP_SECRET", "");
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/* ------------------------------------------------------------------ synthetic audio headers */

/** First Ogg page carrying an OpusHead packet (27-byte page header + 1 lacing byte + 19-byte packet). */
function oggOpusHeader(channels = 1) {
  const head = [
    ..."OpusHead".split("").map((c) => c.charCodeAt(0)),
    1, // version
    channels,
    0x38, 0x01, // pre-skip 312
    0x80, 0xbb, 0x00, 0x00, // 48000 Hz
    0x00, 0x00, // output gain
    0x00, // mapping family
  ];
  const page = [
    ..."OggS".split("").map((c) => c.charCodeAt(0)),
    0, // stream structure version
    0x02, // beginning of stream
    0, 0, 0, 0, 0, 0, 0, 0, // granule position
    0x01, 0x00, 0x00, 0x00, // serial
    0, 0, 0, 0, // page sequence
    0, 0, 0, 0, // checksum (not checked)
    1, // segment count
    head.length,
  ];
  return new Uint8Array([...page, ...head]);
}

function oggVorbisHeader() {
  const u = oggOpusHeader();
  const vorbis = [0x01, ..."vorbis".split("").map((c) => c.charCodeAt(0)), 0, 0];
  u.set(vorbis, 28);
  return u;
}

/* ------------------------------------------------------------------ config */

describe("config", () => {
  it("defaults to the current Graph API version and normalises the env value", () => {
    expect(DEFAULT_API_VERSION).toBe("v27.0");
    expect(waConfig().apiVersion).toBe("v27.0");
    vi.stubEnv("WHATSAPP_API_VERSION", "26.0");
    expect(waConfig().apiVersion).toBe("v26.0");
    vi.stubEnv("WHATSAPP_API_VERSION", "v25");
    expect(waConfig().apiVersion).toBe("v25.0");
    vi.stubEnv("WHATSAPP_API_VERSION", "latest");
    expect(waConfig().apiVersion).toBe("v27.0");
  });

  it("needs both the token and the phone number id", () => {
    expect(whatsappConfigured()).toBe(true);
    vi.stubEnv("WHATSAPP_TOKEN", "");
    expect(whatsappConfigured()).toBe(false);
    vi.stubEnv("WHATSAPP_TOKEN", TOKEN);
    vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "  ");
    expect(whatsappConfigured()).toBe(false);
  });

  it("refuses to send when not configured, without calling the network", async () => {
    vi.stubEnv("WHATSAPP_TOKEN", "");
    const r = await sendText("9839041207", "hello");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.hint).toMatch(/WHATSAPP_TOKEN/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ phone numbers */

describe("normalizePhone", () => {
  it.each([
    ["+91 98390 41207", "919839041207"],
    ["09839041207", "919839041207"],
    ["9839041207", "919839041207"],
    ["919839041207", "919839041207"],
    ["+91-98390-41207", "919839041207"],
    ["0091 98390 41207", "919839041207"],
    ["(098390) 41207", "919839041207"],
    ["९८३९० ४१२०७", "919839041207"],
    ["+1 (650) 555-1234", "16505551234"],
    ["16505551234", "16505551234"],
  ])("%s → %s", (input, out) => {
    expect(normalizePhone(input)).toBe(out);
  });

  it.each(["", "   ", "abc", "12345", "1234567890", "98390 4120", "+91 12345 6789", "+91 98390 41207 ext 5", "+0 1234 5678", "phone: 9839041207"])(
    "rejects %j",
    (input) => {
      expect(normalizePhone(input)).toBeNull();
    },
  );

  it("uses another default country when asked", () => {
    expect(normalizePhone("07911 123456", "44")).toBe("447911123456");
    expect(normalizePhone("447911123456", "44")).toBe("447911123456");
  });

  it("rejects a bad number before calling WhatsApp", async () => {
    const r = await sendText("12345", "hello");
    expect(r.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ sending */

describe("send payloads", () => {
  it("sendText posts a text message in E.164 with preview_url", async () => {
    queue(sentOk());
    const r = await sendText("98390 41207", "Gupta case: next date 14 January 2027.");
    expect(r).toEqual({ ok: true, messageId: "wamid.HBgLOTE5ODM5MDQxMjA3FQIAERgSMDA=", waId: "919839041207" });
    const { url, init } = call();
    expect(url).toBe(MSG_URL);
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" });
    expect(bodyOf()).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "+919839041207",
      type: "text",
      text: { preview_url: false, body: "Gupta case: next date 14 January 2027." },
    });
  });

  it("sendText supports link previews and quote-replies", async () => {
    queue(sentOk());
    await sendText("+919839041207", "See https://ecourts.gov.in", { previewUrl: true, replyTo: "wamid.IN" });
    expect(bodyOf()).toMatchObject({
      text: { preview_url: true, body: "See https://ecourts.gov.in" },
      context: { message_id: "wamid.IN" },
    });
  });

  it("sendText rejects empty or over-long bodies locally", async () => {
    expect((await sendText("9839041207", "  ")).ok).toBe(false);
    const long = await sendText("9839041207", "x".repeat(4097));
    expect(long.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sendAudio sends a voice note with voice: true", async () => {
    queue(sentOk(), sentOk());
    await sendAudio("9839041207", "1013859600285441", { voice: true });
    expect(bodyOf(0)).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "+919839041207",
      type: "audio",
      audio: { id: "1013859600285441", voice: true },
    });
    await sendAudio("9839041207", "1013859600285441");
    expect(bodyOf(1).audio).toEqual({ id: "1013859600285441" });
  });

  it("sendDocument sends id, filename and caption", async () => {
    queue(sentOk(), sentOk());
    await sendDocument("9839041207", "2238471095612330", "Gupta_138_complaint.docx", "Draft complaint for review");
    expect(bodyOf(0)).toMatchObject({
      type: "document",
      document: { id: "2238471095612330", filename: "Gupta_138_complaint.docx", caption: "Draft complaint for review" },
    });
    await sendDocument("9839041207", "2238471095612330", "notice.pdf");
    expect(bodyOf(1).document).toEqual({ id: "2238471095612330", filename: "notice.pdf" });
  });

  it("sendTemplate sends positional body parameters", async () => {
    queue(sentOk());
    await sendTemplate("9839041207", "hearing_update", "hi", ["Ramesh Gupta", "14 January 2027"]);
    expect(bodyOf()).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "+919839041207",
      type: "template",
      template: {
        name: "hearing_update",
        language: { code: "hi" },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: "Ramesh Gupta" },
              { type: "text", text: "14 January 2027" },
            ],
          },
        ],
      },
    });
  });

  it("sendTemplate supports named parameters, no parameters, and cleans line breaks", async () => {
    queue(sentOk(), sentOk(), sentOk());
    await sendTemplate("9839041207", "hearing_update", "en", { client_name: "Ramesh", next_date: "14 Jan" });
    expect(bodyOf(0).template.components[0].parameters).toEqual([
      { type: "text", parameter_name: "client_name", text: "Ramesh" },
      { type: "text", parameter_name: "next_date", text: "14 Jan" },
    ]);
    await sendTemplate("9839041207", "hello_world", "en_US");
    expect(bodyOf(1).template).toEqual({ name: "hello_world", language: { code: "en_US" } });
    await sendTemplate("9839041207", "hearing_update", "hi", ["line one\nline two\t", "a      b"]);
    expect(bodyOf(2).template.components[0].parameters.map((p: { text: string }) => p.text)).toEqual(["line one line two", "a   b"]);
  });

  it("sendTemplate rejects an empty value locally", async () => {
    const r = await sendTemplate("9839041207", "hearing_update", "hi", ["Ramesh", " "]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain("{{2}}");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("markRead marks a message read, optionally with a typing indicator", async () => {
    queue(jsonRes({ success: true }), jsonRes({ success: true }));
    expect(await markRead("wamid.ABC")).toEqual({ ok: true });
    expect(call().url).toBe(MSG_URL);
    expect(bodyOf(0)).toEqual({ messaging_product: "whatsapp", status: "read", message_id: "wamid.ABC" });
    await markRead("wamid.ABC", { typing: true });
    expect(bodyOf(1)).toEqual({
      messaging_product: "whatsapp",
      status: "read",
      message_id: "wamid.ABC",
      typing_indicator: { type: "text" },
    });
  });

  it("honours WHATSAPP_API_VERSION in the URL", async () => {
    vi.stubEnv("WHATSAPP_API_VERSION", "v26.0");
    queue(sentOk());
    await sendText("9839041207", "hi");
    expect(call().url).toBe(`https://graph.facebook.com/v26.0/${PHONE_ID}/messages`);
  });
});

/* ------------------------------------------------------------------ media */

describe("media", () => {
  it("uploadMedia posts multipart with messaging_product, type and file", async () => {
    queue(jsonRes({ id: "1037543291543636" }));
    const r = await uploadMedia(oggOpusHeader(), "audio/ogg; codecs=opus", "update.ogg");
    expect(r).toEqual({ ok: true, id: "1037543291543636" });
    const { url, init } = call();
    expect(url).toBe(MEDIA_URL);
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ Authorization: `Bearer ${TOKEN}` });
    const form = init.body as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect(form.get("messaging_product")).toBe("whatsapp");
    expect(form.get("type")).toBe("audio/ogg");
    const file = form.get("file") as File;
    expect(file.name).toBe("update.ogg");
    expect(file.type).toBe("audio/ogg");
    expect(file.size).toBe(oggOpusHeader().byteLength);
  });

  it("uploadMedia accepts a DOCX given as an ArrayBuffer or a pooled Buffer", async () => {
    queue(jsonRes({ id: "1" }), jsonRes({ id: "2" }));
    const docx = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    expect((await uploadMedia(new Uint8Array([0x50, 0x4b, 3, 4]).buffer, docx, "a.docx")).ok).toBe(true);
    const pooled = Buffer.from("UEsDBA==", "base64");
    expect((await uploadMedia(pooled, docx, "b.docx")).ok).toBe(true);
    const file = (call(1).init.body as FormData).get("file") as File;
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(new Uint8Array([0x50, 0x4b, 3, 4]));
  });

  it("uploadMedia rejects files WhatsApp would refuse, before uploading", async () => {
    const notOpus = await uploadMedia(oggVorbisHeader(), "audio/ogg", "x.ogg");
    expect(notOpus.ok).toBe(false);
    if (!notOpus.ok) expect(notOpus.hint).toMatch(/Opus/);
    const stereo = await uploadMedia(oggOpusHeader(2), "audio/ogg", "x.ogg");
    expect(stereo.ok).toBe(false);
    if (!stereo.ok) expect(stereo.message).toMatch(/mono/);
    expect((await uploadMedia(new Uint8Array([1]), "audio/wav", "x.wav")).ok).toBe(false);
    expect((await uploadMedia(new Uint8Array(0), "application/pdf", "x.pdf")).ok).toBe(false);
    expect((await uploadMedia(new Uint8Array(5 * 1024 * 1024 + 1), "image/png", "x.png")).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("downloadMedia resolves the URL, then fetches it with the bearer token", async () => {
    const audio = oggOpusHeader();
    const lookaside = "https://lookaside.fbsbx.com/whatsapp_business/attachments/?mid=1908647269898587&ext=1&hash=abc";
    queue(
      jsonRes({
        messaging_product: "whatsapp",
        url: lookaside,
        mime_type: "audio/ogg; codecs=opus",
        sha256: "wvqXMe6n7n1W0zphvLPoLj+s/NtKqmr3zZ7YzTP7xFI=",
        file_size: String(audio.byteLength),
        id: "1908647269898587",
      }),
      new Response(audio, { status: 200, headers: { "Content-Type": "audio/ogg" } }),
    );
    const r = await downloadMedia("1908647269898587");
    expect(call(0).url).toBe("https://graph.facebook.com/v27.0/1908647269898587");
    expect(call(0).init.method).toBe("GET");
    expect(call(0).init.headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(call(1).url).toBe(lookaside);
    expect(call(1).init.headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.mime).toBe("audio/ogg; codecs=opus");
      expect(r.bytes).toEqual(audio);
      expect(isOggOpus(r.bytes)).toBe(true);
      expect(extForMime(r.mime)).toBe("ogg");
    }
  });

  it("downloadMedia explains an expired link", async () => {
    queue(jsonRes({ url: "https://lookaside.fbsbx.com/x", mime_type: "audio/ogg" }), new Response("", { status: 404 }));
    const r = await downloadMedia("123");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.hint).toMatch(/5 minutes/);
  });

  it("downloadMedia refuses an HTML page served instead of the file", async () => {
    queue(
      jsonRes({ url: "https://lookaside.fbsbx.com/x", mime_type: "audio/ogg" }),
      new Response("<html>Unsupported browser</html>", { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }),
    );
    expect((await downloadMedia("123")).ok).toBe(false);
  });
});

/* ------------------------------------------------------------------ errors */

describe("errors", () => {
  const graphError = (code: number, message: string, details?: string, status = 400) =>
    jsonRes(
      {
        error: {
          message,
          type: "OAuthException",
          code,
          error_data: { messaging_product: "whatsapp", details },
          fbtrace_id: "AbCdEf",
        },
      },
      status,
    );

  it("maps 131047 (window closed) to the 24-hour hint", async () => {
    queue(graphError(131047, "(#131047) Re-engagement message", "More than 24 hours have passed since the recipient last replied to the sender number."));
    const r = await sendText("9839041207", "Next date 14 January");
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.code).toBe(131047);
    expect(r.status).toBe(400);
    expect(r.message).toBe("(#131047) Re-engagement message");
    expect(r.hint).toMatch(/24 hours/);
    expect(r.hint).toMatch(/template/);
    expect(r.details).toMatch(/24 hours/);
    expect(isWindowClosed(r.code)).toBe(true);
  });

  it("maps 190 (token) and a bare 401 to the token hint", async () => {
    queue(graphError(190, "Error validating access token: Session has expired", undefined, 401), new Response("Unauthorized", { status: 401 }));
    const a = await sendText("9839041207", "x");
    const b = await sendText("9839041207", "x");
    for (const r of [a, b]) {
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.code).toBe(190);
        expect(r.hint).toMatch(/access token/);
      }
    }
  });

  it("maps 131030 to the test-number allow-list hint", async () => {
    queue(graphError(131030, "(#131030) Recipient phone number not in allowed list"));
    const r = await sendText("9839041207", "x");
    if (r.ok) throw new Error("expected failure");
    expect(r.hint).toMatch(/API Setup/);
    expect(r.hint).toMatch(/5 numbers/);
  });

  it("reports network failures without throwing", async () => {
    queue(new TypeError("fetch failed"));
    const r = await sendText("9839041207", "x");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.code).toBeUndefined();
      expect(r.message).toMatch(/Could not reach WhatsApp/);
    }
  });

  it("describeError covers the common codes and falls back sensibly", () => {
    const fallback = describeError(999999).hint;
    for (const code of [100, 131026, 131053, 131056, 132000, 132001, 368, 131031]) {
      const d = describeError(code);
      expect(d.message.length).toBeGreaterThan(0);
      expect(d.hint).not.toBe(fallback);
    }
    expect(describeError(131056).hint).toMatch(/wait/i);
    expect(describeError(132001).hint).toMatch(/language/);
    expect(describeError(250).hint).toMatch(/permissions/);
    expect(describeError(999999, "Weird").message).toBe("Weird");
    expect(describeError(999999).hint).toMatch(/^WhatsApp rejected the request/);
    expect(describeError().message).toBe("WhatsApp request failed");
  });
});

/* ------------------------------------------------------------------ webhook */

describe("verifyWebhook", () => {
  const q = (o: Record<string, string>) => new URLSearchParams(o);

  it("echoes the challenge for the right token", () => {
    expect(verifyWebhook(q({ "hub.mode": "subscribe", "hub.verify_token": "munshi-verify", "hub.challenge": "1158201444" }))).toEqual({
      ok: true,
      challenge: "1158201444",
    });
  });

  it("rejects a wrong token, wrong mode, missing challenge or unset token", () => {
    expect(verifyWebhook(q({ "hub.mode": "subscribe", "hub.verify_token": "nope", "hub.challenge": "1" })).ok).toBe(false);
    expect(verifyWebhook(q({ "hub.mode": "unsubscribe", "hub.verify_token": "munshi-verify", "hub.challenge": "1" })).ok).toBe(false);
    expect(verifyWebhook(q({ "hub.mode": "subscribe", "hub.verify_token": "munshi-verify" })).ok).toBe(false);
    vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "");
    expect(verifyWebhook(q({ "hub.mode": "subscribe", "hub.verify_token": "", "hub.challenge": "1" })).ok).toBe(false);
  });
});

describe("verifySignature", () => {
  const SECRET = "munshi_app_secret";
  const BODY = '{"object":"whatsapp_business_account","entry":[]}';
  // openssl dgst -sha256 -hmac munshi_app_secret
  const SIG = "sha256=b2f6144b1b6491b967296de49fddc0657daec2f2881403dab7b8ca586ab91632";

  it("accepts a known HMAC and rejects tampering", () => {
    expect(verifySignature(BODY, SIG, SECRET)).toBe(true);
    expect(verifySignature(BODY, SIG.toUpperCase().replace("SHA256=", "sha256="), SECRET)).toBe(true);
    expect(verifySignature(new TextEncoder().encode(BODY), SIG, SECRET)).toBe(true);
    expect(verifySignature(BODY + " ", SIG, SECRET)).toBe(false);
    expect(verifySignature(BODY, SIG, "other_secret")).toBe(false);
    expect(verifySignature(BODY, null, SECRET)).toBe(false);
    expect(verifySignature(BODY, "sha1=abc", SECRET)).toBe(false);
    expect(verifySignature(BODY, "sha256=zz", SECRET)).toBe(false);
  });

  it("signs the raw (escaped-unicode) body, not a re-serialised one", () => {
    // Meta sends non-ASCII text as \uXXXX escapes and signs exactly those bytes.
    const raw = '{"text":{"body":"\\u0917\\u0941\\u092a\\u094d\\u0924\\u093e"}}';
    const sig = "sha256=2acc4c1775a349bf4988e9cd50eae50ffd787209078403ca1cf4d2fb5aa1a6da";
    expect(verifySignature(raw, sig, SECRET)).toBe(true);
    const reserialised = JSON.stringify(JSON.parse(raw));
    expect(reserialised).toBe('{"text":{"body":"गुप्ता"}}');
    expect(verifySignature(reserialised, sig, SECRET)).toBe(false);
    // UTF-8 bodies are hashed as UTF-8 bytes.
    expect(verifySignature(reserialised, "sha256=08286340d5d63a6497adb5ca7e46e1bbafc3c0f98d5ef73e78b4736bb93fd699", SECRET)).toBe(true);
  });

  it("reads the secret from the env, and passes everything when none is set", () => {
    expect(verifySignature(BODY, null)).toBe(true);
    vi.stubEnv("WHATSAPP_APP_SECRET", SECRET);
    expect(verifySignature(BODY, SIG)).toBe(true);
    expect(verifySignature(BODY, null)).toBe(false);
  });
});

/* ------------------------------------------------------------------ parseWebhook */

const envelope = (value: Record<string, unknown>, field = "messages") => ({
  object: "whatsapp_business_account",
  entry: [
    {
      id: "102290129340398",
      changes: [
        {
          value: {
            messaging_product: "whatsapp",
            metadata: { display_phone_number: "15550783881", phone_number_id: PHONE_ID },
            ...value,
          },
          field,
        },
      ],
    },
  ],
});

const TEXT_WEBHOOK = envelope({
  contacts: [{ profile: { name: "Adv. Sharma" }, wa_id: "919839041207", user_id: "IN.13491208655302741918" }],
  messages: [
    {
      from: "919839041207",
      from_user_id: "IN.13491208655302741918",
      id: "wamid.HBgMOTE5ODM5MDQxMjA3FQIAEhgUM0E0QTY1OTlBRUUwMzgxMDE0NEYA",
      timestamp: "1764410000",
      type: "text",
      text: { body: "Gupta case, agli tareekh 14 January" },
    },
  ],
});

const VOICE_WEBHOOK = envelope({
  contacts: [{ profile: { name: "Adv. Sharma" }, wa_id: "919839041207" }],
  messages: [
    {
      from: "919839041207",
      id: "wamid.HBgMOTE5ODM5MDQxMjA3FQIAEhgUM0E0QTY1OTlBRUUwMzgxMDE0NUEA",
      timestamp: "1764410042",
      type: "audio",
      audio: {
        mime_type: "audio/ogg; codecs=opus",
        sha256: "wvqXMe6n7n1W0zphvLPoLj+s/NtKqmr3zZ7YzTP7xFI=",
        id: "1908647269898587",
        url: "https://lookaside.fbsbx.com/whatsapp_business/attachments/?mid=1908647269898587",
        voice: true,
      },
    },
  ],
});

const STATUS_WEBHOOK = envelope({
  statuses: [
    {
      id: "wamid.SENT1",
      status: "delivered",
      timestamp: "1764410100",
      recipient_id: "919876543210",
      recipient_user_id: "IN.555",
      pricing: { billable: true, pricing_model: "PMP", type: "regular", category: "utility" },
    },
    {
      id: "wamid.SENT2",
      status: "failed",
      timestamp: "1764410101",
      recipient_id: "919876543210",
      errors: [
        {
          code: 131047,
          title: "Re-engagement message",
          message: "Re-engagement message",
          error_data: { details: "Message failed to send because more than 24 hours have passed since the customer last replied to this number." },
          href: "https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes/",
        },
      ],
    },
  ],
});

describe("parseWebhook", () => {
  it("parses a text message with the sender's name", () => {
    const { messages, statuses } = parseWebhook(TEXT_WEBHOOK);
    expect(statuses).toEqual([]);
    expect(messages).toEqual([
      {
        id: "wamid.HBgMOTE5ODM5MDQxMjA3FQIAEhgUM0E0QTY1OTlBRUUwMzgxMDE0NEYA",
        from: "919839041207",
        userId: "IN.13491208655302741918",
        name: "Adv. Sharma",
        timestamp: 1764410000,
        kind: "text",
        type: "text",
        text: "Gupta case, agli tareekh 14 January",
        phoneNumberId: PHONE_ID,
      },
    ]);
  });

  it("parses a voice note", () => {
    const [m] = parseWebhook(VOICE_WEBHOOK).messages;
    expect(m).toMatchObject({
      kind: "audio",
      from: "919839041207",
      name: "Adv. Sharma",
      mediaId: "1908647269898587",
      mime: "audio/ogg; codecs=opus",
      voice: true,
      timestamp: 1764410042,
    });
    expect(m.text).toBeUndefined();
  });

  it("parses delivered and failed statuses, with a hint for the failure", () => {
    const { messages, statuses } = parseWebhook(STATUS_WEBHOOK);
    expect(messages).toEqual([]);
    expect(statuses[0]).toEqual({ id: "wamid.SENT1", status: "delivered", timestamp: 1764410100, recipient: "919876543210", phoneNumberId: PHONE_ID });
    expect(statuses[1]).toMatchObject({ id: "wamid.SENT2", status: "failed", error: { code: 131047, title: "Re-engagement message" } });
    expect(statuses[1].error?.hint).toMatch(/24 hours/);
    expect(statuses[1].error?.details).toMatch(/24 hours/);
  });

  it("handles documents, images, buttons, interactive replies, reactions and unknown types", () => {
    const body = envelope({
      contacts: [{ profile: { name: "Ramesh" }, wa_id: "919876543210" }],
      messages: [
        { from: "919876543210", id: "w1", timestamp: "1", type: "document", document: { id: "d1", mime_type: "application/pdf", filename: "order.pdf", caption: "Court order" } },
        { from: "919876543210", id: "w2", timestamp: "2", type: "image", image: { id: "i1", mime_type: "image/jpeg", caption: "Cheque photo" } },
        { from: "919876543210", id: "w3", timestamp: "3", type: "button", button: { payload: "CONFIRM", text: "Haan" }, context: { from: "15550783881", id: "wamid.TPL" } },
        { from: "919876543210", id: "w4", timestamp: "4", type: "interactive", interactive: { type: "button_reply", button_reply: { id: "send_client", title: "Send" } } },
        { from: "919876543210", id: "w5", timestamp: "5", type: "reaction", reaction: { message_id: "wamid.OUT", emoji: "👍" } },
        { from: "919876543210", id: "w6", timestamp: "6", type: "location", location: { latitude: 26.8, longitude: 80.9 } },
        { from: "919876543210", id: "w7", timestamp: "7", type: "audio", audio: { id: "a1", mime_type: "audio/mpeg", voice: false } },
      ],
    });
    const m = parseWebhook(body).messages;
    expect(m.map((x) => x.kind)).toEqual(["document", "image", "button", "button", "other", "other", "audio"]);
    expect(m[0]).toMatchObject({ mediaId: "d1", mime: "application/pdf", filename: "order.pdf", text: "Court order", name: "Ramesh" });
    expect(m[1]).toMatchObject({ mediaId: "i1", text: "Cheque photo" });
    expect(m[2]).toMatchObject({ text: "Haan", payload: "CONFIRM", replyTo: "wamid.TPL" });
    expect(m[3]).toMatchObject({ text: "Send", payload: "send_client", type: "interactive" });
    expect(m[4]).toMatchObject({ type: "reaction", emoji: "👍", replyTo: "wamid.OUT" });
    expect(m[4].text).toBeUndefined();
    expect(m[5].type).toBe("location");
    expect(m[6]).toMatchObject({ voice: false, mime: "audio/mpeg" });
  });

  it("falls back to the business-scoped id when the phone number is hidden", () => {
    const body = envelope({
      contacts: [{ profile: { name: "Pablo", username: "pablo" }, user_id: "IN.777" }],
      messages: [{ from_user_id: "IN.777", id: "w1", timestamp: "1", type: "text", text: { body: "hi" } }],
    });
    expect(parseWebhook(body).messages[0]).toMatchObject({ from: "IN.777", userId: "IN.777", name: "Pablo" });
  });

  it("ignores other webhook fields and junk input without throwing", () => {
    expect(parseWebhook(envelope({ messages: [{ id: "x", from: "1", type: "text" }] }, "message_template_status_update")).messages).toEqual([]);
    expect(parseWebhook({ object: "page", entry: [] })).toEqual({ messages: [], statuses: [] });
    for (const junk of [null, undefined, "x", 42, [], {}, { entry: "nope" }, { entry: [{ changes: [null] }] }]) {
      expect(parseWebhook(junk)).toEqual({ messages: [], statuses: [] });
    }
  });
});

/* ------------------------------------------------------------------ audio sniffing */

describe("audio sniffing", () => {
  it("recognises an Ogg/Opus header and its channel count", () => {
    expect(isOggOpus(oggOpusHeader())).toBe(true);
    expect(opusChannels(oggOpusHeader())).toBe(1);
    expect(opusChannels(oggOpusHeader(2))).toBe(2);
  });

  it("rejects Ogg/Vorbis, MP3, truncated and random bytes", () => {
    expect(isOggOpus(oggVorbisHeader())).toBe(false);
    expect(isOggOpus(oggOpusHeader().slice(0, 20))).toBe(false);
    expect(isOggOpus(new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]))).toBe(false);
    expect(isOggOpus(new Uint8Array(64))).toBe(false);
    const late = new Uint8Array(300);
    late.set(oggOpusHeader().slice(0, 4));
    late.set(new TextEncoder().encode("OpusHead"), 200);
    expect(isOggOpus(late)).toBe(false);
    expect(opusChannels(new Uint8Array(64))).toBeNull();
  });

  it("recognises MP3 by ID3 tag or Layer III frame sync", () => {
    expect(isMp3(new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00]))).toBe(true);
    expect(isMp3(new Uint8Array([0xff, 0xfb, 0x90, 0x64]))).toBe(true); // MPEG-1 Layer III 128 kbps 44.1 kHz
    expect(isMp3(new Uint8Array([0xff, 0xf3, 0x84, 0xc4]))).toBe(true); // MPEG-2 Layer III
    expect(isMp3(new Uint8Array([0xff, 0xf1, 0x50, 0x80]))).toBe(false); // AAC ADTS
    expect(isMp3(oggOpusHeader())).toBe(false);
    expect(isMp3(new Uint8Array([0xff]))).toBe(false);
  });
});
