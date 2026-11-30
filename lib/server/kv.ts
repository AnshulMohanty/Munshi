import "server-only";
import { sql } from "./db";

/** Small per-user key/value store (integration tokens, preferences). Values are JSON. */
export async function kvGet<T>(userId: string, key: string): Promise<T | null> {
  const rows = await sql<{ value: T }[]>`select value from kv where user_id = ${userId} and key = ${key}`;
  return rows[0]?.value ?? null;
}

export async function kvSet<T>(userId: string, key: string, value: T): Promise<void> {
  await sql`
    insert into kv (user_id, key, value, updated_at)
    values (${userId}, ${key}, ${sql.json(value as never)}, now())
    on conflict (user_id, key) do update set value = excluded.value, updated_at = now()`;
}

export async function kvDelete(userId: string, key: string): Promise<void> {
  await sql`delete from kv where user_id = ${userId} and key = ${key}`;
}
