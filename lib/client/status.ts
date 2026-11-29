"use client";
import { useEffect, useState } from "react";

export interface ServiceStatus {
  ai: boolean;
  tts: boolean;
  stt: boolean;
  whatsapp: boolean;
  wispr: boolean;
  wisprUrl: boolean;
  db: boolean;
  search: "idle" | "loading" | "ready" | "failed" | "off";
  asOf: string | null;
}

let cache: ServiceStatus | null = null;
let inflight: Promise<ServiceStatus | null> | null = null;
const listeners = new Set<(s: ServiceStatus) => void>();

export function fetchStatus(force = false): Promise<ServiceStatus | null> {
  if (cache && !force) return Promise.resolve(cache);
  inflight ??= fetch("/api/status", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<ServiceStatus>) : null))
    .then((s) => {
      if (s) {
        cache = s;
        listeners.forEach((l) => l(s));
      }
      return s;
    })
    .catch(() => null)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Which optional services are live on this server. */
export function useServiceStatus(): ServiceStatus | null {
  const [s, setS] = useState<ServiceStatus | null>(cache);
  useEffect(() => {
    listeners.add(setS);
    void fetchStatus();
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}

/** AI mode = at least one key that changes how Munshi understands or speaks. */
export function modeOf(s: ServiceStatus | null): "ai" | "offline" | "checking" {
  if (!s) return "checking";
  return s.ai || s.tts || s.whatsapp ? "ai" : "offline";
}
