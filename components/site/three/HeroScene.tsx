"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { drawPaper, makeCanvas } from "./canvas-text";
import { scrollState } from "@/lib/client/scroll";

/**
 * Hero: a munshi's fountain pen writes a Section 138 complaint by hand, line by line, in
 * Devanagari, on court paper — and the advocate's stamp comes down at the end.
 * The writing is real browser-shaped text, revealed under the moving nib.
 */

const PW = 2.1; // paper width in world units (A4)
const PH = PW * 1.4142;
const TW = 1024;
const TH = Math.round(TW * 1.4142);
const MS = 0.5; // reveal-mask scale
const INK = "#1d2a52"; // blue-black, the munshi's ink

interface Line {
  text: string;
  size: number;
  y: number;
  x?: number;
  align?: "center" | "left";
  bold?: boolean;
  underline?: boolean;
  x0: number;
  x1: number;
}

const LINES: Omit<Line, "x0" | "x1">[] = [
  { text: "न्यायालय श्रीमान मुख्य न्यायिक मजिस्ट्रेट, लखनऊ", size: 30, y: 150, align: "center" },
  { text: "परिवाद पत्र", size: 64, y: 252, align: "center", bold: true, underline: true },
  { text: "अन्तर्गत धारा 138 परक्राम्य लिखत अधिनियम, 1881", size: 28, y: 312, align: "center" },
  { text: "रमेश गुप्ता . . . . . . . . . . परिवादी", size: 33, y: 412, x: 170 },
  { text: "बनाम", size: 31, y: 470, align: "center" },
  { text: "सुरेश वर्मा . . . . . . . . . . अभियुक्त", size: 33, y: 528, x: 170 },
  { text: "महोदय,", size: 33, y: 618, x: 170 },
  { text: "1. यह कि अभियुक्त ने परिवादी से ₹3,50,000/- उधार लिए।", size: 31, y: 684, x: 170 },
  { text: "2. यह कि चेक सं. 004517, दि. 10.09.2026 अनादरित हुआ।", size: 31, y: 750, x: 170 },
  { text: "3. यह कि नोटिस 14.10.2026 को भेजा, 18.10.2026 को तामील हुआ।", size: 31, y: 816, x: 170 },
  { text: "4. अतः अभियुक्त को धारा 138 में दण्डित किया जाए।", size: 31, y: 882, x: 170 },
  { text: "अं. मिश्रा", size: 50, y: 1010, x: 640, bold: true },
];

const font = (l: { size: number; bold?: boolean }) => `${l.bold ? 700 : 400} ${l.size}px "Kalam"`;

function buildInk(): { canvas: HTMLCanvasElement; lines: Line[] } {
  const [c, ctx] = makeCanvas(TW, TH);
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.textBaseline = "alphabetic";
  const lines: Line[] = LINES.map((l, i) => {
    ctx.font = font(l);
    const w = ctx.measureText(l.text).width;
    const x0 = l.align === "center" ? (TW - w) / 2 : (l.x ?? 170);
    const dy = Math.sin(i * 2.3) * 2; // a hand is never perfectly level
    ctx.globalAlpha = 0.94;
    ctx.fillText(l.text, x0, l.y + dy);
    ctx.globalAlpha = 1;
    if (l.underline) {
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x0 - 6, l.y + 14);
      ctx.bezierCurveTo(x0 + w * 0.3, l.y + 18, x0 + w * 0.7, l.y + 11, x0 + w + 8, l.y + 15);
      ctx.stroke();
    }
    return { ...l, x0: x0 - 8, x1: x0 + w + 10 };
  });
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(630, 1026);
  ctx.bezierCurveTo(700, 1040, 780, 1018, 860, 1030);
  ctx.stroke();
  return { canvas: c, lines };
}

