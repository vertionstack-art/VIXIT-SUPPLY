"use client";

/*
 * Arara 3D (three.js): seis camisetas modeladas no Blender (tools/blender/build_tee.py),
 * com moldes de frente e costas costurados e caídos num manequim por simulação de tecido.
 * As texturas saem do mesmo desenho SVG do site (estampa, pespontos), mapeadas nos moldes.
 */

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { COLORS, PRODUCTS, type ColorId } from "@/lib/catalog";
import { Tee } from "../Tee";
import { rasterizeSvg } from "./rasterize";

export type RingItem = { slug: string; color: ColorId };

/* Estado do giro compartilhado com a página (arraste e botões). Ângulos em graus. */
export type RingState = {
  angle: number;
  velocity: number;
  target: number | null;
  dragging: boolean;
  moved: number;
};
export type RingControl = MutableRefObject<RingState>;

const TEE_W = 1; // 600 px do desenho
const TEE_H = (660 / 600) * TEE_W;
const TEX_W = 1024;

/* ---------- modelo do Blender ---------- */

const MODEL_URL = "/models/tee.glb";
useGLTF.preload(MODEL_URL);

type TeeGeo = {
  front: THREE.BufferGeometry;
  back: THREE.BufferGeometry;
  /* o arquivo comprimido guarda escala e posição no nó, não nos vértices */
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
};

function useTeeGeometry(): TeeGeo {
  const { scene } = useGLTF(MODEL_URL);
  return useMemo(() => {
    const out: Partial<TeeGeo> = {};
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const name = (Array.isArray(m.material) ? m.material[0] : m.material).name;
      if (!out.position) {
        out.position = new THREE.Vector3();
        out.quaternion = new THREE.Quaternion();
        out.scale = new THREE.Vector3();
        m.matrixWorld.decompose(out.position, out.quaternion, out.scale);
      }
      if (name.includes("front")) out.front = m.geometry;
      else if (name.includes("back")) out.back = m.geometry;
    });
    if (!out.front || !out.back) throw new Error("tee.glb sem os moldes VX_front/VX_back");
    return out as TeeGeo;
  }, [scene]);
}

/* ---------- texturas a partir do SVG ---------- */

type TexPair = { front: THREE.Texture; back: THREE.Texture };

function useTeeTextures(items: RingItem[], holder: MutableRefObject<HTMLDivElement | null>) {
  const [textures, setTextures] = useState<TexPair[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const made: THREE.Texture[] = [];
    (async () => {
      await document.fonts.ready;
      const root = holder.current;
      if (!root) return;
      const out: TexPair[] = [];
      for (let i = 0; i < items.length; i++) {
        const svgs = root.querySelectorAll<SVGSVGElement>(`[data-tex="${i}"] > svg`);
        const [frontSvg, backSvg] = [svgs[0], svgs[1]];
        const bg = COLORS[items[i].color].fabric;
        const [f, b] = await Promise.all([rasterizeSvg(frontSvg, TEX_W, bg), rasterizeSvg(backSvg, TEX_W, bg)]);
        const toTex = (cv: HTMLCanvasElement) => {
          const t = new THREE.CanvasTexture(cv);
          t.colorSpace = THREE.SRGBColorSpace;
          t.flipY = false; // UV do glTF já vem com a origem no topo
          t.anisotropy = 8;
          made.push(t);
          return t;
        };
        out.push({ front: toTex(f), back: toTex(b) });
      }
      if (!cancelled) setTextures(out);
    })().catch((err) => console.error("Texturas 3D:", err));
    return () => {
      cancelled = true;
      made.forEach((t) => t.dispose());
    };
  }, [items, holder]);

  return textures;
}

/* ---------- uma camiseta ---------- */

function fabricMaterial(map: THREE.Texture, dark: boolean) {
  return new THREE.MeshPhysicalMaterial({
    map,
    // tecido escuro absorve mais luz: escurece a cor base para o preto não virar cinza
    color: new THREE.Color().setScalar(dark ? 0.62 : 1),
    roughness: 0.92,
    sheen: dark ? 0.08 : 0.2,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color("#ffffff"),
  });
}

