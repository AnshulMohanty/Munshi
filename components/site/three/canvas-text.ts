"use client";
/**
 * Canvas-2D drawing helpers. Text is shaped by the browser (correct Devanagari conjuncts and matras),
 * then used as WebGL textures or sampled into particle targets.
 */

export async function fontsReady(fonts: string[]): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => null)));
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  return [c, ctx];
}

/** Paper with fibres and the vermilion margin rule of Indian court paper. */
export function drawPaper(ctx: CanvasRenderingContext2D, w: number, h: number, opts: { margin?: number; header?: string } = {}) {
  const g = ctx.createRadialGradient(w * 0.45, h * 0.1, 10, w * 0.5, h * 0.45, h * 0.9);
  g.addColorStop(0, "#fffdf7");
  g.addColorStop(0.6, "#f6efe1");
  g.addColorStop(1, "#ece2cf");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // fibres
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const l = 2 + rnd() * 7;
    const a = rnd() * Math.PI;
    ctx.strokeStyle = `rgba(120, 96, 60, ${0.035 + rnd() * 0.05})`;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  if (opts.margin) {
    ctx.fillStyle = "rgba(198, 54, 28, 0.55)";
    ctx.fillRect(opts.margin, 0, Math.max(1.5, w / 600), h);
  }
  if (opts.header) {
    ctx.fillStyle = "rgba(28, 26, 22, 0.78)";
    ctx.textAlign = "center";
    ctx.font = `${Math.round(w * 0.028)}px "Tiro Devanagari Hindi"`;
    ctx.fillText(opts.header, w / 2, h * 0.075);
    ctx.textAlign = "left";
  }
}

/** Sample opaque pixels of a canvas into points (canvas pixel coordinates). */
export function samplePoints(ctx: CanvasRenderingContext2D, w: number, h: number, step: number, max: number): Float32Array {
  const data = ctx.getImageData(0, 0, w, h).data;
  const pts: number[] = [];
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 128) pts.push(x + (Math.random() - 0.5) * step * 0.6, y + (Math.random() - 0.5) * step * 0.6);
    }
  }
  // random downsample to the budget
  const n = pts.length / 2;
  if (n <= max) return new Float32Array(pts);
  const out = new Float32Array(max * 2);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < max; i++) {
    const j = i + Math.floor(Math.random() * (n - i));
    [idx[i], idx[j]] = [idx[j], idx[i]];
    out[i * 2] = pts[idx[i] * 2];
    out[i * 2 + 1] = pts[idx[i] * 2 + 1];
  }
  return out;
}

export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}
