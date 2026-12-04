import type { Metadata } from "next";
import { ShopGrid } from "./ShopGrid";

export const metadata: Metadata = {
  title: "Loja",
  description: "Todas as camisetas oversized do Drop 01: Estrela da Manhã.",
};

export default function LojaPage() {
  return (
    <div className="bg-studio">
      <div className="mx-auto max-w-[1600px] px-5 pt-14 pb-24 md:px-10 md:pt-20 md:pb-36">
        <h1 className="display text-[clamp(3rem,10vw,9rem)]">Loja</h1>
        <p className="mt-4 max-w-[48ch] text-ink-soft">
          Seis estampas, cinco cores, um corte. Passe o mouse (ou toque) pra ver a frente da peça.
        </p>
        <ShopGrid />
      </div>
    </div>
  );
}
