import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderLookup } from "./OrderLookup";

export const metadata: Metadata = { title: "Meu pedido" };

export default function PedidoPage() {
  return (
    <div className="bg-studio">
      <div className="mx-auto max-w-[1000px] px-5 pt-14 pb-28 md:px-10 md:pt-20">
        <h1 className="display text-[clamp(2.6rem,8vw,6.5rem)]">Meu pedido</h1>
        <p className="mt-5 max-w-[50ch] text-ink-soft">
          Digite o número que apareceu depois do pagamento. Ele começa com VX e também está no seu e-mail do Mercado Pago.
        </p>
        <Suspense>
          <OrderLookup />
        </Suspense>
      </div>
    </div>
  );
}
