"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useMunshi } from "@/lib/store";
import { TopBar } from "./TopBar";
import { CasePanel } from "../case/CasePanel";
import { DocumentStage } from "../doc/DocumentStage";
import { GuardianPanel } from "../deadline/GuardianPanel";
import { PhoneSheet } from "../phone/PhoneSheet";
import { Seal } from "../ui/bits";

const noop = () => () => {};

export default function App() {
  // Render only in the browser: the workspace lives in local state, so this avoids hydration mismatches.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const setIntegrations = useMunshi((s) => s.setIntegrations);

  useEffect(() => {
    let alive = true;
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => alive && setIntegrations({ ai: !!s.ai, tts: !!s.tts, whatsapp: !!s.whatsapp }))
      .catch(() => alive && setIntegrations({}));
    return () => {
      alive = false;
    };
  }, [setIntegrations]);

  if (!mounted) return <Splash />;

  return (
    <div className="flex h-dvh flex-col">
      <TopBar />
      <main className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto px-3 pb-3 lg:grid-cols-[300px_minmax(0,1fr)_330px] lg:overflow-hidden xl:grid-cols-[340px_minmax(0,1fr)_360px]">
        <CasePanel />
        <DocumentStage />
        <GuardianPanel />
      </main>
      <PhoneSheet />
    </div>
  );
}

function Splash() {
  return (
    <div className="grid h-dvh place-items-center">
      <div className="flex items-center gap-3 text-fg-2">
        <Seal size={40} />
        <span className="font-display text-3xl text-fg">Munshi</span>
      </div>
    </div>
  );
}
