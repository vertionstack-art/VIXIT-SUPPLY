import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PRODUCTS, getProduct } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { ProductView } from "./ProductView";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProduct(slug);
  if (!p) return {};
  return {
    title: `${p.name} · Oversized`,
    description: `${p.verseRef}: “${p.verseText}” Camiseta oversized 100% algodão 220 g.`,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const others = PRODUCTS.filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <div className="bg-studio">
      <Suspense>
        <ProductView product={product} />
      </Suspense>

      <section className="border-t border-line" aria-labelledby="mais-titulo">
        <div className="mx-auto max-w-[1600px] px-5 py-20 md:px-10 md:py-28">
          <h2 id="mais-titulo" className="display text-[clamp(2rem,4.4vw,4rem)]">
            Mais do Drop 01
          </h2>
          <ul className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5">
            {others.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
