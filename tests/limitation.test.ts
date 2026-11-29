import { describe, expect, it } from "vitest";
import { computeLimitation, nextWorkingDay } from "@/lib/law/limitation";
import { addMonths } from "@/lib/law/dates";

const demo = {
  chequeDate: "2026-09-10",
  presentedDate: "2026-10-02",
  memoDate: "2026-10-05",
  memoReceivedDate: "2026-10-07",
  noticeSentDate: "2026-10-14",
  noticeServedDate: "2026-10-18",
};

describe("Section 138 / 142 limitation", () => {
  it("demo case: payment window, cause of action and last date", () => {
    const r = computeLimitation({ ...demo, asOf: "2026-11-20" });
    expect(r.paymentEnds).toBe("2026-11-02");
    expect(r.causeOfAction).toBe("2026-11-03");
    expect(r.lastDate).toBe("2026-12-03");
    expect(r.effectiveLastDate).toBe("2026-12-03");
    expect(r.verdict.state).toBe("on_time");
    expect(r.verdict.days).toBe(13);
  });

  it("filing on 7 Dec 2026 is late by 4 days", () => {
    const r = computeLimitation({ ...demo, asOf: "2026-12-07" });
    expect(r.verdict.state).toBe("late");
    expect(r.verdict.days).toBe(4);
  });

  it("filing on the last date itself is in time", () => {
    const r = computeLimitation({ ...demo, asOf: "2026-12-03" });
    expect(r.verdict.state).toBe("on_time");
    expect(r.verdict.days).toBe(0);
  });

  it("filing before the cause of action is premature", () => {
    const r = computeLimitation({ ...demo, asOf: "2026-10-30" });
    expect(r.verdict.state).toBe("premature");
    expect(r.verdict.days).toBe(4);
  });

  it("notice within 30 days of receiving the memo passes", () => {
    const r = computeLimitation({ ...demo, asOf: "2026-12-01" });
    expect(r.noticeDeadline).toBe("2026-11-06");
    expect(r.checks.find((c) => c.id === "notice")?.status).toBe("ok");
  });

  it("late notice blocks the complaint", () => {
    const r = computeLimitation({ ...demo, noticeSentDate: "2026-11-09", noticeServedDate: "2026-11-12", asOf: "2026-12-01" });
    expect(r.checks.find((c) => c.id === "notice")?.status).toBe("fail");
    expect(r.verdict.state).toBe("blocked");
  });

  it("cheque presented after three months is not maintainable", () => {
    const r = computeLimitation({ ...demo, chequeDate: "2026-06-15", asOf: "2026-12-01" });
    expect(r.validThrough).toBe("2026-09-14");
    expect(r.checks.find((c) => c.id === "validity")?.status).toBe("fail");
    expect(r.verdict.state).toBe("blocked");
  });

  it("a last date falling on Sunday moves to Monday", () => {
    // served 1 Nov 2026 → window ends 16 Nov → CoA 17 Nov → last date 17 Dec (Thursday); pick one landing on Sunday:
    // served 4 Nov → ends 19 Nov → CoA 20 Nov → last 20 Dec 2026 (Sunday) → 21 Dec
    const r = computeLimitation({ ...demo, noticeServedDate: "2026-11-04", asOf: "2026-12-21" });
    expect(r.lastDate).toBe("2026-12-20");
    expect(r.effectiveLastDate).toBe("2026-12-21");
    expect(r.shiftedForHoliday).toBe(true);
    expect(r.verdict.state).toBe("on_time");
  });

  it("court holidays are skipped too", () => {
    expect(nextWorkingDay("2026-12-25", ["2026-12-25"])).toBe("2026-12-26");
  });

  it("missing service date asks instead of guessing", () => {
    const r = computeLimitation({ ...demo, noticeServedDate: null, asOf: "2026-12-07" });
    expect(r.verdict.state).toBe("incomplete");
    expect(r.missing.map((m) => m.field)).toContain("noticeServedDate");
  });

  it("jurisdiction mismatch is flagged", () => {
    const r = computeLimitation({ ...demo, asOf: "2026-11-20", courtDistrict: "कानपुर", payeeDistrict: "लखनऊ" });
    expect(r.checks.find((c) => c.id === "jurisdiction")?.status).toBe("warn");
  });

  it("month arithmetic clamps at month end", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
  });
});
