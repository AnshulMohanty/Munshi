"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette, Noise } from "@react-three/postprocessing";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three-stdlib";
import { makeCanvas } from "./canvas-text";

/**
 * The archive: a walk down an endless record room of bastā — the red cloth bundles
 * Indian court files are tied in. Scroll moves the camera; one file waits at the end.
 */

export const archive = { p: 0 };

const LEN = 96; // corridor length
const SHELF_X = 2.05;
const LEVELS = [0.18, 0.78, 1.38, 1.98, 2.58];

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function clothTexture(): THREE.CanvasTexture {
  const S = 256;
  const [c, ctx] = makeCanvas(S, S);
  ctx.fillStyle = "#d8d0c8";
  ctx.fillRect(0, 0, S, S);
  const r = rng(11);
  // weave
  for (let y = 0; y < S; y += 2) {
    ctx.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`;
    ctx.fillRect(0, y, S, 1);
  }
  for (let x = 0; x < S; x += 2) {
    ctx.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.04})`;
    ctx.fillRect(x, 0, 1, S);
  }
  // creases and wear
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = `rgba(0,0,0,${0.04 + r() * 0.06})`;
    ctx.lineWidth = 1 + r() * 2;
    ctx.beginPath();
    const x = r() * S;
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + r() * 40 - 20, S * 0.3, x + r() * 40 - 20, S * 0.7, x + r() * 30 - 15, S);
    ctx.stroke();
  }
  // the tie: a thin twine crossing the bundle
  ctx.fillStyle = "rgba(240, 226, 196, 0.9)";
  ctx.fillRect(S * 0.49, 0, S * 0.022, S);
  ctx.fillRect(0, S * 0.49, S, S * 0.02);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const PALETTE = ["#8e1f1a", "#a3271d", "#7a1a19", "#b8382a", "#6b1716", "#9c3a2e", "#c9b9a2", "#8f2a22", "#5e1514"];

function Bundles({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tex = useMemo(() => clothTexture(), []);
  const geo = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.14), []);

  const { matrices, colors, n } = useMemo(() => {
    const r = rng(42);
    const m: THREE.Matrix4[] = [];
    const cols: THREE.Color[] = [];
    const o = new THREE.Object3D();
    for (const side of [-1, 1]) {
      for (const y of LEVELS) {
        let z = 6;
        while (z > -LEN) {
          const d = 0.42 + r() * 0.3; // along the corridor
          const h = 0.2 + r() * 0.16;
          const w = 0.62 + r() * 0.22; // depth into the shelf
          if (r() > 0.06) {
            // sometimes a bundle sits on another
            const stacked = r() > 0.72 ? 2 : 1;
            for (let k = 0; k < stacked; k++) {
              o.position.set(side * (SHELF_X + 0.02 + (r() - 0.5) * 0.08), y + h / 2 + k * (h * 0.95) + 0.03, z - d / 2);
              o.rotation.set((r() - 0.5) * 0.05, (r() - 0.5) * 0.16, (r() - 0.5) * 0.04);
              o.scale.set(w, h * (k ? 0.85 : 1), d);
              o.updateMatrix();
              m.push(o.matrix.clone());
              const c = new THREE.Color(PALETTE[Math.floor(r() * PALETTE.length)]);
              c.offsetHSL(0, 0, (r() - 0.5) * 0.08);
              cols.push(c);
            }
          }
          z -= d + 0.03 + r() * 0.05;
        }
      }
    }
    // loose piles on the floor between racks
    for (let i = 0; i < 70; i++) {
      const z = 4 - r() * (LEN - 8);
      const side = r() > 0.5 ? 1 : -1;
      const pile = 1 + Math.floor(r() * 4);
      for (let k = 0; k < pile; k++) {
        const h = 0.16 + r() * 0.1;
        o.position.set(side * (1.25 + r() * 0.3), h / 2 + k * h, z);
        o.rotation.set(0, r() * 0.8, 0);
        o.scale.set(0.6 + r() * 0.2, h, 0.45 + r() * 0.2);
        o.updateMatrix();
        m.push(o.matrix.clone());
        cols.push(new THREE.Color(PALETTE[Math.floor(r() * PALETTE.length)]));
      }
    }
    const lim = Math.min(m.length, count);
    return { matrices: m.slice(0, lim), colors: cols.slice(0, lim), n: lim };
  }, [count]);

  const ref = (im: THREE.InstancedMesh | null) => {
    if (!im || im.userData.ready) return;
    matrices.forEach((mx, i) => {
      im.setMatrixAt(i, mx);
      im.setColorAt(i, colors[i]);
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    im.userData.ready = true;
    mesh.current = im;
  };

  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]}>
      <meshStandardMaterial map={tex} roughness={0.92} metalness={0} />
    </instancedMesh>
  );
}

