import { describe, expect, it } from "vitest";
import { parseOffline, type ParseCtx } from "@/lib/commands/offline";
import { GUPTA_IMPORTED } from "@/lib/seed";
import { formalDelayReason } from "@/lib/commands/reason";

const ctx: ParseCtx = {
  asOf: "2026-12-07",
  pending: null,
  facts: GUPTA_IMPORTED,
  cases: [
    { id: "gupta", aliases: ["gupta", "ramesh", "verma"] },
    { id: "rsharma", aliases: ["rakesh", "sharma"] },
    { id: "vsharma", aliases: ["vinod", "sharma"] },
  ],
};

describe("offline command parser", () => {
  it("drafts the complaint and keeps the self-corrected date", () => {
    const i = parseOffline(
      "Iska 138 ka complaint bana do, Lucknow CJM court, notice 12 October… nahi, 14 October ko bheja tha, serve 18 ko hua.",
      ctx,
    );
    expect(i.type).toBe("draft");
    expect(i.doc).toBe("complaint");
    const sent = i.updates.find((u) => u.field === "noticeSentDate");
    expect(sent?.value).toBe("2026-10-14");
    expect(sent?.previous).toBe("2026-10-12");
    expect(i.updates.find((u) => u.field === "noticeServedDate")?.value).toBe("2026-10-18");
    expect(i.updates.find((u) => u.field === "court")?.value).toBe("मुख्य न्यायिक मजिस्ट्रेट, लखनऊ");
  });

  it("changes the amount", () => {
    const i = parseOffline("Para 3 mein amount 3 lakh 75 hazaar karo", ctx);
    expect(i.type).toBe("set_fields");
    expect(i.updates[0]).toMatchObject({ field: "amount", value: "375000" });
  });

  it("adds a hearing in the future", () => {
    const i = parseOffline("Gupta case, agli tareekh 14 January, gawahi.", ctx);
    expect(i.type).toBe("add_hearing");
    expect(i.date).toBe("2027-01-14");
    expect(i.purpose).toBe("Evidence");
    expect(i.caseRef).toBe("gupta");
  });

  it("answers yes / no", () => {
    expect(parseOffline("haan", ctx).type).toBe("confirm");
    expect(parseOffline("haan sahi hai", ctx).type).toBe("confirm");
    expect(parseOffline("nahi", ctx).type).toBe("deny");
    expect(parseOffline("हाँ", ctx).type).toBe("confirm");
  });

  it("takes the delay reason when asked", () => {
    const i = parseOffline("Client 25 November se 5 December tak hospital mein tha", { ...ctx, pending: { kind: "delay_reason" } });
    expect(i.type).toBe("delay_reason");
    expect(i.reasonHi).toContain("25.11.2026");
    expect(i.reasonHi).toContain("05.12.2026");
    expect(i.reasonHi).toContain("अस्पताल");
  });

  it("noise and fragments are not guessed", () => {
    expect(parseOffline("haan woh", ctx).type).toBe("confirm");
    expect(parseOffline("hmm", ctx).unknownReason).toBe("too_short");
    expect(parseOffline("aaj mausam bahut accha hai yaar", ctx).type).toBe("unknown");
  });

  it("print", () => {
    expect(parseOffline("Print karo", ctx).type).toBe("export");
  });

  it("refuses to add an off-list section", () => {
    const i = parseOffline("420 IPC bhi laga do", ctx);
    expect(i.type).toBe("add_section");
    expect(i.section).toBe("420");
    expect(i.act).toBe("ipc");
  });

  it("asks for the last date", () => {
    expect(parseOffline("aakhri tareekh kya thi?", ctx).topic).toBe("last_date");
  });

  it("a full draft command is not swallowed by a pending date question", () => {
    const i = parseOffline(
      "Iska 138 ka complaint bana do, Lucknow CJM court, notice 12 October… nahi, 14 October ko bheja tha, serve 18 ko hua.",
      { ...ctx, pending: { kind: "field", field: "noticeServedDate" } },
    );
    expect(i.type).toBe("draft");
    expect(i.updates.find((u) => u.field === "noticeServedDate")?.value).toBe("2026-10-18");
  });

  it("a new command is not swallowed by a pending delay-reason question", () => {
    const i = parseOffline("Is case ka legal notice bana do", { ...ctx, pending: { kind: "delay_reason" } });
    expect(i.type).toBe("draft");
    expect(i.doc).toBe("notice");
  });

  it("pending field question takes a bare date", () => {
    const i = parseOffline("18 October ko serve hua", { ...ctx, pending: { kind: "field", field: "noticeServedDate" } });
    expect(i.updates[0]).toMatchObject({ field: "noticeServedDate", value: "2026-10-18" });
  });
});

describe("Wispr Flow in Hindi mode (Devanagari output)", () => {
  it("draft command", () => {
    const i = parseOffline(
      "इसका 138 का कंप्लेंट बना दो, लखनऊ सीजेएम कोर्ट, नोटिस 12 अक्टूबर… नहीं, 14 अक्टूबर को भेजा था, 18 को सर्व हुआ।",
      { ...ctx, pending: { kind: "field", field: "noticeServedDate" } },
    );
    expect(i.type).toBe("draft");
    expect(i.updates.find((u) => u.field === "noticeSentDate")).toMatchObject({ value: "2026-10-14", previous: "2026-10-12" });
    expect(i.updates.find((u) => u.field === "noticeServedDate")?.value).toBe("2026-10-18");
    expect(i.updates.find((u) => u.field === "court")?.value).toBe("मुख्य न्यायिक मजिस्ट्रेट, लखनऊ");
  });
  it("amount, hearing, print", () => {
    expect(parseOffline("अमाउंट 3 लाख 75 हज़ार करो", ctx).updates[0]).toMatchObject({ field: "amount", value: "375000" });
    const h = parseOffline("गुप्ता केस, अगली तारीख 14 जनवरी, गवाही", ctx);
    expect(h).toMatchObject({ type: "add_hearing", date: "2027-01-14", purpose: "Evidence", caseRef: "गुप्ता" });
    expect(parseOffline("प्रिंट करो", ctx).type).toBe("export");
  });
  it("delay reason", () => {
    const i = parseOffline("क्लाइंट 25 नवंबर से 5 दिसंबर तक अस्पताल में था", { ...ctx, pending: { kind: "delay_reason" } });
    expect(i.reasonHi).toContain("25.11.2026");
    expect(i.reasonHi).toContain("अस्पताल");
  });
});

describe("delay reason in formal Hindi", () => {
  it("hospital", () => {
    expect(formalDelayReason("Client 25 November se 5 December tak hospital mein tha", "2026-12-07")).toBe(
      "परिवादी दिनांक 25.11.2026 से 05.12.2026 तक गंभीर अस्वस्थता के कारण अस्पताल में भर्ती रहा, जिस कारण वह परिवाद हेतु आवश्यक निर्देश एवं अभिलेख समय पर उपलब्ध नहीं करा सका",
    );
  });
});
