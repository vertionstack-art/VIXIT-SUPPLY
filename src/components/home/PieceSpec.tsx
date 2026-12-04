"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { COLORS, FABRIC_SPECS, SIZES, type ColorId } from "@/lib/catalog";
import { Tee } from "../Tee";

const ORDER: ColorId[] = ["preto", "branco", "offwhite", "verde-musgo", "marrom"];

/* Grade de nove células com a peça no centro e um visor de câmera por cima. */
export function PieceSpec() {
  const [color, setColor] = useState<ColorId>("preto");
  const [zoom, setZoom] = useState<"1x" | "2x">("1x");

  const cells = [
    FABRIC_SPECS[0],
    FABRIC_SPECS[1],
    FABRIC_SPECS[2],
    FABRIC_SPECS[3],
    null,
    FABRIC_SPECS[4],
    FABRIC_SPECS[5],
    { k: "Tamanhos", v: SIZES.join(" · ") },
    { k: "Produção", v: "Sob demanda, no Brasil" },
  ];

  return (
    <section id="a-peca" className="scroll-mt-[var(--header-h)] bg-studio" aria-labelledby="peca-titulo">
      <div className="mx-auto max-w-[1600px] px-5 pt-24 md:px-10 md:pt-36">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 id="peca-titulo" className="display max-w-[11ch] text-[clamp(2.4rem,6vw,5.6rem)]">
            Uma peça, cinco cores
          </h2>
          <p className="max-w-[44ch] text-ink-soft">
            Todo o drop sai no mesmo corpo: a T-shirt Oversized em algodão 220 g. Troque a cor e veja a
            peça mudar na grade.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-[1600px] md:mt-16 md:px-10">
        <div className="grid grid-cols-2 gap-px border-y border-line bg-line md:grid-cols-3 md:border">
          {cells.map((cell) =>
            cell === null ? (
              <div
                key="center"
                className="relative col-span-2 row-start-1 aspect-square overflow-hidden bg-tile md:col-span-1 md:row-start-auto"
              >
                <Viewfinder />
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={color}
                    initial={{ opacity: 0, scale: 0.96, filter: "blur(8px)" }}
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, scale: 1.02, filter: "blur(8px)" }}
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 flex items-center justify-center p-[11%]"
                  >
                    <motion.div
                      animate={{ scale: zoom === "2x" ? 1.9 : 1, y: zoom === "2x" ? "28%" : "0%" }}
                      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full w-full"
                    >
                      <Tee color={color} print="estrela" side="front" className="h-full w-full" title={`Oversized ${COLORS[color].name}`} />
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
                <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center gap-1 rounded-full">
                  <div className="flex rounded-full bg-ink/80 p-1 text-bone">
                    {(["1x", "2x"] as const).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setZoom(z)}
                        aria-pressed={zoom === z}
                        className="label tabular size-9 rounded-full transition-colors aria-pressed:bg-bone aria-pressed:text-ink"
                      >
                        {z}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div
                key={cell.k}
                className="flex min-h-36 flex-col justify-between bg-studio p-5 md:min-h-0 md:p-7"
              >
                <span className="label text-ink-soft">{cell.k}</span>
                <span className="display-tight mt-6 text-[clamp(1.1rem,1.8vw,1.6rem)]">{cell.v}</span>
              </div>
            ),
          )}
        </div>
      </div>

      <div className="mx-auto max-w-[1600px] px-5 pt-8 pb-24 md:px-10 md:pb-36">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3" role="radiogroup" aria-label="Cor da peça">
          {ORDER.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              onClick={() => setColor(c)}
              className="group flex items-center gap-3 py-1"
            >
              <span
                className="size-7 rounded-full border border-ink/20 ring-offset-2 ring-offset-studio transition-shadow group-aria-checked:ring-2 group-aria-checked:ring-ink"
                style={{ background: COLORS[c].fabric }}
              />
              <span className="label text-ink-soft transition-colors group-aria-checked:text-ink">{COLORS[c].name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Viewfinder() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
      {[
        "top-5 left-5 border-t border-l",
        "top-5 right-5 border-t border-r",
        "bottom-5 left-5 border-b border-l",
        "right-5 bottom-5 border-r border-b",
      ].map((c) => (
        <span key={c} className={`absolute size-6 border-ink/50 ${c}`} />
      ))}
      <span className="absolute top-[34%] left-1/2 size-16 -translate-x-1/2 border border-navy/70" />
      <span className="label absolute top-5 left-1/2 -translate-x-1/2 text-ink-soft">REC · 220 g</span>
    </div>
  );
}
