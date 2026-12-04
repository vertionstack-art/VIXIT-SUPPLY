import type { Metadata } from "next";
import { Suspense } from "react";
import { Confirmation } from "./Confirmation";

export const metadata: Metadata = { title: "Pedido recebido", robots: { index: false } };

export default function ConfirmadoPage() {
  return (
    <div className="studio-sweep grain relative min-h-[calc(100svh-var(--header-h))] overflow-hidden">
      <Suspense>
        <Confirmation />
      </Suspense>
    </div>
  );
}
