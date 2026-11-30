"use client";
import { useEffect, ViewTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useMunshi } from "@/lib/store";
import { bootChamber } from "@/lib/client/boot";
import { startSync } from "@/lib/client/sync";
import { fetchStatus } from "@/lib/client/status";
import { Mark } from "@/components/brand/Logo";
import { Dock } from "@/components/command/Dock";
import { PhoneSheet } from "@/components/phone/PhoneSheet";
import { Rail } from "./Rail";
import { AppTopBar } from "./AppTopBar";
import { AskOverlay } from "./AskOverlay";
import { TranscriptModal } from "./TranscriptModal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const ready = useMunshi((s) => s.ready);
  const setNav = useMunshi((s) => s.setNav);
  const setIntegrations = useMunshi((s) => s.setIntegrations);

  useEffect(() => {
    document.documentElement.classList.add("app-mode");
    return () => document.documentElement.classList.remove("app-mode");
  }, []);

  useEffect(() => {
    setNav((p) => router.push(p));
    void fetchStatus().then((s) => s && setIntegrations({ ai: s.ai, tts: s.tts, whatsapp: s.whatsapp }));
    if (!useMunshi.getState().ready) void bootChamber();
    const stop = startSync();
    // a voice command that switches case while a case is open moves the page with it
    const unfollow = useMunshi.subscribe((s, p) => {
      if (s.activeId === p.activeId || !s.activeId) return;
      const path = window.location.pathname;
      if (path.startsWith("/app/case/") && decodeURIComponent(path.slice(10)) !== s.activeId) router.push(`/app/case/${s.activeId}`);
    });
    return () => {
      stop();
      unfollow();
      setNav(null);
    };
  }, [router, setNav, setIntegrations]);

  return (
    <div className="desk flex h-dvh">
      <Rail />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopBar />
        <main className="relative min-h-0 flex-1 overflow-y-auto">
          {ready ? <ViewTransition default="page">{children}</ViewTransition> : <Opening />}
        </main>
      </div>
      {ready && <Dock />}
      {ready && <AskOverlay />}
      {ready && <TranscriptModal />}
      <PhoneSheet />
    </div>
  );
}

function Opening() {
  return (
    <div className="grid h-full place-items-center">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-4">
        <Mark size={46} />
        <p className="font-display text-[26px] text-fg">Opening your chamber…</p>
        <div className="shimmer h-1 w-40 rounded-full" />
      </motion.div>
    </div>
  );
}
