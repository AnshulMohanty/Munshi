import { after } from "next/server";
import { appOrigin } from "@/lib/wispr/mcp";
import { parseWebhook, verifySignature, verifyWebhook, waConfig } from "@/lib/whatsapp/cloud";
import { handleInbound } from "@/lib/server/whatsapp-inbound";
import { updateStatus } from "@/lib/server/whatsapp-send";
import { dbAvailable } from "@/lib/server/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Meta's verification handshake. */
export async function GET(req: Request) {
  const v = verifyWebhook(new URL(req.url).searchParams);
  if (!v.ok) return new Response("forbidden", { status: 403 });
  return new Response(v.challenge, { headers: { "Content-Type": "text/plain" } });
}

const seen = new Set<string>();

/** Inbound messages and delivery receipts. Answer fast; do the work after the response. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"), waConfig().appSecret ?? undefined)) {
    return new Response("bad signature", { status: 401 });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("bad json", { status: 400 });
  }
  const { messages, statuses } = parseWebhook(body);
  const origin = appOrigin(req);
  after(async () => {
    if (!(await dbAvailable())) return;
    for (const s of statuses) await updateStatus(s.id, s.status, s.error?.message ?? null);
    for (const m of messages) {
      if (seen.has(m.id)) continue; // Meta retries; handle each message once
      seen.add(m.id);
      if (seen.size > 5000) seen.clear();
      try {
        await handleInbound(m, origin);
      } catch (e) {
        console.warn("[munshi] whatsapp inbound failed:", (e as Error).message);
      }
    }
  });
  return Response.json({ ok: true });
}
