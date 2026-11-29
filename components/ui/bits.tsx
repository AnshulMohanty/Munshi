"use client";
import clsx from "clsx";
import type { ReactNode } from "react";

export const cx = clsx;

/** Munshi's mark: a brass seal with the Devanagari मु, the way a clerk's stamp looks on a file. */
export function Seal({ size = 34, speaking = false }: { size?: number; speaking?: boolean }) {
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: "radial-gradient(circle at 30% 25%, #f6dfa8, #d6ad62 45%, #8a6a2f 100%)",
        boxShadow: "inset 0 1px 0 rgb(255 255 255 / .45), inset 0 -2px 4px rgb(0 0 0 / .35), 0 4px 14px -4px rgb(214 173 98 / .55)",
      }}
    >
      <span
        className="absolute rounded-full"
        style={{ inset: size * 0.11, border: "1px solid rgb(60 40 10 / .35)" }}
      />
      {speaking ? (
        <span className="bars relative flex h-[42%] items-center text-[#2a1d08]" aria-label="Munshi is speaking">
          <span /><span /><span /><span />
        </span>
      ) : (
        <span
          className="relative font-display leading-none text-[#2a1d08]"
          style={{ fontSize: size * 0.5, transform: "translateY(-6%)" }}
        >
          मु
        </span>
      )}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-md border border-line-2 bg-slab-3 px-1.5 font-mono text-[11px] text-fg-2 shadow-[inset_0_-1px_0_rgb(0_0_0/0.5)]">
      {children}
    </kbd>
  );
}

export function Tip({ children, tip, side = "bottom", className }: { children: ReactNode; tip: ReactNode; side?: "bottom" | "top" | "left"; className?: string }) {
  return (
    <span className={cx("group/tip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className={cx(
          "pointer-events-none absolute z-50 w-max max-w-[280px] rounded-lg border border-line-2 bg-[#1d1d22]/95 px-3 py-2 text-left text-[12px] leading-relaxed text-fg-2 opacity-0 shadow-2xl backdrop-blur-md transition-all duration-200 group-hover/tip:opacity-100",
          side === "bottom" && "left-1/2 top-full mt-2 -translate-x-1/2 translate-y-1 group-hover/tip:translate-y-0",
          side === "top" && "bottom-full left-1/2 mb-2 -translate-x-1/2 -translate-y-1 group-hover/tip:translate-y-0",
          side === "left" && "right-full top-1/2 mr-2 -translate-y-1/2",
        )}
      >
        {tip}
      </span>
    </span>
  );
}

export function Dot({ tone }: { tone: "on" | "off" | "warn" | "alert" }) {
  return (
    <span
      className={cx(
        "inline-block size-1.5 rounded-full",
        tone === "on" && "bg-jade shadow-[0_0_8px_rgb(66_211_146/0.8)]",
        tone === "off" && "bg-fg-3",
        tone === "warn" && "bg-saffron",
        tone === "alert" && "bg-sindoor shadow-[0_0_8px_rgb(255_91_58/0.8)]",
      )}
    />
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full border border-line-2 bg-white/[0.03] px-2.5 py-1 text-[11.5px] text-fg-2", className)}>
      {children}
    </span>
  );
}
