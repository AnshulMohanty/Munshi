/**
 * Deadline Guardian: Section 138 / 142 Negotiable Instruments Act, 1881.
 *
 * Pure and deterministic. The AI never computes a legal date.
 * Counting rule everywhere: the day of the triggering event is excluded
 * (S.9 General Clauses Act, 1897; S.12 Limitation Act, 1963; applied to
 * S.142(1)(b) in Econ Antri Ltd v. Rom Industries Ltd, (2014) 11 SCC 769).
 */
import {
  addDays, addMonths, cmp, diffDays, fmtShort, fmtSpoken, weekday, type ISODate,
} from "./dates";
import type { FieldKey } from "../types";

export interface LimitationInput {
  chequeDate?: ISODate | null;
  presentedDate?: ISODate | null;
  memoDate?: ISODate | null;
  memoReceivedDate?: ISODate | null;
  noticeSentDate?: ISODate | null;
  noticeServedDate?: ISODate | null;
  courtDistrict?: string | null;
  payeeDistrict?: string | null;
  /** the date the complaint would be filed; normally "today" */
  asOf: ISODate;
  holidays?: ISODate[];
}

export type CheckStatus = "ok" | "fail" | "warn" | "pending";

export interface Check {
  id: "validity" | "notice" | "payment" | "premature" | "filing" | "jurisdiction";
  label: string;
  status: CheckStatus;
  detail: string;
  rule: string;
}

export interface TimelineNode {
  id: string;
  label: string;
  labelHi: string;
  date: ISODate | null;
  kind: "event" | "deadline" | "today";
  status: "done" | "pending" | "missed" | "ok" | "now";
  note?: string;
}

export type VerdictState = "on_time" | "late" | "premature" | "blocked" | "incomplete";

export interface Verdict {
  state: VerdictState;
  days: number;
  headline: string;
  sub: string;
}

export interface MissingQuestion {
  field: FieldKey;
  ask: string;
  askHi: string;
}

export interface LimitationResult {
  validThrough: ISODate | null;
  noticeDeadline: ISODate | null;
  paymentEnds: ISODate | null;
  causeOfAction: ISODate | null;
  lastDate: ISODate | null;
  effectiveLastDate: ISODate | null;
  shiftedForHoliday: boolean;
  checks: Check[];
  timeline: TimelineNode[];
  verdict: Verdict;
  missing: MissingQuestion[];
}

/** Courts closed: Sundays plus the supplied holiday list. */
export function nextWorkingDay(iso: ISODate, holidays: ISODate[] = []): ISODate {
  let d = iso;
  let guard = 0;
  while ((weekday(d) === 0 || holidays.includes(d)) && guard++ < 30) d = addDays(d, 1);
  return d;
}

