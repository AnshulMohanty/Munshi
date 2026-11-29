"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTrailTexture } from "@react-three/drei";
import * as THREE from "three";
import { drawPaper, fontsReady, makeCanvas, wrapLines } from "./canvas-text";

/**
 * Before / after. The munshi's handwritten notes sit on top; the pointer is a drop of ink that
 * dissolves them into the typed court draft underneath — gooey edge, ink rim, a little refraction.
 */

const W = 1000;
const H = 1250;

function messy(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(W, H);
  // a clerk's ruled register page
  ctx.fillStyle = "#f3ead2";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(70, 110, 170, 0.28)";
  ctx.lineWidth = 1.5;
  for (let y = 150; y < H; y += 58) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(200, 50, 40, 0.45)";
  ctx.beginPath();
  ctx.moveTo(96, 0);
  ctx.lineTo(96, H);
  ctx.stroke();
  // tea ring
  ctx.strokeStyle = "rgba(140, 90, 30, 0.18)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(790, 1010, 120, 0.3, Math.PI * 1.85);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(794, 1006, 104, 0, Math.PI * 2);
  ctx.stroke();

  const ink = "#1f2a4a";
  ctx.fillStyle = ink;
  const lines: [string, number, number, number][] = [
    ["Gupta ji  vs  Suresh Verma", 120, 142, -0.02],
    ["chq no. 004517 — PNB Hazratganj", 128, 200, 0.01],
    ["amt 3.5 lakh  (saadhe teen)", 122, 258, -0.015],
    ["jama 2 Oct — SBI Gomti Nagar", 130, 316, 0.02],
    ["bounce 5 Oct — funds insuff.", 120, 374, -0.01],
    ["memo mila 7 Oct", 126, 432, 0.015],
    ["notice 12 Oct  14 ??", 124, 490, -0.02],
    ["serve 18 ko — tracking dekho", 132, 548, 0.01],
    ["CJM Lucknow — LAST DATE ???", 118, 606, -0.015],
    ["parivad + condonation?", 128, 664, 0.02],
    ["client ka beta hospital mein tha", 122, 722, -0.01],
    ["agli tareekh — ?", 130, 780, 0.015],
  ];
  for (const [t, x, y, rot] of lines) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.font = `${44 + Math.round((y % 7) - 3)}px "Kalam"`;
    ctx.fillText(t, 0, 0);
    ctx.restore();
  }
  // corrections
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(268, 482);
  ctx.lineTo(352, 474);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(560, 600, 150, 36, -0.04, 0, Math.PI * 2);
  ctx.stroke();
  // arrow
  ctx.beginPath();
  ctx.moveTo(720, 612);
  ctx.quadraticCurveTo(860, 652, 830, 770);
  ctx.stroke();
  ctx.save();
  ctx.translate(834, 800);
  ctx.rotate(0.05);
  ctx.font = `38px "Kalam"`;
  ctx.fillText("?? check", -60, 30);
  ctx.restore();
  // blots
  for (const [x, y, r] of [
    [610, 228, 9],
    [180, 880, 14],
    [412, 515, 6],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r * 1.3, y + r * 0.4, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = `30px "Kalam"`;
  ctx.fillStyle = "rgba(31, 42, 74, 0.7)";
  ctx.fillText("— typist ko kal dena", 130, 1180);
  return c;
}

function clean(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(W, H);
  drawPaper(ctx, W, H, { margin: 92 });
  ctx.fillStyle = "#1c1a16";
  ctx.textAlign = "center";
  ctx.font = `28px "Tiro Devanagari Hindi"`;
  ctx.fillText("न्यायालय श्रीमान मुख्य न्यायिक मजिस्ट्रेट, लखनऊ", W / 2, 104);
  ctx.font = `56px "Rozha One"`;
  ctx.fillText("परिवाद पत्र", W / 2, 196);
  ctx.font = `24px "Tiro Devanagari Hindi"`;
  ctx.fillStyle = "#5d574c";
  ctx.fillText("अंतर्गत धारा 138 सहपठित धारा 142 परक्राम्य लिखत अधिनियम, 1881", W / 2, 240);
  ctx.textAlign = "left";
  ctx.fillStyle = "#1c1a16";
  ctx.font = `30px "Tiro Devanagari Hindi"`;
  const paras = [
    "3. यह कि परिवादी ने उक्त चेक को दिनांक 02.10.2026 को अपने बैंक भारतीय स्टेट बैंक, शाखा गोमती नगर, लखनऊ में प्रस्तुत किया, जो दिनांक 05.10.2026 को “अपर्याप्त निधि” टिप्पणी के साथ अनादरित होकर वापस आ गया।",
    "4. यह कि परिवादी ने अपने अधिवक्ता के माध्यम से दिनांक 14.10.2026 को अभियुक्त को विधिक नोटिस प्रेषित किया, जो दिनांक 18.10.2026 को तामील हो गया।",
    "5. यह कि वाद-कारण दिनांक 03.11.2026 को उत्पन्न हुआ। परिवाद प्रस्तुत करने में हुए 4 दिवस के विलंब को क्षमा किए जाने हेतु पृथक प्रार्थना पत्र धारा 142(1)(ख) के परंतुक के अंतर्गत प्रस्तुत है।",
  ];
  let y = 330;
  for (const p of paras) {
    for (const l of wrapLines(ctx, p, W - 240)) {
      ctx.fillText(l, 140, y);
      y += 54;
    }
    y += 26;
  }
  // highlighted values from the case card
  ctx.fillStyle = "rgba(214, 173, 98, 0.22)";
  ctx.fillRect(136, 1010, 728, 150);
  ctx.strokeStyle = "rgba(214, 173, 98, 0.8)";
  ctx.lineWidth = 2;
  ctx.strokeRect(136, 1010, 728, 150);
  ctx.fillStyle = "#7a5a22";
  ctx.font = `22px "Geist Mono", ui-monospace, monospace`;
  ctx.fillText("DEADLINE GUARDIAN · CHECKED IN CODE", 160, 1048);
  ctx.fillStyle = "#1c1a16";
  ctx.font = `30px "Tiro Devanagari Hindi"`;
  ctx.fillText("अंतिम तिथि 03.12.2026  ·  आज 4 दिन विलंब", 160, 1098);
  ctx.fillStyle = "#c6361c";
  ctx.font = `24px "Geist Mono", ui-monospace, monospace`;
  ctx.fillText("LATE · CONDONATION DRAFTED", 160, 1140);
  return c;
}

/** drei's default ease returns NaN for points that outlive maxAge on a long frame; clamp it. */
const safeEase = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return Math.sqrt(Math.max(0, 1 - (t - 1) * (t - 1)));
};

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const FRAG = /* glsl */ `
  uniform sampler2D tMessy;
  uniform sampler2D tClean;
  uniform sampler2D tTrail;
  uniform float uTime;
  uniform float uIntro;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  void main() {
    float tr = texture2D(tTrail, vUv).r;
    float n = fbm(vUv * vec2(5.0, 6.2) + vec2(uTime * 0.07, -uTime * 0.05));
    float m = tr * 1.35 + (n - 0.5) * 0.42 + uIntro;
    float reveal = smoothstep(0.40, 0.47, m);
    float rim = smoothstep(0.24, 0.40, m) * (1.0 - reveal);
    vec2 e = vec2(1.0 / 256.0, 0.0);
    vec2 grad = vec2(texture2D(tTrail, vUv + e.xy).r - texture2D(tTrail, vUv - e.xy).r,
                     texture2D(tTrail, vUv + e.yx).r - texture2D(tTrail, vUv - e.yx).r);
    vec3 a = texture2D(tMessy, vUv).rgb;
    vec3 b = texture2D(tClean, vUv - grad * 0.035).rgb;
    vec3 col = mix(a, b, reveal);
    col = mix(col, vec3(0.10, 0.08, 0.07), rim * 0.9);
    col += vec3(0.84, 0.66, 0.36) * pow(rim, 3.0) * 0.6;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function Plane({ textures }: { textures: { messy: THREE.Texture; clean: THREE.Texture } }) {
  const { viewport } = useThree();
  const [trail, onMove] = useTrailTexture({ size: 256, radius: 0.11, maxAge: 1400, interpolate: 2, smoothing: 0.25, intensity: 0.35, ease: safeEase });
  const mat = useRef<THREE.ShaderMaterial>(null);
  const lastMove = useRef(0);
  const uniforms = useMemo(
    () => ({
      tMessy: { value: textures.messy },
      tClean: { value: textures.clean },
      tTrail: { value: trail },
      uTime: { value: 0 },
      uIntro: { value: 0 },
    }),
    [textures, trail],
  );
  const ghost = useMemo(() => ({ uv: new THREE.Vector2() }), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (mat.current) mat.current.uniforms.uTime.value = t;
    // with no pointer for a while (or on touch), a ghost drop wanders so the effect is always alive
    if (performance.now() - lastMove.current > 1600) {
      ghost.uv.set(0.5 + Math.sin(t * 0.7) * 0.32, 0.5 + Math.sin(t * 1.1 + 1) * 0.36);
      onMove(ghost);
    }
  });

  return (
    <mesh
      scale={[viewport.width, viewport.height, 1]}
      onPointerMove={(e) => {
        lastMove.current = performance.now();
        onMove(e);
      }}
    >
      <planeGeometry />
      <shaderMaterial ref={mat} vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} />
    </mesh>
  );
}

export default function InkRevealScene({ active }: { active: boolean }) {
  const [textures, setTextures] = useState<{ messy: THREE.Texture; clean: THREE.Texture } | null>(null);
  useEffect(() => {
    let alive = true;
    void fontsReady(['44px "Kalam"', '30px "Tiro Devanagari Hindi"', '56px "Rozha One"']).then(() => {
      if (!alive) return;
      const mk = (cv: HTMLCanvasElement) => {
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace;
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.anisotropy = 8;
        return t;
      };
      setTextures({ messy: mk(messy()), clean: mk(clean()) });
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      orthographic
      camera={{ position: [0, 0, 5], zoom: 1 }}
      dpr={[1, 2]}
      flat
      style={{ position: "absolute", inset: 0, touchAction: "pan-y" }}
    >
      {textures && <Plane textures={textures} />}
    </Canvas>
  );
}