function Racks() {
  const boards = useMemo(() => {
    const m: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    for (const side of [-1, 1]) {
      for (const y of LEVELS) {
        o.position.set(side * SHELF_X, y, -LEN / 2 + 3);
        o.rotation.set(0, 0, 0);
        o.scale.set(0.95, 0.04, LEN + 6);
        o.updateMatrix();
        m.push(o.matrix.clone());
      }
      for (let z = 6; z > -LEN; z -= 3) {
        for (const dx of [-0.45, 0.45]) {
          o.position.set(side * SHELF_X + dx, 1.5, z);
          o.scale.set(0.06, 3.1, 0.06);
          o.updateMatrix();
          m.push(o.matrix.clone());
        }
      }
    }
    return m;
  }, []);
  const ref = (im: THREE.InstancedMesh | null) => {
    if (!im || im.userData.ready) return;
    boards.forEach((mx, i) => im.setMatrixAt(i, mx));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.userData.ready = true;
  };
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, boards.length]}>
      <boxGeometry />
      <meshStandardMaterial color="#2a1e15" roughness={0.8} />
    </instancedMesh>
  );
}

function Bulbs() {
  const zs = useMemo(() => Array.from({ length: 9 }, (_, i) => 2 - i * 11), []);
  return (
    <>
      {zs.map((z) => (
        <group key={z} position={[0, 3.05, z]}>
          <mesh>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshBasicMaterial color="#ffd58a" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 1, 4]} />
            <meshBasicMaterial color="#111" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function dot(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(32, 32);
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.5)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function Dust() {
  const ref = useRef<THREE.Points>(null);
  const map = useMemo(() => dot(), []);
  const geo = useMemo(() => {
    const n = 1800;
    const r = rng(9);
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([(r() - 0.5) * 3.6, r() * 3.2, -r() * 40], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  useFrame((state) => {
    if (!ref.current) return;
    const cz = state.camera.position.z;
    ref.current.position.z = cz + 4;
    ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.05) * 0.05;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.05;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.035} map={map} color="#ffdca0" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

/** The one file at the end of the corridor, lit like it matters. */
function TheFile() {
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (glow.current) glow.current.opacity = THREE.MathUtils.smoothstep(archive.p, 0.78, 1) * 0.9;
  });
  return (
    <group position={[0, 0, -LEN + 2]}>
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[1.6, 0.06, 1]} />
        <meshStandardMaterial color="#3a2a1d" roughness={0.6} />
      </mesh>
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]}>
          <boxGeometry args={[0.06, 0.4, 0.9]} />
          <meshStandardMaterial color="#2a1e15" />
        </mesh>
      ))}
      <mesh position={[0, 0.58, 0]} rotation={[0, 0.2, 0]}>
        <boxGeometry args={[0.7, 0.24, 0.5]} />
        <meshStandardMaterial color="#b0301f" roughness={0.85} emissive="#5a1408" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 0.58, 0]} rotation={[0, 0.2, 0]} scale={1.04}>
        <boxGeometry args={[0.7, 0.24, 0.5]} />
        <meshBasicMaterial ref={glow} color="#ffcf7a" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.2, 0.5]} intensity={14} distance={6} decay={1.5} color="#ffd9a0" />
    </group>
  );
}

const _look = new THREE.Vector3();

function Rig() {
  const { camera } = useThree();
  const lamp = useRef<THREE.PointLight>(null);
  const s = useRef({ p: 0 });
  useFrame((state, dt) => {
    // a phone held upright needs a wider lens to see both racks
    const cam = camera as THREE.PerspectiveCamera;
    const fov = state.size.width < state.size.height ? 78 : 55;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    s.current.p = THREE.MathUtils.damp(s.current.p, archive.p, 5, dt);
    const p = s.current.p;
    const t = state.clock.elapsedTime;
    const ease = p < 0.85 ? p / 0.85 : 1;
    const z = THREE.MathUtils.lerp(8, -LEN + 5.2, 1 - Math.pow(1 - ease, 1.35));
    const settle = THREE.MathUtils.smoothstep(p, 0.82, 1);
    camera.position.set(
      Math.sin(z * 0.08) * 0.35 * (1 - settle) + Math.sin(t * 0.3) * 0.02,
      THREE.MathUtils.lerp(1.6 + Math.sin(z * 0.6) * 0.025, 1.45, settle),
      z,
    );
    _look.set(Math.sin(z * 0.06 + 1) * 0.6 * (1 - settle), THREE.MathUtils.lerp(1.4, 0.6, settle), z - 6 + settle * 2.4);
    camera.lookAt(_look);
    if (lamp.current) lamp.current.position.set(camera.position.x, 2.7, z - 2.5);
  });
  return <pointLight ref={lamp} intensity={9} distance={9} decay={1.6} color="#ffc98a" />;
}

export default function ArchiveScene({ active, rich }: { active: boolean; rich: boolean }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={rich ? [1, 1.5] : [1, 1]}
      camera={{ position: [0, 1.6, 8], fov: 55, near: 0.05, far: 60 }}
      gl={{ antialias: !rich, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={["#0b0a0a"]} />
      <fogExp2 attach="fog" args={["#0b0a0a", 0.085]} />
      <hemisphereLight args={["#ffe2c0", "#1a0f0a", 0.35]} />
      <ambientLight intensity={0.12} />
      <Rig />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -LEN / 2]}>
        <planeGeometry args={[8, LEN + 20]} />
        <meshStandardMaterial color="#14100d" roughness={0.75} />
      </mesh>
      <Racks />
      <Bundles count={rich ? 5200 : 2400} />
      <Bulbs />
      <Dust />
      <TheFile />
      {rich && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.8} intensity={0.6} />
          <Noise opacity={0.045} />
          <Vignette offset={0.28} darkness={0.75} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
