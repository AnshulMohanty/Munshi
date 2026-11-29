"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

/** Shared, mutable scroll state read by WebGL scenes inside useFrame — no React re-renders. */
export const scrollState = {
  y: 0,
  velocity: 0,
  lenis: null as Lenis | null,
};

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export { gsap, ScrollTrigger };
