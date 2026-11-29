import "server-only";
import { sql } from "./db";
import { getPrefs, listCases, saveCase } from "./cases";
import { stt, sarvamKey } from "./sarvam";
import { logMessage, sendClientUpdate } from "./whatsapp-send";
import { downloadMedia, extForMime, markRead, sendText, type InboundMessage } from "../whatsapp/cloud";
import { parseOffline } from "../commands/offline";
import { clientUpdate, PURPOSE_HI } from "../commands/client-update";
import { deadlineWatchServer } from "./watch";
import { addDays, EN_WEEKDAYS, fmtShort, weekday } from "../law/dates";
import { ADVOCATE } from "../seed";
import { LANG_LABEL, type CaseFile } from "../types";

const HELP =
  "Munshi here. Try:\n• “Gupta case, agli tareekh 14 January, gawahi”\n• “Aaj kitni peshi hai?”\n• “Kal ki peshi”\n• “Deadlines batao”\nVoice notes work too.";

const uid = () => Math.random().toString(36).slice(2, 10);

/** Which chamber does this WhatsApp number belong to? (Settings → “My WhatsApp number”) */
async function chamberFor(from: string): Promise<string | null> {
  const rows = await sql<{ user_id: string }[]>`select user_id from kv where key = 'prefs' and value->>'whatsappAdvocate' = ${from} limit 1`;
  return rows[0]?.user_id ?? null;
}

function findCases(cases: CaseFile[], ref: string | null): CaseFile[] {
  if (!ref) return [];
  const r = ref.toLowerCase();
  return cases.filter((c) => c.aliases.some((a) => a.toLowerCase() === r) || c.title.toLowerCase().includes(r));
}

/** The advocate talks to Munshi on WhatsApp: the same parser, the same law, the same diary. */
export async function runWhatsAppCommand(userId: string, text: string, origin: string): Promise<string> {
  const [cases, prefs] = await Promise.all([listCases(userId), getPrefs(userId)]);
  const asOf = prefs.asOf;
  const intent = parseOffline(text, { asOf, pending: null, facts: null, cases: cases.map((c) => ({ id: c.id, aliases: c.aliases })) });

  switch (intent.type) {
    case "add_hearing": {
      if (!intent.date) return "Agli tareekh kya hai? Jaise: “Gupta case, agli tareekh 14 January, gawahi”.";
      const matches = findCases(cases, intent.caseRef);
      if (!matches.length) return `“${intent.caseRef ?? "Yeh"}” naam ka case nahi mila. Case ka naam saath boliye.`;
      if (matches.length > 1) return `${matches.length} case milte hain: ${matches.map((m) => m.clientName).join(" ya ")}. Poora naam boliye.`;
      const c = matches[0];
      const purpose = intent.purpose ?? "Hearing";
      const h = { id: uid(), date: intent.date, purpose, purposeHi: PURPOSE_HI[purpose] ?? "सुनवाई", createdAt: Date.now() };
      const upd = clientUpdate(c, h, ADVOCATE);
      const note = { id: uid(), lang: upd.lang, text: upd.text, createdAt: Date.now(), status: "draft" as "draft" | "sent", channel: "whatsapp" as const };
      const phone = prefs.demoClientPhone || c.clientPhone;
      let sent = "";
      if (phone) {
        const out = await sendClientUpdate(userId, { to: phone, text: upd.text, lang: upd.lang, caseId: c.id });
        if (out.ok) {
          note.status = "sent";
          sent = ` ${c.clientName} ko ${LANG_LABEL[upd.lang]} mein update${out.voice ? " (voice note ke saath)" : ""} bhej diya.`;
        } else sent = ` Client ko update nahi gaya: ${out.message}.`;
      }
      await saveCase(userId, { ...c, hearings: [...c.hearings, h].sort((a, b) => a.date.localeCompare(b.date)), notes: [...c.notes, note] }, "whatsapp");
      return `✅ Diary: ${c.title} — ${fmtShort(intent.date)} (${EN_WEEKDAYS[weekday(intent.date)]}), ${purpose.toLowerCase()}.${sent}`;
    }
    case "ask": {
      if (intent.topic === "hearings_today" || intent.topic === "hearings_tomorrow") {
        const day = intent.topic === "hearings_tomorrow" ? addDays(asOf, 1) : asOf;
        const list = cases.flatMap((c) => c.hearings.filter((h) => h.date === day).map((h) => `• ${c.title} — ${h.purpose}`));
        const when = intent.topic === "hearings_tomorrow" ? "Kal" : "Aaj";
        return list.length ? `${when} ${list.length} peshi:\n${list.join("\n")}` : `${when} koi peshi nahi hai.`;
      }
      const watch = deadlineWatchServer(cases, asOf).slice(0, 5);
      return watch.length ? `Deadlines:\n${watch.map((w) => `• ${w.c.title} — ${w.label}`).join("\n")}` : "Sab cases samay par hain.";
    }
    case "draft":
    case "export": {
      const c = (intent.caseRef && findCases(cases, intent.caseRef)[0]) || null;
      return `Draft app mein banaiye aur dekhiye — ${origin}/app${c ? `/case/${c.id}` : ""}. Court ke documents bina dekhe nahi bhejta.`;
    }
    default:
      if (/(deadline|last date|aakhri)/i.test(text)) {
        const watch = deadlineWatchServer(cases, asOf).slice(0, 5);
        return watch.length ? `Deadlines:\n${watch.map((w) => `• ${w.c.title} — ${w.label}`).join("\n")}` : "Sab cases samay par hain.";
      }
      return HELP;
  }
}

export async function handleInbound(msg: InboundMessage, origin: string): Promise<void> {
  const userId = await chamberFor(msg.from);
  await logMessage(userId, { peer: msg.from, kind: msg.kind, body: msg.text ?? null, providerId: msg.id, status: "received", direction: "in" });
  if (!userId) return; // a client replying, or an unknown number: logged only
  void markRead(msg.id, { typing: true });
  let text = msg.text ?? "";
  if (msg.kind === "audio" && msg.mediaId) {
    if (!sarvamKey()) {
      await sendText(msg.from, "Voice note sunne ke liye Sarvam key chahiye. Abhi likh kar bhejiye.");
      return;
    }
    const media = await downloadMedia(msg.mediaId);
    if (!media.ok) {
      await sendText(msg.from, "Voice note download nahi hua. Dobara bhejiye.");
      return;
    }
    const out = await stt(new Blob([media.bytes as BlobPart], { type: media.mime }), `voice.${extForMime(media.mime)}`, null);
    if ("error" in out || !out.transcript) {
      await sendText(msg.from, "Voice note samajh nahi aaya. Dobara boliye.");
      return;
    }
    text = out.transcript;
  }
  if (!text.trim()) return;
  const reply = await runWhatsAppCommand(userId, text, origin);
  await sendText(msg.from, msg.kind === "audio" ? `🎙 “${text}”\n\n${reply}` : reply);
}
