"use client";

/*
 * Arara 3D (three.js): seis camisetas de verdade em volume, iluminadas por luz real.
 * A malha de cada peça é um plano subdividido "inflado" pela silhueta da camiseta,
 * então frente e costas se encontram na borda como uma peça de tecido com enchimento.
 * As texturas saem do mesmo desenho SVG do site (estampa, gola, pespontos).
 */

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { PRODUCTS, type ColorId } from "@/lib/catalog";
import { BODY, Tee } from "../Tee";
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
const SEG_X = 90;
const SEG_Y = 99;
const PUFF = 0.085; // espessura máxima de cada lado
const TEX_W = 1024;

/* ---------- geometria inflada pela silhueta ---------- */

function buildGeometry() {
  // mapa de altura: silhueta desfocada = distância aproximada até a borda
  const mw = 150;
  const mh = 165;
  const c = document.createElement("canvas");
  c.width = mw;
  c.height = mh;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const path = new Path2D(BODY);
  ctx.setTransform(mw / 600, 0, 0, mh / 660, 0, 0);
  ctx.filter = "blur(4px)";
  ctx.fillStyle = "#fff";
  ctx.fill(path);
  ctx.filter = "none";
  const data = ctx.getImageData(0, 0, mw, mh).data;
  const sample = (u: number, v: number) => {
    const x = Math.min(mw - 1, Math.max(0, Math.round(u * (mw - 1))));
    const y = Math.min(mh - 1, Math.max(0, Math.round(v * (mh - 1))));
    return data[(y * mw + x) * 4 + 3] / 255;
  };

  const geo = new THREE.PlaneGeometry(TEE_W, TEE_H, SEG_X, SEG_Y);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = 1 - uv.getY(i);
    const m = sample(u, v);
    // perfil arredondado: sobe rápido na borda e achata no meio
    const puff = Math.sqrt(Math.max(0, m)) * PUFF;
    // leve curvatura do corpo, como se estivesse vestida num cabide
    const x = pos.getX(i);
    const drape = -0.06 * x * x;
    pos.setZ(i, puff + drape * Math.min(1, m * 1.5));
  }
  geo.computeVertexNormals();
  return geo;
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
        const [f, b] = await Promise.all([rasterizeSvg(frontSvg, TEX_W), rasterizeSvg(backSvg, TEX_W)]);
        const toTex = (cv: HTMLCanvasElement) => {
          const t = new THREE.CanvasTexture(cv);
          t.colorSpace = THREE.SRGBColorSpace;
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

function TeeMesh({
  geometry,
  tex,
  index,
  onPick,
  sway,
}: {
  geometry: THREE.BufferGeometry;
  tex: TexPair;
  index: number;
  onPick: (i: number) => void;
  sway: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const matOut = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: tex.back,
        roughness: 0.88,
        sheen: 0.22,
        sheenRoughness: 0.75,
        sheenColor: new THREE.Color("#ffffff"),
        alphaTest: 0.5,
        transparent: false,
      }),
    [tex.back],
  );
  const matIn = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: tex.front,
        roughness: 0.88,
        sheen: 0.22,
        sheenRoughness: 0.75,
        sheenColor: new THREE.Color("#ffffff"),
        alphaTest: 0.5,
      }),
    [tex.front],
  );
  useEffect(
    () => () => {
      matOut.dispose();
      matIn.dispose();
    },
    [matOut, matIn],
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
      {/* lado de fora do anel: costas da camiseta, onde fica a estampa grande */}
      <mesh geometry={geometry} material={matOut} castShadow />
      {/* lado de dentro: frente, com a marca no peito */}
      <mesh geometry={geometry} material={matIn} rotation={[0, Math.PI, 0]} castShadow />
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
  const geometry = useMemo(() => buildGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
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
            <TeeMesh geometry={geometry} tex={textures[i]} index={i} onPick={onPick} sway={!reduce} />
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
          <directionalLight position={[2.4, 3.2, 3.6]} intensity={1.7} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-3, 1.4, -2.5]} intensity={0.9} color="#c9d2e8" />
          <directionalLight position={[0, -1, 3]} intensity={0.35} />
          <Ring items={items} textures={textures} stateRef={stateRef} onActive={onActive} onPick={onPick} reduce={reduce} />
          <ContactShadows position={[0, -TEE_H / 2 - 0.08, 0]} opacity={0.42} scale={5} blur={2.6} far={1.6} resolution={512} color="#0e1220" />
        </Canvas>
      )}
    </div>
  );
}
