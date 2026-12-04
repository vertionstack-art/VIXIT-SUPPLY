"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import {
  COLORS,
  FABRIC_SPECS,
  PRICE_CENTS,
  SIZES,
  formatBRL,
  type ColorId,
  type Product,
  type Size,
} from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { ArrowRight, PlusIcon, RotateIcon, StarIcon } from "@/components/brand";
import { Tee } from "@/components/Tee";
import { ShippingEstimate } from "@/components/ShippingEstimate";

const ease = [0.16, 1, 0.3, 1] as const;

export function ProductView({ product }: { product: Product }) {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("cor") as ColorId | null;
  const [color, setColor] = useState<ColorId>(
    initial && product.colors.includes(initial) ? initial : product.colors[0],
  );
  const [size, setSize] = useState<Size | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [added, setAdded] = useState(false);
  const add = useCart((s) => s.add);

  // giro da peça: 0 = costas (estampa grande), 180 = frente
  const rot = useMotionValue(0);
  const [face, setFace] = useState<"back" | "front">("back");
  const dragStart = useRef<{ x: number; r: number } | null>(null);
  const shadowX = useTransform(rot, (r) => `${Math.sin((r * Math.PI) / 180) * 14}px`);

  const settle = (to?: number) => {
    const r = rot.get();
    const target = to ?? Math.round(r / 180) * 180;
    animate(rot, target, { type: "spring", stiffness: 90, damping: 18 });
    setFace(((Math.round(target / 180) % 2) + 2) % 2 === 0 ? "back" : "front");
  };

  const pickColor = (c: ColorId) => {
    setColor(c);
    const q = new URLSearchParams(params.toString());
    q.set("cor", c);
    router.replace(`?${q.toString()}`, { scroll: false });
  };

  const onAdd = () => {
    if (!size) {
      setSizeError(true);
      document.getElementById("tamanhos")?.focus();
      return;
    }
    add({ slug: product.slug, color, size });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="mx-auto grid max-w-[1600px] md:grid-cols-12">
      {/* palco */}
      <div className="md:col-span-7 md:border-r md:border-line">
        <div className="md:sticky md:top-[var(--header-h)]">
          <div
            className="studio-sweep grain relative aspect-[4/5] touch-pan-y overflow-hidden select-none md:aspect-auto md:h-[calc(100svh-var(--header-h))] md:min-h-[620px]"
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              dragStart.current = { x: e.clientX, r: rot.get() };
            }}
            onPointerMove={(e) => {
              if (!dragStart.current) return;
              rot.set(dragStart.current.r + (e.clientX - dragStart.current.x) * 0.6);
            }}
            onPointerUp={() => {
              dragStart.current = null;
              settle();
            }}
            onPointerCancel={() => {
              dragStart.current = null;
              settle();
            }}
            style={{ cursor: "grab" }}
          >
            <span className="label absolute top-5 left-5 z-10 text-ink-soft">{product.verseRef}</span>
            <span className="label absolute top-5 right-5 z-10 text-ink-soft">{face === "back" ? "Costas" : "Frente"}</span>

            <div className="absolute inset-[10%] [perspective:1600px] md:inset-[12%]">
              <motion.div className="relative h-full w-full [transform-style:preserve-3d]" style={{ rotateY: rot }}>
                <motion.div
                  key={`b-${color}`}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="absolute inset-0 [backface-visibility:hidden]"
                >
                  <Tee color={color} print={product.print} side="back" className="h-full w-full" title={`${product.name}, costas, ${COLORS[color].name}`} />
                </motion.div>
                <div className="absolute inset-0 [transform:rotateY(180deg)] [backface-visibility:hidden]">
                  <Tee color={color} print={product.print} side="front" className="h-full w-full" title={`${product.name}, frente, ${COLORS[color].name}`} />
                </div>
              </motion.div>
            </div>
            <motion.div
              style={{ x: shadowX }}
              className="pointer-events-none absolute bottom-[6%] left-1/2 h-8 w-[56%] -translate-x-1/2 rounded-[50%] bg-ink/25 blur-xl"
            />

            <div className="absolute inset-x-0 bottom-5 z-10 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => settle(Math.round(rot.get() / 360) * 360)}
                aria-pressed={face === "back"}
                className="label rounded-full border border-line-strong bg-paper/70 px-4 py-2.5 transition-colors aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bone"
              >
                Costas
              </button>
              <span className="label flex items-center gap-1.5 px-2 text-ink-soft">
                <RotateIcon /> arraste
              </span>
              <button
                type="button"
                onClick={() => settle(Math.round(rot.get() / 360) * 360 + 180)}
                aria-pressed={face === "front"}
                className="label rounded-full border border-line-strong bg-paper/70 px-4 py-2.5 transition-colors aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bone"
              >
                Frente
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* compra */}
      <div className="px-5 pt-8 pb-16 md:col-span-5 md:px-10 md:pt-12 lg:px-14">
        <h1 className="display text-[clamp(2.4rem,4.6vw,4.4rem)]">{product.name}</h1>
        <p className="mt-4 flex items-baseline gap-3">
          <span className="display-tight tabular text-2xl">{formatBRL(PRICE_CENTS)}</span>
          <span className="text-sm text-ink-soft">Oversized · algodão 220 g</span>
        </p>

        <figure className="mt-8 border-l-0 border-t border-line pt-6">
          <blockquote className="font-gothic text-[1.7rem] leading-tight">“{product.verseText}”</blockquote>
          <figcaption className="label mt-3 flex items-center gap-2 text-ink-soft">
            <StarIcon className="h-3.5 w-2 text-navy" /> {product.verseRef}
          </figcaption>
        </figure>

        <fieldset className="mt-10">
          <legend className="label flex w-full justify-between text-ink-soft">
            <span>Cor</span>
            <span className="text-ink">{COLORS[color].name}</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {product.colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => pickColor(c)}
                aria-pressed={color === c}
                aria-label={COLORS[c].name}
                title={COLORS[c].name}
                className="flex size-12 items-center justify-center rounded-full border border-transparent transition-colors hover:border-line-strong aria-pressed:border-ink"
              >
                <span className="size-9 rounded-full border border-ink/15" style={{ background: COLORS[c].fabric }} />
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-8">
          <legend className="label flex w-full justify-between text-ink-soft">
            <span>Tamanho</span>
            <a href="#caimento" className="text-ink underline">
              Caimento
            </a>
          </legend>
          <div
            id="tamanhos"
            tabIndex={-1}
            role="radiogroup"
            aria-label="Tamanho"
            aria-describedby={sizeError ? "erro-tamanho" : undefined}
            className="mt-3 grid grid-cols-5 gap-px border border-line bg-line outline-none"
          >
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                onClick={() => {
                  setSize(s);
                  setSizeError(false);
                }}
                className="display-tight h-14 bg-studio text-base transition-colors hover:bg-paper aria-checked:bg-ink aria-checked:text-bone"
              >
                {s}
              </button>
            ))}
          </div>
          {sizeError && (
            <p id="erro-tamanho" role="alert" className="mt-2 text-sm text-alert">
              Escolha um tamanho antes de colocar na sacola.
            </p>
          )}
        </fieldset>

        <button
          type="button"
          onClick={onAdd}
          className="label group relative mt-8 flex h-16 w-full items-center justify-between overflow-hidden rounded-full bg-ink px-7 text-bone transition-colors hover:bg-navy"
        >
          <motion.span
            key={added ? "ok" : "add"}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.35, ease }}
          >
            {added ? "Na sacola" : "Colocar na sacola"}
          </motion.span>
          <span className="flex items-center gap-3">
            <span className="tabular">{formatBRL(PRICE_CENTS)}</span>
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </button>

        <ShippingEstimate className="mt-6" />

        <div className="mt-10 divide-y divide-line border-y border-line">
          <Detail title="Sobre a estampa" open>
            <p>{product.blurb}</p>
          </Detail>
          <Detail title="A peça">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
              {FABRIC_SPECS.map((s) => (
                <div key={s.k}>
                  <dt className="label text-ink-soft">{s.k}</dt>
                  <dd className="mt-0.5 text-ink">{s.v}</dd>
                </div>
              ))}
            </dl>
          </Detail>
          <Detail title="Caimento" id="caimento">
            <p>
              Corpo largo, ombro caído e manga mais comprida. Pra ficar solta como nas imagens, escolha seu
              tamanho de sempre. Se quiser menos folga, desça um.
            </p>
          </Detail>
          <Detail title="Entrega e devolução">
            <p>
              A camiseta é estampada depois do pagamento e sai com rastreio. Prazo e frete aparecem pelo CEP.
              Você tem 7 dias após o recebimento para devolver, como manda o Código de Defesa do Consumidor.
            </p>
          </Detail>
        </div>
      </div>
    </div>
  );
}

function Detail({ title, children, open, id }: { title: string; children: React.ReactNode; open?: boolean; id?: string }) {
  return (
    <details className="group scroll-mt-[calc(var(--header-h)+16px)]" open={open} id={id}>
      <summary className="flex cursor-pointer list-none items-center justify-between py-5 [&::-webkit-details-marker]:hidden">
        <span className="display-tight text-base">{title}</span>
        <PlusIcon className="size-4 transition-transform duration-500 ease-[var(--ease-out-expo)] group-open:rotate-45" />
      </summary>
      <div className="pb-6 leading-relaxed text-ink-soft">{children}</div>
    </details>
  );
}
