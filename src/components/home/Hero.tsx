"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PRODUCTS, PRICE_CENTS, formatBRL, type ColorId } from "@/lib/catalog";
import { ArrowRight, RotateIcon } from "../brand";
import { ChromeV } from "../ChromeV";
import { Tee } from "../Tee";

/* Cada peça do carrossel com uma cor diferente, como uma arara de drop. */
const RING: { slug: string; color: ColorId }[] = [
  { slug: "estrela-da-manha", color: "preto" },
  { slug: "eis-me-aqui", color: "offwhite" },
  { slug: "nao-temas", color: "verde-musgo" },
  { slug: "sal-da-terra", color: "branco" },
  { slug: "graca-sobre-graca", color: "marrom" },
  { slug: "ide", color: "preto" },
];

const STEP = 360 / RING.length;
const AUTO_SPEED = 9; // graus por segundo
const ease = [0.16, 1, 0.3, 1] as const;

export function Hero() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const ringRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const angle = useRef(0);
  const velocity = useRef(0);
  const drag = useRef<{ x: number; last: number; t: number; moved: number } | null>(null);
  const target = useRef<number | null>(null);
  const [active, setActive] = useState(0);

  const paint = useCallback(() => {
    const a = angle.current;
    if (ringRef.current) ringRef.current.style.transform = `translateZ(calc(var(--r) * -1)) rotateX(-4deg) rotateY(${a}deg)`;
    itemRefs.current.forEach((el, i) => {
      if (!el) return;
      const rel = ((((i * STEP + a) % 360) + 540) % 360) - 180; // -180..180, 0 = de frente
      const facing = Math.cos((rel * Math.PI) / 180); // 1 frente, -1 fundo
      const light = 0.55 + 0.45 * Math.max(0, facing);
      el.style.filter = `brightness(${light.toFixed(3)}) blur(${facing < -0.2 ? ((-facing - 0.2) * 2.2).toFixed(2) : 0}px)`;
    });
    const idx = ((Math.round(-a / STEP) % RING.length) + RING.length) % RING.length;
    setActive((prev) => (prev === idx ? prev : idx));
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag.current) {
        if (target.current !== null) {
          const diff = target.current - angle.current;
          angle.current += diff * Math.min(1, dt * 7);
          if (Math.abs(diff) < 0.05) {
            angle.current = target.current;
            target.current = null;
          }
        } else if (Math.abs(velocity.current) > 0.5) {
          angle.current += velocity.current * dt;
          velocity.current *= Math.pow(0.04, dt);
        } else if (!reduce) {
          angle.current -= AUTO_SPEED * dt;
        }
      }
      paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paint, reduce]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, last: e.clientX, t: performance.now(), moved: 0 };
    velocity.current = 0;
    target.current = null;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.last;
    const now = performance.now();
    angle.current += dx * 0.32;
    velocity.current = (dx * 0.32) / Math.max(0.001, (now - d.t) / 1000);
    d.moved += Math.abs(dx);
    d.last = e.clientX;
    d.t = now;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (d && d.moved < 6) {
      // clique: se for a peça da frente, abre; senão, traz pra frente
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-ring-index]");
      if (el) {
        const i = Number(el.dataset.ringIndex);
        if (i === active) router.push(`/produto/${RING[i].slug}?cor=${RING[i].color}`);
        else goTo(i);
      }
    }
  };

  const goTo = (i: number) => {
    const current = -angle.current / STEP;
    let delta = i - (((Math.round(current) % RING.length) + RING.length) % RING.length);
    if (delta > RING.length / 2) delta -= RING.length;
    if (delta < -RING.length / 2) delta += RING.length;
    target.current = -(Math.round(current) + delta) * STEP;
    velocity.current = 0;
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
        className="relative z-10 mt-auto mb-[clamp(96px,15vh,150px)] h-[clamp(230px,40vh,430px)] w-full touch-pan-y select-none [--r:clamp(170px,26vw,400px)] [--w:clamp(150px,19vw,300px)] [perspective:1700px] md:[--r:clamp(260px,25vw,420px)]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        style={{ cursor: "grab" }}
      >
        <div
          ref={ringRef}
          className="absolute top-0 left-1/2 h-full w-[var(--w)] -translate-x-1/2 [transform-style:preserve-3d]"
        >
          {RING.map((r, i) => {
            const p = PRODUCTS.find((x) => x.slug === r.slug)!;
            return (
              <div
                key={r.slug}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                data-ring-index={i}
                className="absolute inset-0 [transform-style:preserve-3d] will-change-[filter]"
                style={{ transform: `rotateY(${i * STEP}deg) translateZ(var(--r))` }}
              >
                <Tee
                  color={r.color}
                  print={p.print}
                  side="back"
                  className="absolute inset-0 h-full w-full drop-shadow-[0_24px_22px_rgb(14_18_32/0.28)] [backface-visibility:hidden]"
                />
                <Tee
                  color={r.color}
                  print={p.print}
                  side="front"
                  className="absolute inset-0 h-full w-full [transform:rotateY(180deg)] [backface-visibility:hidden]"
                />
              </div>
            );
          })}
        </div>
        {/* sombra no chão */}
        <div className="pointer-events-none absolute -bottom-8 left-1/2 h-10 w-[min(88vw,980px)] -translate-x-1/2 rounded-[50%] bg-ink/25 blur-2xl" />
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