export function computeLimitation(input: LimitationInput): LimitationResult {
  const { asOf } = input;
  const holidays = input.holidays ?? [];
  const checks: Check[] = [];
  const missing: MissingQuestion[] = [];

  // 1. Cheque validity — RBI: valid for three months from the date of the instrument.
  const validThrough = input.chequeDate ? addDays(addMonths(input.chequeDate, 3), -1) : null;
  if (input.chequeDate && input.presentedDate && validThrough) {
    const ok = cmp(input.presentedDate, validThrough) <= 0;
    checks.push({
      id: "validity",
      label: "Cheque presented while valid",
      status: ok ? "ok" : "fail",
      detail: ok
        ? `Presented ${fmtShort(input.presentedDate)}; valid through ${fmtShort(validThrough)}`
        : `Presented ${fmtShort(input.presentedDate)}, after validity ended ${fmtShort(validThrough)}`,
      rule: "S.138 proviso (a) · RBI 3-month validity",
    });
  } else {
    checks.push({ id: "validity", label: "Cheque presented while valid", status: "pending", detail: "Needs cheque and presentation dates", rule: "S.138 proviso (a)" });
    if (!input.chequeDate) missing.push({ field: "chequeDate", ask: "What date is written on the cheque?", askHi: "Cheque par kaunsi tareekh likhi hai?" });
    if (!input.presentedDate) missing.push({ field: "presentedDate", ask: "When was the cheque presented?", askHi: "Cheque bank mein kis din lagaya tha?" });
  }

  // 2. Notice within 30 days of receiving the bank's information of dishonour — S.138(b).
  const memoInfo = input.memoReceivedDate ?? input.memoDate ?? null;
  const noticeDeadline = memoInfo ? addDays(memoInfo, 30) : null;
  if (noticeDeadline && input.noticeSentDate) {
    const ok = cmp(input.noticeSentDate, noticeDeadline) <= 0;
    checks.push({
      id: "notice",
      label: "Demand notice within 30 days",
      status: ok ? "ok" : "fail",
      detail: ok
        ? `Sent ${fmtShort(input.noticeSentDate)}; deadline ${fmtShort(noticeDeadline)}`
        : `Sent ${fmtShort(input.noticeSentDate)}, after the deadline ${fmtShort(noticeDeadline)}`,
      rule: "S.138 proviso (b)",
    });
  } else {
    checks.push({
      id: "notice",
      label: "Demand notice within 30 days",
      status: noticeDeadline && cmp(asOf, noticeDeadline) > 0 && !input.noticeSentDate ? "fail" : "pending",
      detail: noticeDeadline ? `Notice must go out by ${fmtShort(noticeDeadline)}` : "Needs the bank memo date",
      rule: "S.138 proviso (b)",
    });
    if (!memoInfo) missing.push({ field: "memoReceivedDate", ask: "When did the client receive the bank's return memo?", askHi: "Bank ka return memo client ko kis din mila?" });
    if (!input.noticeSentDate) missing.push({ field: "noticeSentDate", ask: "On what date was the legal notice sent?", askHi: "Legal notice kis din bheja gaya?" });
  }

  // 3. Fifteen days to pay after service of notice — S.138(c). Cause of action the day after.
  const paymentEnds = input.noticeServedDate ? addDays(input.noticeServedDate, 15) : null;
  const causeOfAction = paymentEnds ? addDays(paymentEnds, 1) : null;
  if (paymentEnds) {
    checks.push({
      id: "payment",
      label: "15 days to pay after service",
      status: cmp(asOf, paymentEnds) > 0 ? "ok" : "warn",
      detail: `Payment window closed ${fmtShort(paymentEnds)}; cause of action ${fmtShort(causeOfAction!)}`,
      rule: "S.138 proviso (c)",
    });
  } else {
    checks.push({ id: "payment", label: "15 days to pay after service", status: "pending", detail: "Needs the date the notice was served", rule: "S.138 proviso (c)" });
    if (input.noticeSentDate) {
      missing.push({ field: "noticeServedDate", ask: "On what date was the notice served? Check the tracking report.", askHi: "Notice kis din serve hua? Tracking report dekh kar bata dijiye." });
    }
  }

  // 4. Complaint within one month of the cause of action — S.142(1)(b), first day excluded.
  const lastDate = causeOfAction ? addMonths(causeOfAction, 1) : null;
  const effectiveLastDate = lastDate ? nextWorkingDay(lastDate, holidays) : null;
  const shiftedForHoliday = !!lastDate && lastDate !== effectiveLastDate;

  let verdict: Verdict;
  const blocked = checks.find((c) => (c.id === "validity" || c.id === "notice") && c.status === "fail");

  if (blocked) {
    verdict = {
      state: "blocked",
      days: 0,
      headline: "Not maintainable as it stands",
      sub: blocked.id === "validity"
        ? "Cheque was presented after its validity. A Section 138 complaint will not lie."
        : "Notice went out after 30 days. Consider re-presenting the cheque within validity and issuing a fresh notice.",
    };
    checks.push({ id: "filing", label: "Complaint within one month", status: "fail", detail: verdict.sub, rule: "S.142(1)(b)" });
  } else if (!causeOfAction || !effectiveLastDate) {
    verdict = { state: "incomplete", days: 0, headline: "Waiting for dates", sub: missing[0]?.ask ?? "Add the notice dates to compute limitation." };
    checks.push({ id: "filing", label: "Complaint within one month", status: "pending", detail: "Computed once service date is known", rule: "S.142(1)(b)" });
  } else if (cmp(asOf, causeOfAction) < 0) {
    const days = diffDays(asOf, causeOfAction);
    verdict = {
      state: "premature",
      days,
      headline: `Premature by ${days} day${days === 1 ? "" : "s"}`,
      sub: `The offence is complete only on ${fmtShort(causeOfAction)}. File on or after that date.`,
    };
    checks.push({ id: "premature", label: "Not filed before cause of action", status: "warn", detail: verdict.sub, rule: "S.142(1)(b) · Yogendra Pratap Singh v. Savitri Pandey (2014)" });
  } else if (cmp(asOf, effectiveLastDate) > 0) {
    const days = diffDays(effectiveLastDate, asOf);
    verdict = {
      state: "late",
      days,
      headline: `Late by ${days} day${days === 1 ? "" : "s"}`,
      sub: `Last date was ${fmtShort(effectiveLastDate)}. Delay condonation needed under the proviso to S.142(1)(b).`,
    };
    checks.push({ id: "filing", label: "Complaint within one month", status: "fail", detail: verdict.sub, rule: "S.142(1)(b) and proviso" });
  } else {
    const days = diffDays(asOf, effectiveLastDate);
    verdict = {
      state: "on_time",
      days,
      headline: days === 0 ? "Last day to file is today" : `${days} day${days === 1 ? "" : "s"} left to file`,
      sub: `File by ${fmtShort(effectiveLastDate)}${shiftedForHoliday ? " (moved past a court holiday)" : ""}.`,
    };
    checks.push({ id: "filing", label: "Complaint within one month", status: days <= 3 ? "warn" : "ok", detail: verdict.sub, rule: "S.142(1)(b)" });
  }

  // 5. Territorial jurisdiction — where the payee's bank branch is (S.142(2)(a)).
  if (input.courtDistrict && input.payeeDistrict) {
    const ok = norm(input.courtDistrict) === norm(input.payeeDistrict);
    checks.push({
      id: "jurisdiction",
      label: "Court has jurisdiction",
      status: ok ? "ok" : "warn",
      detail: ok
        ? `Payee's bank branch is in ${input.payeeDistrict}`
        : `Payee's bank is in ${input.payeeDistrict}, court is in ${input.courtDistrict}`,
      rule: "S.142(2)(a)",
    });
  }

  const timeline = buildTimeline(input, { validThrough, noticeDeadline, paymentEnds, causeOfAction, effectiveLastDate });

  return {
    validThrough, noticeDeadline, paymentEnds, causeOfAction, lastDate,
    effectiveLastDate, shiftedForHoliday, checks, timeline, verdict, missing,
  };
}

