"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { motion } from "motion/react";
import { useCart } from "@/lib/cart";
import { ArrowRight } from "@/components/brand";
import { ChromeV } from "@/components/ChromeV";

export function Confirmation() {
  const params = useSearchParams();
  const clear = useCart((s) => s.clear);
  const status = params.get("status") ?? params.get("collection_status");
  const ref = params.get("external_reference") ?? "";
  const pending = status === "pending" || status === "in_process";

  useEffect(() => {
    clear();
    if (ref) sessionStorage.setItem("vixit-last-order", ref);
  }, [clear, ref]);

  return (
    <div className="relative z-10 mx-auto flex max-w-[1100px] flex-col items-center px-5 pt-16 pb-24 text-center md:pt-24">
      <ChromeV className="h-24 w-20 md:h-32 md:w-28" />
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="display mt-10 text-[clamp(2.6rem,8vw,7rem)] text-navy"
      >
        {pending ? "Quase lá" : "Pedido recebido"}
      </motion.h1>
      <p className="mt-6 max-w-[52ch] text-lg text-ink-soft">
        {pending
          ? "Assim que o Mercado Pago confirmar o pagamento (no boleto pode levar até 3 dias úteis), sua camiseta entra em produção."
          : "Pagamento aprovado. Sua camiseta entra na fila de estampa agora e sai com rastreio assim que ficar pronta."}
      </p>
      {ref && (
        <p className="mt-10">
          <span className="label block text-ink-soft">Número do pedido</span>
          <span className="display-tight mt-2 block text-3xl tracking-wide select-all">{ref}</span>
        </p>
      )}
      <div className="mt-12 flex flex-col gap-3 sm:flex-row">
        <Link
          href={`/pedido${ref ? `?ref=${ref}` : ""}`}
          className="label flex items-center justify-between gap-6 rounded-full bg-ink px-8 py-5 text-bone hover:bg-navy"
        >
          Acompanhar pedido <ArrowRight />
        </Link>
        <Link href="/loja" className="label flex items-center justify-center rounded-full border border-ink px-8 py-5 hover:bg-ink hover:text-bone">
          Continuar na loja
        </Link>
      </div>
    </div>
  );
}
