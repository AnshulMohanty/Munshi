import "server-only";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { sql } from "./db";

export const SESSION_COOKIE = "munshi_sid";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export interface SessionUser {
  id: string;
  name: string;
  nameHi: string | null;
  email: string | null;
  kind: "demo" | "advocate";
  enrolment: string | null;
  chamber: string | null;
  court: string | null;
  phone: string | null;
}

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * Sessions are random tokens stored (hashed) in the database,
 * so no signing secret is needed — the app runs without any keys.
 */
export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${hash(token)}, ${userId}, now() + make_interval(secs => ${THIRTY_DAYS}))`;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: THIRTY_DAYS,
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE === "1",
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await sql`delete from sessions where token_hash = ${hash(token)}`;
  jar.delete(SESSION_COOKIE);
}

/** The signed-in advocate, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const rows = await sql<SessionUser[]>`
      select u.id, u.name, u.name_hi as "nameHi", u.email, u.kind, u.enrolment, u.chamber, u.court, u.phone
      from sessions s join users u on u.id = s.user_id
      where s.token_hash = ${hash(token)} and s.expires_at > now()`;
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export class Unauthorized extends Error {
  status = 401;
}

/** For route handlers: the user, or throws Unauthorized. */
export async function requireUser(): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u) throw new Unauthorized("Sign in first");
  return u;
}

/** Wrap a route handler body: Unauthorized → 401 JSON, other errors → 500 JSON. */
export async function guard<T>(fn: () => Promise<T>): Promise<T | Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof Unauthorized) return Response.json({ error: "unauthorized" }, { status: 401 });
    console.error(e);
    return Response.json({ error: "server_error", message: (e as Error).message }, { status: 500 });
  }
}
