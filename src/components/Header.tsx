"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BagIcon, CloseIcon, Logo, MenuIcon } from "./brand";
import { cartCount, useCart } from "@/lib/cart";
import { useHydrated } from "@/lib/use-hydrated";

const NAV = [
  { href: "/loja", label: "Loja" },
  { href: "/#drop", label: "Drop 01" },
  { href: "/#a-peca", label: "A peça" },
  { href: "/pedido", label: "Meu pedido" },
];

export function Header() {
  const lines = useCart((s) => s.lines);
  const setOpen = useCart((s) => s.setOpen);
  const hydrated = useHydrated();
  const count = hydrated ? cartCount(lines) : 0;
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    document.documentElement.style.overflow = menu ? "hidden" : "";
  }, [menu]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-studio">
      <div className="mx-auto flex h-[var(--header-h)] max-w-[1600px] items-stretch">
        <Link
          href="/"
          onClick={() => setMenu(false)}
          className="flex items-center border-r border-line px-5 text-navy transition-colors hover:text-ink md:px-8"
        >
          <Logo className="h-8 md:h-9" />
        </Link>

        <nav aria-label="Principal" className="hidden flex-1 items-stretch md:flex">
          {NAV.map((n) => {
            const active = n.href === pathname;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className="label group relative flex items-center border-r border-line px-6 text-ink transition-colors hover:bg-paper lg:px-9"
              >
                {n.label}
                <span
                  className={`absolute inset-x-6 bottom-0 h-[2px] origin-left bg-navy transition-transform duration-500 ease-[var(--ease-out-expo)] lg:inset-x-9 ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}
                />
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-stretch">
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            aria-controls="menu-mobile"
            className="flex w-14 items-center justify-center border-l border-line md:hidden"
          >
            <span className="sr-only">{menu ? "Fechar menu" : "Abrir menu"}</span>
            {menu ? <CloseIcon /> : <MenuIcon />}
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="group flex min-w-16 items-center justify-center gap-2 bg-navy px-5 text-bone transition-colors hover:bg-navy-deep md:min-w-24"
          >
            <span className="sr-only">Abrir sacola, {count} {count === 1 ? "item" : "itens"}</span>
            <BagIcon className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
            <span aria-hidden="true" className="label tabular min-w-[1.5ch] text-left">
              {count}
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menu && (
          <motion.nav
            id="menu-mobile"
            aria-label="Menu"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 top-[var(--header-h)] bottom-0 z-40 flex flex-col bg-navy px-5 pt-8 pb-10 text-bone md:hidden"
          >
            {NAV.map((n, i) => (
              <motion.div
                key={n.href}
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.12 + i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="border-b border-bone/15"
              >
                <Link href={n.href} onClick={() => setMenu(false)} className="display block py-5 text-[2.6rem]">
                  {n.label}
                </Link>
              </motion.div>
            ))}
            <p className="label mt-auto text-navy-ink">Apocalipse 22:16</p>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
