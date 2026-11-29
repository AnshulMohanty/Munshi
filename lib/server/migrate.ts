import "server-only";
import { sql } from "./db";

/**
 * Schema as ordered, idempotent steps. Runs once per process before the first query that needs it.
 * pgvector and pg_trgm ship in the pgvector/pgvector image used by docker-compose.
 */
const STEPS: { id: number; sql: string }[] = [
  {
    id: 1,
    sql: /* sql */ `
      create extension if not exists vector;
      create extension if not exists pg_trgm;

      create table if not exists users (
        id uuid primary key default gen_random_uuid(),
        email text unique,
        password_hash text,
        name text not null,
        name_hi text,
        kind text not null default 'advocate',
        enrolment text,
        chamber text,
        court text,
        phone text,
        created_at timestamptz not null default now(),
        last_seen_at timestamptz not null default now()
      );

      create table if not exists sessions (
        token_hash text primary key,
        user_id uuid not null references users on delete cascade,
        created_at timestamptz not null default now(),
        expires_at timestamptz not null
      );

      create table if not exists kv (
        user_id uuid not null references users on delete cascade,
        key text not null,
        value jsonb,
        updated_at timestamptz not null default now(),
        primary key (user_id, key)
      );

      create table if not exists cases (
        user_id uuid not null references users on delete cascade,
        id text not null,
        data jsonb not null,
        title text,
        client_name text,
        client_lang text,
        client_phone text,
        stage text,
        verdict text,
        last_date date,
        next_hearing date,
        version int not null default 1,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        primary key (user_id, id)
      );

      create table if not exists case_events (
        id bigserial primary key,
        user_id uuid not null references users on delete cascade,
        case_id text not null,
        at timestamptz not null default now(),
        kind text not null,
        field text,
        before text,
        after text,
        via text,
        note text
      );
      create index if not exists case_events_case on case_events (user_id, case_id, at desc);

      create table if not exists meetings (
        user_id uuid not null references users on delete cascade,
        id text not null,
        source text not null,
        title text,
        started_at timestamptz,
        duration_sec int,
        language text,
        participants jsonb,
        lines jsonb,
        case_id text,
        imported_at timestamptz,
        created_at timestamptz not null default now(),
        primary key (user_id, id)
      );

      create table if not exists messages (
        id bigserial primary key,
        user_id uuid references users on delete cascade,
        case_id text,
        direction text not null,
        channel text not null,
        peer text,
        lang text,
        kind text,
        body text,
        provider_id text,
        status text,
        error text,
        created_at timestamptz not null default now()
      );
      create index if not exists messages_user on messages (user_id, created_at desc);
      create index if not exists messages_provider on messages (provider_id);

      create table if not exists chunks (
        id bigserial primary key,
        user_id uuid references users on delete cascade,
        case_id text,
        source text not null,
        ref text,
        title text,
        body text not null,
        lang text,
        keys text,
        search tsvector generated always as (
          to_tsvector('simple'::regconfig, coalesce(title, '') || ' ' || body || ' ' || coalesce(keys, ''))
        ) stored,
        embedding vector(384),
        created_at timestamptz not null default now()
      );
      create index if not exists chunks_owner on chunks (user_id, case_id);
      create index if not exists chunks_search on chunks using gin (search);
      create index if not exists chunks_keys on chunks using gin (keys gin_trgm_ops);
      create index if not exists chunks_embedding on chunks using hnsw (embedding vector_cosine_ops);
    `,
  },
];

declare global {
  var __munshiMigrated: Promise<void> | undefined;
}

async function run(): Promise<void> {
  await sql.begin(async (tx) => {
    // one migrator at a time, even with several server processes
    await tx`select pg_advisory_xact_lock(4231977)`;
    await tx`create table if not exists schema_migrations (id int primary key, applied_at timestamptz not null default now())`;
    const done = new Set((await tx<{ id: number }[]>`select id from schema_migrations`).map((r) => r.id));
    for (const step of STEPS) {
      if (done.has(step.id)) continue;
      await tx.unsafe(step.sql);
      await tx`insert into schema_migrations (id) values (${step.id})`;
    }
  });
}

/** Ensure the schema exists. Safe to call on every request; runs once per process. */
export function ensureSchema(): Promise<void> {
  if (!globalThis.__munshiMigrated) {
    globalThis.__munshiMigrated = run().catch((e) => {
      globalThis.__munshiMigrated = undefined;
      throw e;
    });
  }
  return globalThis.__munshiMigrated;
}