function buildStamp(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(420, 220);
  const violet = "rgba(84, 54, 168, 0.92)";
  ctx.strokeStyle = violet;
  ctx.fillStyle = violet;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(10, 10, 400, 200, 18);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(22, 22, 376, 176, 12);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = `44px "Tiro Devanagari Hindi"`;
  ctx.fillText("अंजलि मिश्रा", 210, 86);
  ctx.font = `30px "Tiro Devanagari Hindi"`;
  ctx.fillText("अधिवक्ता", 210, 130);
  ctx.font = `24px "Tiro Devanagari Hindi"`;
  ctx.fillText("दीवानी न्यायालय, लखनऊ", 210, 172);
  // rubber stamps never ink evenly
  ctx.globalCompositeOperation = "destination-out";
  let s = 3;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    ctx.globalAlpha = 0.3 + r() * 0.6;
    ctx.beginPath();
    ctx.arc(r() * 420, r() * 220, 0.5 + r() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

const INK_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const INK_FRAG = /* glsl */ `
  uniform sampler2D tInk; uniform sampler2D tMask; varying vec2 vUv;
  void main(){
    vec4 ink = texture2D(tInk, vUv);
    float m = texture2D(tMask, vUv).r;
    gl_FragColor = vec4(ink.rgb, ink.a * m);
  }
`;

/** A fountain pen built in code: Munshi's nib on a black lacquer body with a brass band and clip. */
function Pen({ penRef }: { penRef: React.RefObject<THREE.Group | null> }) {
  const nib = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-14, 0);
    sh.lineTo(14, 0);
    sh.quadraticCurveTo(13, -13, 0, -26);
    sh.quadraticCurveTo(-13, -13, -14, 0);
    const hole = new THREE.Path();
    hole.absarc(0, -9, 2.6, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    const slit = new THREE.Path();
    slit.moveTo(-0.7, -11);
    slit.lineTo(0.7, -11);
    slit.lineTo(0.35, -24);
    slit.lineTo(-0.35, -24);
    slit.lineTo(-0.7, -11);
    sh.holes.push(slit);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.4, bevelSegments: 2, curveSegments: 18 });
    g.translate(0, 26, -0.7);
    g.scale(0.0042, 0.0042, 0.0042);
    return g;
  }, []);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.5, -0.32, 0.8).normalize()), []);
  return (
    <group ref={penRef}>
      <group quaternion={q}>
        <mesh geometry={nib}>
          <meshStandardMaterial color="#e2bb6e" metalness={1} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.05, 0.036, 0.2, 32]} />
          <meshStandardMaterial color="#0f0e10" metalness={0.3} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.305, 0]}>
          <cylinderGeometry args={[0.058, 0.058, 0.03, 32]} />
          <meshStandardMaterial color="#d6ad62" metalness={1} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.062, 0.058, 0.92, 32]} />
          <meshStandardMaterial color="#141215" metalness={0.4} roughness={0.18} />
        </mesh>
        <mesh position={[0, 1.24, 0]}>
          <sphereGeometry args={[0.062, 32, 16]} />
          <meshStandardMaterial color="#141215" metalness={0.4} roughness={0.18} />
        </mesh>
        <mesh position={[0, 1.0, 0.07]}>
          <boxGeometry args={[0.018, 0.42, 0.012]} />
          <meshStandardMaterial color="#d6ad62" metalness={1} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

type Ink = { canvas: HTMLCanvasElement; lines: Line[] };

