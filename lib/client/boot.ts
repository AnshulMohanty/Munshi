"use client";
import { localChamber, useMunshi, type ChamberUser } from "../store";
import type { CaseFile } from "../types";
import type { ISODate } from "../law/dates";

interface Me {
  db: boolean;
  user: (ChamberUser & { enrolment?: string | null }) | null;
  prefs?: { asOf: ISODate; demoClientPhone?: string | null };
}

async function me(): Promise<Me> {
  const r = await fetch("/api/me", { cache: "no-store" });
  if (!r.ok) return { db: false, user: null };
  return r.json();
}

/**
 * Open the chamber. With a database: the signed-in advocate's cases, or a fresh private demo
 * chamber for a first-time visitor (no sign-up wall). Without one: a browser-only chamber.
 */
let booting: Promise<void> | null = null;

export function bootChamber(): Promise<void> {
  booting ??= open().finally(() => {
    booting = null;
  });
  return booting;
}

async function open(): Promise<void> {
  const store = useMunshi.getState();
  try {
    let m = await me();
    if (!m.db) throw new Error("no db");
    if (!m.user) {
      const r = await fetch("/api/auth/demo", { method: "POST" });
      if (!r.ok) throw new Error("demo failed");
      m = await me();
    }
    const r = await fetch("/api/cases", { cache: "no-store" });
    if (!r.ok) throw new Error("cases failed");
    const { cases } = (await r.json()) as { cases: CaseFile[] };
    store.hydrate({ mode: "remote", cases, asOf: m.prefs?.asOf, user: m.user });
  } catch {
    const persisted = useMunshi.getState();
    const cases = persisted.mode === "local" && persisted.cases.length ? persisted.cases : localChamber();
    store.hydrate({ mode: "local", cases, user: null });
  }
}

/** Throw away this chamber's changes and start the demo again. */
export async function resetChamber(): Promise<void> {
  const s = useMunshi.getState();
  s.reset();
  if (s.mode === "remote") await fetch("/api/demo/reset", { method: "POST" }).catch(() => {});
  else useMunshi.setState({ cases: [] });
  await bootChamber();
}