function norm(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

function buildTimeline(
  input: LimitationInput,
  d: { validThrough: ISODate | null; noticeDeadline: ISODate | null; paymentEnds: ISODate | null; causeOfAction: ISODate | null; effectiveLastDate: ISODate | null },
): TimelineNode[] {
  const { asOf } = input;
  const ev = (id: string, label: string, labelHi: string, date: ISODate | null | undefined, note?: string): TimelineNode => ({
    id, label, labelHi, date: date ?? null, kind: "event", status: date ? "done" : "pending", note,
  });
  const nodes: TimelineNode[] = [
    ev("cheque", "Cheque dated", "चेक दिनांक", input.chequeDate),
    ev("presented", "Presented to bank", "बैंक में प्रस्तुत", input.presentedDate),
    ev("memo", "Returned unpaid", "अनादरित", input.memoDate, input.memoReceivedDate ? `Memo received ${fmtShort(input.memoReceivedDate, false)}` : undefined),
    ev("notice", "Demand notice sent", "नोटिस प्रेषित", input.noticeSentDate, d.noticeDeadline ? `Deadline ${fmtShort(d.noticeDeadline, false)}` : undefined),
    ev("served", "Notice served", "नोटिस तामील", input.noticeServedDate),
    {
      id: "payment", label: "15-day window closes", labelHi: "भुगतान अवधि समाप्त", date: d.paymentEnds, kind: "deadline",
      status: d.paymentEnds ? (cmp(asOf, d.paymentEnds) > 0 ? "done" : "pending") : "pending",
    },
    {
      id: "coa", label: "Cause of action", labelHi: "वाद-कारण", date: d.causeOfAction, kind: "event",
      status: d.causeOfAction ? (cmp(asOf, d.causeOfAction) >= 0 ? "done" : "pending") : "pending",
    },
    {
      id: "last", label: "Last date to file", labelHi: "परिवाद की अंतिम तिथि", date: d.effectiveLastDate, kind: "deadline",
      status: d.effectiveLastDate ? (cmp(asOf, d.effectiveLastDate) > 0 ? "missed" : "ok") : "pending",
    },
  ];
  const today: TimelineNode = { id: "today", label: "Today", labelHi: "आज", date: asOf, kind: "today", status: "now", note: fmtSpoken(asOf) };
  // place "today" in date order among dated nodes
  const idx = nodes.findIndex((n) => !n.date || cmp(n.date, asOf) > 0);
  if (idx === -1) nodes.push(today);
  else nodes.splice(idx, 0, today);
  return nodes;
}
