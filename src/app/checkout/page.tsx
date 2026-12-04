import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = {
  title: "Finalizar compra",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="bg-studio">
      <div className="mx-auto max-w-[1400px] px-5 pt-12 pb-24 md:px-10 md:pt-16">
        <h1 className="display text-[clamp(2.4rem,6vw,5rem)]">Finalizar compra</h1>
        <Suspense>
          <CheckoutForm />
        </Suspense>
      </div>
    </div>
  );
}
