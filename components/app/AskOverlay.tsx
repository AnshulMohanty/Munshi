"use client";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useUi } from "@/lib/client/ui";
import { Ask } from "./pages/Ask";

/** Ask Munshi floats over any chamber page: ⌘K or the tab on the voice tray. */
export function AskOverlay() {
  const open = useUi((s) => s.ask);
  const setAsk = useUi((s) => s.setAsk);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAsk(!useUi.getState().ask);
      }
      if (e.key === "Escape") setAsk(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setAsk]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-start justify-center px-3 pt-[7vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setAsk(false)} />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="tray relative max-h-[84vh] w-full max-w-[920px] overflow-y-auto rounded-[28px]"
            role="dialog"
            aria-label="Ask Munshi"
          >
            <button onClick={() => setAsk(false)} className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full text-fg-3 hover:bg-white/[0.06] hover:text-fg" aria-label="Close">
              <X className="size-4" />
            </button>
            <Ask onOpenCase={() => setAsk(false)} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