function Writing({ ready, ink }: { ready: boolean; ink: Ink | null }) {
  const penRef = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const stampRef = useRef<THREE.Mesh>(null);
  const started = useRef<number | null>(null);

  const [mask] = useState(() => {
    const [c, ctx] = makeCanvas(TW * MS, TH * MS);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, c.width, c.height);
    return { ctx, t: new THREE.CanvasTexture(c) };
  });
  // drawn into every frame, so it is reached through a ref
  const maskRef = useRef(mask);
  const inkTex = useMemo(() => {
    if (!ink) return null;
    const t = new THREE.CanvasTexture(ink.canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [ink]);
  const stampTex = useMemo(() => {
    if (!ink) return null;
    const t = new THREE.CanvasTexture(buildStamp());
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [ink]);
  const shadowTex = useMemo(() => {
    const [c, ctx] = makeCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(0,0,0,0.55)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  const uniforms = useMemo(() => ({ tInk: { value: inkTex }, tMask: { value: mask.t } }), [inkTex, mask.t]);

  // each line takes time in proportion to its width; the pen lifts between lines
  const plan = useMemo(() => {
    if (!ink) return null;
    const SPEED = 1150;
    let t = 0;
    return ink.lines.map((l) => {
      const p = { l, start: t, end: t + (l.x1 - l.x0) / SPEED };
      t = p.end + 0.16;
      return p;
    });
  }, [ink]);

  const targetRef = useRef(new THREE.Vector3());

  useFrame((state) => {
    if (!plan || !penRef.current) return;
    const now = state.clock.elapsedTime;
    if (ready && started.current === null) started.current = now + 0.4;
    const t = started.current === null ? -1 : now - started.current;
    const total = plan[plan.length - 1].end;
    let px = plan[0].l.x0;
    let py = plan[0].l.y;
    let lift = 0.12;
    const mk = maskRef.current;
    const target = targetRef.current;
    if (t >= 0) {
      mk.ctx.fillStyle = "#fff";
      for (let i = 0; i < plan.length; i++) {
        const p = plan[i];
        const top = (p.l.y - p.l.size * 1.15) * MS;
        const h = p.l.size * 1.75 * MS;
        if (t >= p.end) {
          mk.ctx.fillRect(p.l.x0 * MS, top, (p.l.x1 - p.l.x0) * MS, h);
          px = p.l.x1;
          py = p.l.y;
          lift = 0.1;
          continue;
        }
        if (t >= p.start) {
          const x = p.l.x0 + (p.l.x1 - p.l.x0) * ((t - p.start) / (p.end - p.start));
          mk.ctx.fillRect(p.l.x0 * MS, top, (x - p.l.x0) * MS, h);
          px = x;
          py = p.l.y - p.l.size * 0.28 + Math.sin(t * 46) * p.l.size * 0.22;
          lift = 0.004 + Math.abs(Math.sin(t * 23)) * 0.012;
        } else {
          const prev = plan[i - 1];
          const k = prev ? Math.min(1, (t - prev.end) / 0.16) : 1;
          px = prev ? THREE.MathUtils.lerp(prev.l.x1, p.l.x0, k) : p.l.x0;
          py = prev ? THREE.MathUtils.lerp(prev.l.y, p.l.y, k) : p.l.y;
          lift = 0.05;
        }
        break;
      }
      mk.t.needsUpdate = true;
      if (stampRef.current) {
        const s = THREE.MathUtils.clamp((t - total - 0.45) / 0.18, 0, 1);
        (stampRef.current.material as THREE.MeshBasicMaterial).opacity = s * 0.9;
        stampRef.current.scale.setScalar(1.3 - 0.3 * s);
      }
    }
    // after the stamp the pen is set down beside the page
    const rest = t > total + 0.3 ? Math.min(1, (t - total - 0.3) / 0.8) : 0;
    const wx = THREE.MathUtils.lerp((px / TW - 0.5) * PW, 0.82, rest);
    const wy = THREE.MathUtils.lerp((0.5 - py / TH) * PH, -1.2, rest);
    target.set(wx, wy, 0.006 + lift + rest * 0.12);
    const pen = penRef.current;
    if (t < 0) pen.position.copy(target);
    else pen.position.lerp(target, 0.5);
    if (shadow.current) {
      shadow.current.position.set(pen.position.x + 0.16 + pen.position.z * 0.8, pen.position.y - 0.14, 0.002);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.35 - pen.position.z * 0.8);
    }
  });

  if (!inkTex || !stampTex) return null;
  return (
    <>
      <mesh position={[0, 0, 0.003]}>
        <planeGeometry args={[PW, PH]} />
        <shaderMaterial vertexShader={INK_VERT} fragmentShader={INK_FRAG} uniforms={uniforms} transparent depthWrite={false} />
      </mesh>
      <mesh ref={stampRef} position={[(820 / TW - 0.5) * PW, (0.5 - 1140 / TH) * PH, 0.004]} rotation={[0, 0, -0.07]}>
        <planeGeometry args={[0.84, 0.44]} />
        <meshBasicMaterial map={stampTex} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={shadow} scale={[0.5, 0.22, 1]} rotation={[0, 0, -0.5]}>
        <planeGeometry />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <Pen penRef={penRef} />
    </>
  );
}

function Sheet({ ready, ink }: { ready: boolean; ink: Ink | null }) {
  const group = useRef<THREE.Group>(null);
  const paper = useMemo(() => {
    if (typeof document === "undefined") return null;
    const [c, ctx] = makeCanvas(TW, TH);
    drawPaper(ctx, TW, TH, { margin: 128 });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);
  const { viewport } = useThree();
  const wide = viewport.aspect > 1.1;

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const scroll = Math.min(1.5, scrollState.y / Math.max(1, window.innerHeight));
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, (wide ? -0.3 : -0.1) + state.pointer.x * 0.12, 3, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.12 - state.pointer.y * 0.08 + scroll * 0.35, 3, dt);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, 0.04 + state.pointer.x * 0.015, 3, dt);
    g.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.03 + scroll * 1.4;
  });

  return (
    <group position={wide ? [1.62, 0.1, 0] : [0.7, 2.25, -1.4]} scale={wide ? 0.84 : 0.55}>
      <group ref={group}>
        <mesh position={[0.06, -0.08, -0.03]} rotation={[0, 0, 0.025]}>
          <planeGeometry args={[PW, PH]} />
          <meshStandardMaterial color="#e9dfcb" roughness={0.95} />
        </mesh>
        <mesh>
          <planeGeometry args={[PW, PH]} />
          <meshStandardMaterial map={paper ?? undefined} roughness={0.9} metalness={0} />
        </mesh>
        <Writing ready={ready} ink={ink} />
      </group>
    </group>
  );
}