function TeeMesh({
  geo,
  tex,
  color,
  index,
  onPick,
  sway,
}: {
  geo: TeeGeo;
  tex: TexPair;
  color: ColorId;
  index: number;
  onPick: (i: number) => void;
  sway: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const c = COLORS[color];
  const mats = useMemo(() => {
    const inside = new THREE.MeshStandardMaterial({
      color: new THREE.Color(c.fabric).multiplyScalar(c.dark ? 0.5 : 0.62),
      roughness: 1,
      side: THREE.BackSide,
    });
    return { front: fabricMaterial(tex.front, c.dark), back: fabricMaterial(tex.back, c.dark), inside };
  }, [tex.front, tex.back, c.fabric, c.dark]);
  useEffect(
    () => () => {
      mats.front.dispose();
      mats.back.dispose();
      mats.inside.dispose();
    },
    [mats],
  );

  useFrame(({ clock }) => {
    if (!ref.current || !sway) return;
    const t = clock.elapsedTime + index * 1.7;
    ref.current.rotation.z = Math.sin(t * 0.8) * 0.012;
    ref.current.rotation.x = Math.sin(t * 0.6) * 0.02;
  });

  const [hover, setHover] = useState(false);
  useEffect(() => {
    document.body.style.cursor = hover ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hover]);

  return (
    <group
      ref={ref}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onPick(index);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
    >
      {/* virada de costas para fora do anel: a estampa grande fica à vista */}
      <group rotation={[0, Math.PI, 0]}>
        <group position={geo.position} quaternion={geo.quaternion} scale={geo.scale}>
        <mesh geometry={geo.front} material={mats.front} castShadow receiveShadow />
        <mesh geometry={geo.back} material={mats.back} castShadow receiveShadow />
        {/* avesso da malha, visto pela gola e pela barra */}
        <mesh geometry={geo.front} material={mats.inside} />
        <mesh geometry={geo.back} material={mats.inside} />
        </group>
      </group>
    </group>
  );
}

/* ---------- anel ---------- */

const AUTO_SPEED = 9; // graus por segundo
const DEG = Math.PI / 180;

function Ring({
  items,
  textures,
  stateRef,
  onActive,
  onPick,
  reduce,
}: {
  items: RingItem[];
  textures: TexPair[];
  stateRef: RingControl;
  onActive: (i: number) => void;
  onPick: (i: number) => void;
  reduce: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const geo = useTeeGeometry();
  const { size, camera } = useThree();
  const step = 360 / items.length;
  const radius = 1.32;
  const lastActive = useRef(-1);

  // câmera recua em telas estreitas para o anel caber
  useEffect(() => {
    const aspect = size.width / size.height;
    const cam = camera as THREE.PerspectiveCamera;
    const z = aspect < 1 ? 5.4 + (1 - aspect) * 4.2 : aspect < 1.6 ? 4.2 : 3.75;
    cam.position.set(0, 0.42, z);
    cam.lookAt(0, -0.05, 0);
    cam.updateProjectionMatrix();
  }, [size, camera]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const st = stateRef.current;
    if (!st.dragging) {
      if (st.target !== null) {
        const diff = st.target - st.angle;
        st.angle += diff * Math.min(1, dt * 7);
        if (Math.abs(diff) < 0.05) {
          st.angle = st.target;
          st.target = null;
        }
      } else if (Math.abs(st.velocity) > 0.5) {
        st.angle += st.velocity * dt;
        st.velocity *= Math.pow(0.04, dt);
      } else if (!reduce) {
        st.angle -= AUTO_SPEED * dt;
      }
    }
    if (group.current) group.current.rotation.y = st.angle * DEG;
    const idx = ((Math.round(-st.angle / step) % items.length) + items.length) % items.length;
    if (idx !== lastActive.current) {
      lastActive.current = idx;
      onActive(idx);
    }
  });

  return (
    <group ref={group} position={[0, 0.02, 0]}>
      {items.map((it, i) => {
        const a = i * step * DEG;
        return (
          <group key={it.slug} position={[Math.sin(a) * radius, 0, Math.cos(a) * radius]} rotation={[0, a, 0]}>
            <TeeMesh geo={geo} tex={textures[i]} color={it.color} index={i} onPick={onPick} sway={!reduce} />
          </group>
        );
      })}
    </group>
  );
}

/* ---------- componente público ---------- */

export default function TeeRing3D({
  items,
  stateRef,
  onActive,
  onPick,
  reduce,
  onReady,
}: {
  items: RingItem[];
  stateRef: RingControl;
  onActive: (i: number) => void;
  onPick: (i: number) => void;
  reduce: boolean;
  onReady?: () => void;
}) {
  const holder = useRef<HTMLDivElement | null>(null);
  const textures = useTeeTextures(items, holder);
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // pausa a renderização quando a primeira tela sai da vista
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (textures) onReady?.();
  }, [textures, onReady]);

  return (
    <div ref={wrap} className="absolute inset-0">
      {/* desenhos usados como textura, fora da tela */}
      <div ref={holder} aria-hidden="true" className="pointer-events-none fixed top-0 -left-[9999px] w-[600px] opacity-0">
        {items.map((it, i) => {
          const p = PRODUCTS.find((x) => x.slug === it.slug)!;
          return (
            <div key={it.slug} data-tex={i}>
              <Tee color={it.color} print={p.print} side="front" flat className="h-[660px] w-[600px]" />
              <Tee color={it.color} print={p.print} side="back" flat className="h-[660px] w-[600px]" />
            </div>
          );
        })}
      </div>

      {textures && (
        <Canvas
          shadows
          flat
          dpr={[1, 2]}
          frameloop={visible ? "always" : "never"}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          camera={{ fov: 30, near: 0.1, far: 30, position: [0, 0.42, 3.9] }}
          onPointerMissed={() => undefined}
          className="!absolute inset-0 animate-[fade-in_0.9s_cubic-bezier(0.16,1,0.3,1)_both]"
        >
          <fog attach="fog" args={["#e6e5e0", 4.6, 9.5]} />
          <hemisphereLight args={["#ffffff", "#b9b6ad", 1.05]} />
          <directionalLight position={[2.4, 3.2, 3.6]} intensity={1.7} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} />
          <directionalLight position={[-3, 1.4, -2.5]} intensity={0.9} color="#c9d2e8" />
          <directionalLight position={[0, -1, 3]} intensity={0.35} />
          <Suspense fallback={null}>
          <Ring items={items} textures={textures} stateRef={stateRef} onActive={onActive} onPick={onPick} reduce={reduce} />
          </Suspense>
          <ContactShadows position={[0, -TEE_H / 2 - 0.08, 0]} opacity={0.42} scale={5} blur={2.6} far={1.6} resolution={512} color="#0e1220" />
        </Canvas>
      )}
    </div>
  );
}
