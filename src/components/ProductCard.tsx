"use client";

import Link from "next/link";
import { useState } from "react";
import { COLORS, PRICE_CENTS, formatBRL, type ColorId, type Product } from "@/lib/catalog";
import { Tee } from "./Tee";

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const [color, setColor] = useState<ColorId>(product.colors[0]);

  return (
    <article className="group relative" data-priority={priority ? "" : undefined}>
      <Link
        href={`/produto/${product.slug}?cor=${color}`}
        className="relative block aspect-[4/5] overflow-hidden bg-tile [perspective:1400px]"
      >
        <span className="sr-only">
          {product.name}, {COLORS[color].name}
        </span>
        <div className="absolute inset-[9%] [transform-style:preserve-3d] transition-transform duration-[900ms] ease-[var(--ease-out-expo)] group-hover:[transform:rotateY(180deg)] motion-reduce:transition-none">
          <Tee color={color} print={product.print} side="back" className="absolute inset-0 h-full w-full [backface-visibility:hidden] drop-shadow-[0_18px_18px_rgb(14_18_32/0.18)]" />
          <Tee color={color} print={product.print} side="front" className="absolute inset-0 h-full w-full [transform:rotateY(180deg)] [backface-visibility:hidden] drop-shadow-[0_18px_18px_rgb(14_18_32/0.18)]" />
        </div>
        <span className="label absolute top-3 left-3 text-ink-soft">{product.verseRef}</span>
        <span className="label absolute right-3 bottom-3 translate-y-2 text-ink opacity-0 transition-all duration-500 ease-[var(--ease-out-expo)] group-hover:translate-y-0 group-hover:opacity-100">
          Frente
        </span>
      </Link>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <h3 className="display-tight truncate text-[17px]">
            <Link href={`/produto/${product.slug}?cor=${color}`} className="hover:underline">
              {product.name}
            </Link>
          </h3>
          <p className="tabular mt-0.5 text-sm text-ink-soft">{formatBRL(PRICE_CENTS)}</p>
        </div>
        <ul className="-ml-0.5 flex shrink-0 gap-1 sm:ml-0 sm:gap-1.5 sm:pt-1" aria-label="Cores">
          {product.colors.map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => setColor(c)}
                aria-pressed={color === c}
                aria-label={COLORS[c].name}
                title={COLORS[c].name}
                className="flex size-[22px] items-center justify-center rounded-full border border-transparent transition-colors aria-pressed:border-ink"
              >
                <span className="size-3.5 rounded-full border border-ink/20" style={{ background: COLORS[c].fabric }} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
