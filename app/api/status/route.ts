import { dbAvailable } from "@/lib/server/db";
import { embedStatus } from "@/lib/server/embed";

export const dynamic = "force-dynamic";

/**
 * Which optional services are live. Read at request time, so keys can be added without a rebuild.
 * Offline mode = no keys: deterministic parser, browser voice, phone preview. AI mode = any key present.
 */
export async function GET() {
  const db = await dbAvailable();
  return Response.json({
    ai: !!process.env.ANTHROPIC_API_KEY,
    tts: !!process.env.SARVAM_API_KEY,
    stt: !!process.env.SARVAM_API_KEY,
    whatsapp: !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    wispr: true,
    wisprUrl: !!process.env.WISPR_MCP_URL,
    db,
    search: db ? embedStatus() : "off",
    asOf: /^\d{4}-\d{2}-\d{2}$/.test(process.env.DEMO_AS_OF_DATE ?? "") ? process.env.DEMO_AS_OF_DATE : null,
  });
}
