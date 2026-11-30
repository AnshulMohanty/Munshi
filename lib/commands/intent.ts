import { z } from "zod";
import type { FieldKey } from "../types";

export const FIELD_KEYS = [
  "complainantName", "complainantFather", "complainantAddress",
  "accusedName", "accusedFather", "accusedAddress", "debtNature",
  "chequeNo", "amount", "chequeDate", "draweeBank", "payeeBank",
  "presentedDate", "memoDate", "memoReceivedDate", "dishonourReason",
  "noticeSentDate", "noticeServedDate", "court", "courtDistrict", "payeeDistrict",
] as const satisfies readonly FieldKey[];

export const INTENT_TYPES = [
  "draft", "set_fields", "delay_reason", "add_hearing", "export", "confirm", "deny",
  "ask", "add_section", "send_update", "switch_case", "unknown",
] as const;

/**
 * One shape for every command, whether it came from the offline parser or the AI.
 * Flat with nullable fields so it works as a strict structured-output schema.
 */
export const IntentSchema = z.object({
  type: z.enum(INTENT_TYPES),
  doc: z.enum(["complaint", "condonation", "notice", "interim", "affidavit", "vakalatnama"]).nullable(),
  updates: z.array(
    z.object({
      field: z.enum(FIELD_KEYS),
      value: z.string().describe("ISO date YYYY-MM-DD for dates; plain digits for amount; Hindi (Devanagari) for names, banks and courts"),
      previous: z.string().nullable().describe("the value the speaker corrected away from, e.g. '2026-10-12' in '12 October… nahi, 14 October'"),
      relative: z.boolean().describe("true when the speaker used a relative date such as kal, parso, agle somvaar"),
    }),
  ),
  caseRef: z.string().nullable().describe("party or client name the speaker used to refer to a case, e.g. 'Gupta' or 'Sharma'"),
  date: z.string().nullable().describe("ISO date for add_hearing"),
  dateRelative: z.boolean(),
  purpose: z.string().nullable().describe("hearing purpose in English, e.g. evidence, arguments, appearance, judgment"),
  reasonText: z.string().nullable().describe("delay reason exactly as the speaker said it"),
  reasonHi: z.string().nullable().describe("the delay reason rewritten as one formal Hindi clause, Devanagari, no section numbers"),
  topic: z.enum(["last_date", "hearings_today", "hearings_tomorrow", "status"]).nullable(),
  section: z.string().nullable(),
  act: z.string().nullable(),
  format: z.enum(["docx", "pdf"]).nullable(),
  unknownReason: z.enum(["too_short", "no_intent"]).nullable(),
});

export type Intent = z.infer<typeof IntentSchema>;
export type FieldUpdate = Intent["updates"][number];

export function emptyIntent(type: Intent["type"]): Intent {
  return {
    type, doc: null, updates: [], caseRef: null, date: null, dateRelative: false, purpose: null,
    reasonText: null, reasonHi: null, topic: null, section: null, act: null, format: null, unknownReason: null,
  };
}
