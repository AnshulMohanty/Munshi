"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { drawPaper, fontsReady, makeCanvas, samplePoints, wrapLines } from "./canvas-text";
import { scrollState } from "@/lib/client/scroll";

/**
 * Hero: a spoken sentence (a brass waveform) turns into ink that writes a Hindi complaint
 * onto a sheet of court paper. Text is shaped by the browser, sampled into particle targets,
 * and cross-faded to a crisp texture once the ink lands.
 */

const PW = 2.1; // paper width in world units (A4 ratio)
const PH = PW * 1.4142;
const TW = 1024;
const TH = Math.round(TW * 1.4142);

const BODY = [
  "यह कि अभियुक्त ने परिवादी से ₹3,50,000/- की धनराशि उधार ली थी तथा उसे शीघ्र लौटाने का आश्वासन दिया था।",
  "यह कि उक्त ऋण के उन्मोचन हेतु अभियुक्त ने चेक संख्या 004517, दिनांक 10.09.2026, पंजाब नेशनल बैंक, हज़रतगंज पर आहरित कर जारी किया।",
  "यह कि उक्त चेक दिनांक 05.10.2026 को “अपर्याप्त निधि” टिप्पणी के साथ अनादरित होकर वापस आ गया।",
];

function buildTextCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(TW, TH);
  ctx.fillStyle = "#1d1a16";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.font = `64px "Rozha One"`;
  ctx.fillText("परिवाद पत्र", TW / 2, 300);
  ctx.font = `27px "Tiro Devanagari Hindi"`;
  ctx.fillText("अंतर्गत धारा 138 परक्राम्य लिखत अधिनियम, 1881", TW / 2, 352);
  ctx.textAlign = "left";
  ctx.font = `31px "Tiro Devanagari Hindi"`;
  let y = 450;
  BODY.forEach((p, i) => {
    const lines = wrapLines(ctx, `${i + 1}.  ${p}`, TW - 300);
    for (const l of lines) {
      ctx.fillText(l, 180, y);
      y += 52;
    }
    y += 22;
  });
  return c;
}

function buildPaperTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(TW, TH);
  drawPaper(ctx, TW, TH, { margin: 128, header: "न्यायालय श्रीमान मुख्य न्यायिक मजिस्ट्रेट, लखनऊ" });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const VERT = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uSize;
  uniform float uDpr;
  attribute vec3 aStart;
  attribute vec3 aTarget;
  attribute float aDelay;
  attribute float aSeed;
  varying float vT;
  vec3 hash3(float n) { return fract(sin(vec3(n, n + 1.0, n + 2.0)) * vec3(43758.5453, 22578.1459, 19642.349)); }
  void main() {
    float t = clamp((uProgress - aDelay) / 0.42, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 s = aStart;
    // the voice: a living waveform until the ink leaves it
    float env = smoothstep(-1.5, -0.6, s.x) * (1.0 - smoothstep(0.6, 1.5, s.x));
    s.y += sin(s.x * 7.0 + uTime * 6.0 + aSeed * 2.0) * 0.05 * env * (1.0 - t)
         + sin(s.x * 2.3 - uTime * 2.4) * 0.12 * env * (1.0 - t);
    vec3 p = mix(s, aTarget, t);
    vec3 n = hash3(aSeed * 91.7) - 0.5;
    float arc = sin(3.14159 * t);
    p += n * arc * vec3(0.9, 0.7, 0.5);
    p.z += arc * 0.45;
    vT = t;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uDpr * mix(1.9, 1.0, t) * (7.0 / -mv.z);
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uBrass;
  uniform vec3 uInk;
  uniform float uFade;
  varying float vT;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.12, d);
    vec3 col = mix(uBrass * 1.3, uInk, smoothstep(0.45, 1.0, vT));
    gl_FragColor = vec4(col, a * uFade * mix(1.0, 0.9, vT));
  }
