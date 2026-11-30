import { z } from "zod";
import { createAdvocate, findAdvocate } from "@/lib/server/cases";
import { createSession, guard } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const Body = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  password: z.string().min(8).max(200),
  enrolment: z.string().max(40).optional(),
  court: z.string().max(120).optional(),
  withSamples: z.boolean().optional(),
});

export async function POST(req: Request) {
  return guard(async () => {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "invalid", issues: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 });
    if (await findAdvocate(parsed.data.email)) return Response.json({ error: "email_taken" }, { status: 409 });
    const id = await createAdvocate(parsed.data);
    await createSession(id);
    return Response.json({ ok: true });
  });
}
