import { aiClient, MODEL } from "@/lib/ai/client";
import { hybridSearch } from "@/lib/server/search";
import { guard, requireUser } from "@/lib/server/session";
import { guardText } from "@/lib/law/sections";

export const dynamic = "force-dynamic";

const SYSTEM = `You are Munshi, a court clerk's research assistant for an Indian district-court advocate who handles Section 138 Negotiable Instruments Act cheque-bounce cases.
Answer ONLY from the numbered passages provided. They come from the advocate's own case files (meeting transcripts, case cards, drafts, hearing diary) and from a verified law library (bare act text and Supreme Court judgments).
Rules:
- Cite every claim with the passage number in square brackets, like [2]. Never cite anything that is not in the passages.
- If the passages do not answer the question, say so plainly in one sentence and suggest what to look for.
- Reply in the language of the question: Hinglish in Roman script if the question is Hinglish, Hindi in Devanagari if it is Devanagari, English if English.
- Be brief: at most 5 short sentences or bullet points. Dates as 14 Jan 2027. Amounts as ₹3,50,000.
- Never invent sections, case names or citations. Legal deadlines are computed by Munshi's code, not by you; if asked for one, quote the passage.`;

/** Ask a question across the chamber's files and the law library. Retrieval always runs; the written answer needs a key. */
export async function POST(req: Request) {
  return guard(async () => {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const q = typeof body?.q === "string" ? body.q.trim().slice(0, 500) : "";
    if (!q) return Response.json({ error: "bad_request" }, { status: 400 });
    const hits = await hybridSearch(user.id, q, { limit: 8, caseId: typeof body?.caseId === "string" ? body.caseId : null });
    const client = aiClient();
    if (!client || !hits.length) return Response.json({ hits, answer: null, engine: client ? "ai" : "offline" });
    const passages = hits.map((h, i) => `[${i + 1}] ${h.title}${h.ref ? ` (${h.ref})` : ""}\n${h.body}`).join("\n\n");
    try {
      const res = await client.messages.create({
        model: MODEL,
        max_tokens: 1200,
        output_config: { effort: "low" },
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: `Passages:\n\n${passages}\n\nQuestion: ${q}` }],
      });
      const answer = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      const check = guardText(answer);
      return Response.json({ hits, answer, engine: "ai", flagged: check.ok ? [] : check.bad.map((b) => b.raw ?? String(b)) });
    } catch (e) {
      return Response.json({ hits, answer: null, engine: "ai", error: (e as Error).message });
    }
  });
}
