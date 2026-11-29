"use client";
import { motion, useScroll, useTransform } from "motion/react";

/** A large outlined motif behind a page title: a hairline brass stroke that drifts with scroll. */
export function Motif({ children, font = "var(--font-display)", size = "clamp(160px, 22vw, 360px)" }: { children: React.ReactNode; font?: string; size?: string }) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 800], [0, 120]);
  const rotate = useTransform(scrollY, [0, 800], [-4, 2]);
  return (
    <motion.div
      aria-hidden
      style={{ y, rotate, fontFamily: font, fontSize: size }}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
      className="pointer-events-none absolute -right-[2vw] top-24 hidden select-none whitespace-nowrap leading-none text-transparent [-webkit-text-stroke:1px_rgb(214_173_98/0.32)] [mask-image:linear-gradient(180deg,black_40%,transparent)] lg:block"
    >
      {children}
    </motion.div>
  );
}
