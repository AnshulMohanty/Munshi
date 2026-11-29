export const dynamic = "force-dynamic";

/** Which optional services are configured. Read at request time, so keys can be added without a rebuild. */
export async function GET() {
  return Response.json({
    ai: !!process.env.ANTHROPIC_API_KEY,
    tts: !!process.env.SARVAM_API_KEY,
    whatsapp: !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    asOf: /^\d{4}-\d{2}-\d{2}$/.test(process.env.DEMO_AS_OF_DATE ?? "") ? process.env.DEMO_AS_OF_DATE : null,
  });
}
