"use client";

import { PRODUCTS } from "@/lib/catalog";
import { Tee } from "@/components/Tee";

export function TexSheet() {
  return (
    <div style={{ width: 600 }}>
      {PRODUCTS.flatMap((p) =>
        p.colors.flatMap((c) =>
          (["front", "back"] as const).map((side) => (
            <div key={`${p.slug}-${c}-${side}`} data-tex={`${p.slug}__${c}__${side}`} data-bg={c}>
              <Tee color={c} print={p.print} side={side} flat />
            </div>
          )),
        ),
      )}
    </div>
  );
}
