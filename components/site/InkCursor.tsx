"use client";
import { useEffect, useRef } from "react";

/** A small ink drop that follows the pointer, stretches with speed and swells over links. */
export function InkCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(hover: none)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = -100, y = -100, rx = -100, ry = -100, vx = 0, vy = 0, hot = 0, hotT = 0;
    let raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = e.target as HTMLElement;
      hotT = t.closest("a,button,[role=button],input,textarea,[data-cursor=hot]") ? 1 : 0;
    };
    const loop = () => {
      const nx = rx + (x - rx) * 0.18;
      const ny = ry + (y - ry) * 0.18;
      vx = nx - rx;
      vy = ny - ry;
      rx = nx;
      ry = ny;
      hot += (hotT - hot) * 0.15;
      const speed = Math.min(1, Math.hypot(vx, vy) / 40);
      const ang = Math.atan2(vy, vx);
      if (dot.current) dot.current.style.transform = `translate3d(${x - 3}px, ${y - 3}px, 0)`;
      if (ring.current) {
        const s = 1 + hot * 1.4;
        ring.current.style.transform = `translate3d(${rx - 16}px, ${ry - 16}px, 0) rotate(${ang}rad) scale(${s * (1 + speed * 0.5)}, ${s * (1 - speed * 0.3)})`;
        ring.current.style.opacity = String(0.55 + hot * 0.35);
      }
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(loop);
    document.documentElement.classList.add("has-ink-cursor");
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.documentElement.classList.remove("has-ink-cursor");
    };
  }, []);

  return (
    <>
      <div ref={ring} className="ink-cursor size-8 rounded-full border border-[#f0d49a]/80" />
      <div ref={dot} className="ink-cursor size-1.5 rounded-full bg-[#f0d49a]" />
    </>
  );
}
