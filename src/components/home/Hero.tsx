"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PRODUCTS, PRICE_CENTS, formatBRL } from "@/lib/catalog";
import { ArrowRight, RotateIcon } from "../brand";
import { ChromeV } from "../ChromeV";
import { Tee } from "../Tee";
import type { RingItem, RingState } from "../three/TeeRing3D";

/* Cada peça do carrossel com uma cor diferente, como uma arara de drop. */
const RING: RingItem[] = [
  { slug: "estrela-da-manha", color: "preto" },
  { slug: "eis-me-aqui", color: "offwhite" },
  { slug: "nao-temas", color: "verde-musgo" },
  { slug: "sal-da-terra", color: "branco" },
  { slug: "graca-sobre-graca", color: "marrom" },
  { slug: "ide", color: "preto" },
];

const STEP = 360 / RING.length;
const ease = [0.16, 1, 0.3, 1] as const;

const TeeRing3D = dynamic(() => import("../three/TeeRing3D"), { ssr: false });

export function Hero() {
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const control = useRef<RingState>({ angle: 0, velocity: 0, target: null, dragging: false, moved: 0 });
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  const goTo = useCallback((i: number) => {
    const st = control.current;
    const current = -st.angle / STEP;
    const base = Math.round(current);
    let delta = i - (((base % RING.length) + RING.length) % RING.length);
    if (delta > RING.length / 2) delta -= RING.length;
    if (delta < -RING.length / 2) delta += RING.length;
    st.target = -(base + delta) * STEP;
    st.velocity = 0;
  }, []);

  const activeRef = useRef(0);
  const onActive = useCallback((i: number) => {
    activeRef.current = i;
    setActive(i);
  }, []);

  const onPick = useCallback(
    (i: number) => {
      if (control.current.moved > 6) return; // foi arraste, não clique
      if (i === activeRef.current) router.push(`/produto/${RING[i].slug}?cor=${RING[i].color}`);
      else goTo(i);
    },
    [router, goTo],
  );

  // arraste com inércia; ouvintes na janela para não roubar o clique da cena 3D
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    let last = e.clientX;
    let t = performance.now();
    const st = control.current;
    st.dragging = true;
    st.moved = 0;
    st.velocity = 0;
    st.target = null;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - last;
      const now = performance.now();
      st.angle += dx * 0.32;
      st.velocity = (dx * 0.32) / Math.max(0.001, (now - t) / 1000);
      st.moved += Math.abs(dx);
      last = ev.clientX;
      t = now;
    };
    const up = () => {
      st.dragging = false;
      if (performance.now() - t > 90) st.velocity = 0; // soltou parado
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const item = RING[active];
  const product = PRODUCTS.find((p) => p.slug === item.slug)!;

  return (
    <section
      aria-label="Drop 01: Estrela da Manhã"
      className="studio-sweep grain relative isolate flex min-h-[640px] flex-col overflow-hidden [height:calc(100svh-var(--header-h))] md:min-h-[720px]"
    >
      {/* cantos do pôster */}
      <div className="relative z-30 flex items-start justify-between px-5 pt-5 md:px-10 md:pt-8">
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease, delay: 0.2 }}
          className="display-tight text-[13px] leading-tight tracking-wide uppercase md:text-[15px]"
        >
          Drop 01
          <br />
          Estrela da Manhã
        </motion.p>
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease, delay: 0.3 }}
          className="display-tight text-right text-[13px] leading-tight tracking-wide uppercase md:text-[15px]"
        >
          Oversized 220 g
          <br />
          P ao XGG
        </motion.p>
      </div>

      <ChromeV className="absolute top-[64px] left-1/2 z-20 h-12 w-10 -translate-x-1/2 md:top-7 md:h-20 md:w-[70px]" />

      {/* frase atrás da arara */}
      <motion.h1
        initial={{ opacity: 0, letterSpacing: "0.04em" }}
        animate={{ opacity: 1, letterSpacing: "-0.02em" }}
        transition={{ duration: 1.4, ease }}
        className="display pointer-events-none absolute inset-x-0 top-[23%] z-0 px-3 text-center text-[clamp(3.1rem,13.6vw,10rem)] text-navy md:top-[18%] md:text-[clamp(4rem,10.2vw,10rem)]"
      >
        Vista o que
        <br />
        você crê
      </motion.h1>

      {/* arara 3D */}
      <div
        className="absolute inset-x-0 top-[13%] bottom-[clamp(96px,14vh,140px)] z-10 touch-pan-y select-none md:top-[16%]"
        onPointerDown={onPointerDown}
        style={{ cursor: "grab" }}
      >
        {/* enquanto a cena carrega, a peça da frente parada no lugar */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex items-end justify-center pb-[4%] transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}
        >
          <Tee
            color={RING[0].color}
            print={PRODUCTS[0].print}
            side="back"
            className="h-[62%] w-auto drop-shadow-[0_24px_22px_rgb(14_18_32/0.28)]"
          />
        </div>
        <TeeRing3D items={RING} stateRef={control} onActive={onActive} onPick={onPick} reduce={reduce} onReady={onReady} />
      </div>

      {/* rodapé do pôster */}
      <div className="absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 px-5 pb-5 md:px-10 md:pb-8">
        <div className="min-w-0" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={product.slug}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
              transition={{ duration: 0.45, ease }}
            >
              <p className="label text-ink-soft">{product.verseRef}</p>
              <p className="display mt-1.5 pt-1 text-[clamp(1.15rem,2.6vw,2.1rem)] leading-[1.02]">{product.name}</p>
              <p className="tabular mt-1 text-sm">{formatBRL(PRICE_CENTS)}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => goTo((active - 1 + RING.length) % RING.length)}
              className="label flex h-9 items-center rounded-full border border-line-strong px-4 transition-colors hover:bg-ink hover:text-bone"
              aria-label="Peça anterior"
            >
              Ant.
            </button>
            <button
              type="button"
              onClick={() => goTo((active + 1) % RING.length)}
              className="label flex h-9 items-center rounded-full border border-line-strong px-4 transition-colors hover:bg-ink hover:text-bone"
              aria-label="Próxima peça"
            >
              Próx.
            </button>
          </div>
        </div>

        <p className="label pointer-events-none absolute bottom-[clamp(64px,10vh,104px)] left-1/2 hidden -translate-x-1/2 items-center gap-2 text-ink-soft md:flex">
          <RotateIcon /> Arraste para girar
        </p>

        <Link
          href={`/produto/${item.slug}?cor=${item.color}`}
          className="label group flex shrink-0 items-center gap-3 rounded-full bg-ink px-6 py-4 text-bone transition-colors hover:bg-navy md:px-9 md:py-5"
        >
          Ver peça
          <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}