export default function HeroScene({ active = true }: { active?: boolean }) {
  const [ink, setInk] = useState<Ink | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = (f: string, sample: string) => document.fonts?.load(f, sample).catch(() => null);
    void Promise.all([
      load('400 31px "Kalam"', "परिवाद पत्र"),
      load('700 50px "Kalam"', "परिवाद पत्र"),
      load('400 31px "Kalam"', "₹3,50,000 1."),
      load('30px "Tiro Devanagari Hindi"', "अधिवक्ता"),
    ]).then(() => {
      if (!alive) return;
      setInk(buildInk());
      setTimeout(() => alive && setReady(true), 300);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 7.2], fov: 30 }}
      flat
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
    >
      <ambientLight intensity={2.1} color="#fff8ee" />
      <spotLight position={[-2.5, 4.5, 6]} angle={0.55} penumbra={1} intensity={40} color="#ffe6bd" />
      <pointLight position={[3, -2.5, 2.5]} intensity={3} color="#ff9a6a" />
      <Environment resolution={128}>
        <Lightformer intensity={3} position={[0, 4, 3]} scale={[8, 2, 1]} color="#fff1d6" />
        <Lightformer intensity={1.5} position={[-4, 0, 2]} scale={[2, 6, 1]} color="#ffd9a0" />
        <Lightformer intensity={0.8} position={[4, -2, 2]} scale={[3, 3, 1]} color="#ff9a6a" />
      </Environment>
      <Sheet ready={ready} ink={ink} />
    </Canvas>
  );
}
