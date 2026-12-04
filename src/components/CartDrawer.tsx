"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { COLORS, PRICE_CENTS, formatBRL, getProduct } from "@/lib/catalog";
import { cartCount, useCart } from "@/lib/cart";
import { ArrowRight, CloseIcon, MinusIcon, PlusIcon } from "./brand";
import { Tee } from "./Tee";

const ease = [0.16, 1, 0.3, 1] as const;

export function CartDrawer() {
  const { lines, open, setOpen, setQty, remove } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = cartCount(lines);
  const subtotal = count * PRICE_CENTS;

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.button
            type="button"
            aria-label="Fechar sacola"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="sacola-titulo"
            className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-paper shadow-[-24px_0_60px_-20px_rgb(14_18_32/0.35)]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.6, ease }}
          >
            <div className="flex h-[var(--header-h)] items-stretch border-b border-line">
              <h2 id="sacola-titulo" className="display flex flex-1 items-center px-5 text-xl">
                Sacola <span className="label tabular ml-3 text-ink-soft">({count})</span>
              </h2>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                className="flex w-16 items-center justify-center border-l border-line transition-colors hover:bg-studio"
              >
                <CloseIcon />
                <span className="sr-only">Fechar sacola</span>
              </button>
            </div>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-start justify-center gap-5 px-6">
                <p className="display text-4xl leading-[0.95]">Sacola vazia.</p>
                <p className="max-w-[30ch] text-ink-soft">
                  O Drop 01 tem seis estampas. Cada uma é impressa quando você compra.
                </p>
                <Link
                  href="/loja"
                  onClick={() => setOpen(false)}
                  className="label inline-flex items-center gap-3 rounded-full bg-ink px-6 py-4 text-bone transition-colors hover:bg-navy"
                >
                  Ver o drop <ArrowRight />
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-line overflow-y-auto overscroll-contain">
                  <AnimatePresence initial={false}>
                    {lines.map((l, i) => {
                      const p = getProduct(l.slug);
                      if (!p) return null;
                      return (
                        <motion.li
                          key={`${l.slug}-${l.color}-${l.size}`}
                          layout
                          exit={{ opacity: 0, x: 40 }}
                          transition={{ duration: 0.35, ease }}
                          className="flex gap-4 px-5 py-4"
                        >
                          <Link
                            href={`/produto/${p.slug}?cor=${l.color}`}
                            onClick={() => setOpen(false)}
                            className="w-24 shrink-0 bg-tile p-2"
                          >
                            <Tee color={l.color} print={p.print} side="back" className="w-full" />
                          </Link>
                          <div className="flex min-w-0 flex-1 flex-col">
                            <p className="display-tight text-base">{p.name}</p>
                            <p className="label mt-1 text-ink-soft">
                              {COLORS[l.color].name} · {l.size}
                            </p>
                            <div className="mt-auto flex items-center justify-between pt-3">
                              <div className="flex items-center border border-line-strong">
                                <button
                                  type="button"
                                  onClick={() => setQty(i, l.qty - 1)}
                                  className="flex size-9 items-center justify-center hover:bg-studio"
                                  aria-label={`Tirar uma ${p.name}`}
                                >
                                  <MinusIcon />
                                </button>
                                <span className="label tabular w-8 text-center" aria-live="polite">
                                  {l.qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setQty(i, l.qty + 1)}
                                  disabled={l.qty >= 10}
                                  className="flex size-9 items-center justify-center hover:bg-studio disabled:opacity-30"
                                  aria-label={`Mais uma ${p.name}`}
                                >
                                  <PlusIcon />
                                </button>
                              </div>
                              <div className="text-right">
                                <p className="tabular text-sm font-medium">{formatBRL(PRICE_CENTS * l.qty)}</p>
                                <button
                                  type="button"
                                  onClick={() => remove(i)}
                                  className="text-xs text-ink-soft underline hover:text-ink"
                                >
                                  Remover
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>

                <div className="border-t border-line px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                  <div className="flex items-baseline justify-between">
                    <span className="label text-ink-soft">Subtotal</span>
                    <span className="display-tight tabular text-2xl">{formatBRL(subtotal)}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">Frete calculado no próximo passo, pelo seu CEP.</p>
                  <Link
                    href="/checkout"
                    onClick={() => setOpen(false)}
                    className="label mt-5 flex items-center justify-between rounded-full bg-ink px-6 py-[18px] text-bone transition-colors hover:bg-navy"
                  >
                    Finalizar compra <ArrowRight />
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
