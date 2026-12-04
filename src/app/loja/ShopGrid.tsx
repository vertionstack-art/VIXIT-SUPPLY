"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { COLORS, PRODUCTS, type ColorId } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";

const FILTERS: (ColorId | "todas")[] = ["todas", "preto", "branco", "offwhite", "verde-musgo", "marrom"];

export function ShopGrid() {
  const [filter, setFilter] = useState<ColorId | "todas">("todas");
  const list = filter === "todas" ? PRODUCTS : PRODUCTS.filter((p) => p.colors.includes(filter));

  return (
    <>
      <div className="sticky top-[var(--header-h)] z-20 -mx-5 mt-10 border-y border-line bg-studio/95 px-5 md:-mx-10 md:px-10">
        <div className="flex items-center gap-2 overflow-x-auto py-3 [scrollbar-width:none]" role="group" aria-label="Filtrar por cor">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className="label flex shrink-0 items-center gap-2 rounded-full border border-line-strong px-4 py-2.5 transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bone"
            >
              {f !== "todas" && (
                <span className="size-3 rounded-full border border-current/30" style={{ background: COLORS[f].fabric }} />
              )}
              {f === "todas" ? "Todas" : COLORS[f].name}
            </button>
          ))}
          <span className="label tabular ml-auto shrink-0 pl-4 text-ink-soft">
            {list.length} {list.length === 1 ? "peça" : "peças"}
          </span>
        </div>
      </div>

      <motion.ul layout className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 md:gap-y-16">
        <AnimatePresence mode="popLayout">
          {list.map((p) => (
            <motion.li
              key={`${p.slug}-${filter}`}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <ProductCard
                product={filter === "todas" ? p : { ...p, colors: [filter, ...p.colors.filter((c) => c !== filter)] }}
              />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </>
  );
}