`;

function Ink({ ready, textCanvas }: { ready: boolean; textCanvas: HTMLCanvasElement | null }) {
  const { gl } = useThree();
  const mat = useRef<THREE.ShaderMaterial>(null);
  const textMat = useRef<THREE.MeshBasicMaterial>(null);
  const started = useRef<number | null>(null);

  const geo = useMemo(() => {
    if (!textCanvas) return null;
    const ctx = textCanvas.getContext("2d")!;
    const mobile = typeof window !== "undefined" && window.innerWidth < 768;
    const pts = samplePoints(ctx, TW, TH, 3, mobile ? 5000 : 11000);
    let seedState = 1234567;
    const rand = () => ((seedState = (seedState * 16807) % 2147483647) / 2147483647);
    const n = pts.length / 2;
    const target = new Float32Array(n * 3);
    const start = new Float32Array(n * 3);
    const delay = new Float32Array(n);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const px = pts[i * 2];
      const py = pts[i * 2 + 1];
      const x = (px / TW - 0.5) * PW;
      const y = (0.5 - py / TH) * PH;
      target.set([x, y, 0.004], i * 3);
      // the waveform floats in front of the sheet
      const u = rand();
      const wx = -1.5 + u * 3;
      const amp = 0.28 * Math.exp(-Math.pow(wx * 0.9, 2)) * (0.6 + 0.4 * Math.sin(wx * 9));
      start.set([wx, -0.15 + (rand() - 0.5) * 2 * amp, 0.95 + (rand() - 0.5) * 0.04], i * 3);
      // ink lands left to right, line by line, as if being written
      delay[i] = 0.05 + (px / TW) * 0.45 + (py / TH) * 0.5;
      seed[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(start.slice(), 3));
    g.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
    g.setAttribute("aTarget", new THREE.BufferAttribute(target, 3));
    g.setAttribute("aDelay", new THREE.BufferAttribute(delay, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
    return g;
  }, [textCanvas]);

  const textTex = useMemo(() => {
    if (!textCanvas) return null;
    const t = new THREE.CanvasTexture(textCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [textCanvas]);

  const uniforms = useMemo(
    () => ({
      uProgress: { value: -0.7 },
      uTime: { value: 0 },
      uSize: { value: 2.3 },
      uDpr: { value: Math.min(gl.getPixelRatio(), 2) },
      uBrass: { value: new THREE.Color("#d6ad62") },
      uInk: { value: new THREE.Color("#1d1a16") },
      uFade: { value: 1 },
    }),
    [gl],
  );

  useFrame((state) => {
    if (!mat.current) return;
    const t = state.clock.elapsedTime;
    if (ready && started.current === null) started.current = t;
    const since = started.current === null ? 0 : t - started.current;
    // 1.6 s of voice, then 4 s of writing
    const p = started.current === null ? -0.7 : Math.min(1.55, -0.7 + since * 0.52);
    mat.current.uniforms.uProgress.value = p;
    mat.current.uniforms.uTime.value = t;
    const land = THREE.MathUtils.smoothstep(p, 1.25, 1.55);
    mat.current.uniforms.uFade.value = 1 - land * 0.96;
    if (textMat.current) textMat.current.opacity = land;
  });

  if (!geo || !textTex) return null;
  return (
    <>
      <mesh position={[0, 0, 0.003]}>
        <planeGeometry args={[PW, PH]} />
        <meshBasicMaterial ref={textMat} map={textTex} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      <points geometry={geo} frustumCulled={false}>
        <shaderMaterial ref={mat} vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} transparent depthWrite={false} />
      </points>
    </>
  );
}

function Sheet({ ready, textCanvas }: { ready: boolean; textCanvas: HTMLCanvasElement | null }) {
  const group = useRef<THREE.Group>(null);
  const paper = useMemo(() => (typeof document === "undefined" ? null : buildPaperTexture()), []);
  const { viewport } = useThree();
  const wide = viewport.aspect > 1.1;

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const px = state.pointer.x;
    const py = state.pointer.y;
    const scroll = Math.min(1.5, scrollState.y / Math.max(1, window.innerHeight));
    const t = state.clock.elapsedTime;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, (wide ? -0.32 : -0.12) + px * 0.16, 3, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0.1 - py * 0.1 + scroll * 0.35, 3, dt);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, 0.045 + px * 0.02, 3, dt);
    g.position.y = Math.sin(t * 0.6) * 0.04 + scroll * 1.4;
  });

  return (
    <group position={wide ? [1.62, -0.12, 0] : [0.7, 2.25, -1.4]} scale={wide ? 0.9 : 0.55}>
      <group ref={group}>
        {/* the sheet underneath, like a stapled set */}
        <mesh position={[0.06, -0.08, -0.03]} rotation={[0, 0, 0.025]}>
          <planeGeometry args={[PW, PH]} />
          <meshStandardMaterial color="#e9dfcb" roughness={0.95} />
        </mesh>
        <mesh>
          <planeGeometry args={[PW, PH]} />
          <meshStandardMaterial map={paper ?? undefined} roughness={0.9} metalness={0} />
        </mesh>
        <Ink ready={ready} textCanvas={textCanvas} />
      </group>
    </group>
  );
}

export default function HeroScene({ active = true }: { active?: boolean }) {
  const [textCanvas, setTextCanvas] = useState<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void fontsReady(['64px "Rozha One"', '31px "Tiro Devanagari Hindi"', '27px "Tiro Devanagari Hindi"']).then(() => {
      if (!alive) return;
      setTextCanvas(buildTextCanvas());
      setTimeout(() => alive && setReady(true), 500);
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
      <Sheet ready={ready} textCanvas={textCanvas} />
    </Canvas>
  );
}
