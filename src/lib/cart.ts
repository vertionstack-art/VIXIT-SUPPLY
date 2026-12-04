"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ColorId, Size } from "./catalog";

export type CartLine = {
  slug: string;
  color: ColorId;
  size: Size;
  qty: number;
};

type CartState = {
  lines: CartLine[];
  open: boolean;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (index: number, qty: number) => void;
  remove: (index: number) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
};

const MAX_QTY = 10;

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      add: (line, qty = 1) =>
        set((s) => {
          const i = s.lines.findIndex(
            (l) => l.slug === line.slug && l.color === line.color && l.size === line.size,
          );
          if (i >= 0) {
            const lines = [...s.lines];
            lines[i] = { ...lines[i], qty: Math.min(MAX_QTY, lines[i].qty + qty) };
            return { lines, open: true };
          }
          return { lines: [...s.lines, { ...line, qty }], open: true };
        }),
      setQty: (index, qty) =>
        set((s) => {
          const lines = [...s.lines];
          if (qty <= 0) lines.splice(index, 1);
          else lines[index] = { ...lines[index], qty: Math.min(MAX_QTY, qty) };
          return { lines };
        }),
      remove: (index) => set((s) => ({ lines: s.lines.filter((_, i) => i !== index) })),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
    }),
    {
      name: "vixit-cart",
      partialize: (s) => ({ lines: s.lines }),
    },
  ),
);

export function cartCount(lines: CartLine[]) {
  return lines.reduce((n, l) => n + l.qty, 0);
}
