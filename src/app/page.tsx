import Link from "next/link";
import { PRODUCTS } from "@/lib/catalog";
import { ArrowRight } from "@/components/brand";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { RunwayHero } from "@/components/home/RunwayHero";
import { Marquee } from "@/components/home/Marquee";
import { Manifesto } from "@/components/home/Manifesto";
import { PieceSpec } from "@/components/home/PieceSpec";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Faq } from "@/components/home/Faq";

export default function Home() {
  return (
    <>
      <RunwayHero />
      <Marquee />

      <section id="drop" className="scroll-mt-[var(--header-h)] bg-studio" aria-labelledby="drop-titulo">
        <div className="mx-auto max-w-[1600px] px-5 pt-24 pb-24 md:px-10 md:pt-32 md:pb-36">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <h2 id="drop-titulo" className="display text-[clamp(2.4rem,6vw,5.6rem)]">
              Drop 01
              <span className="block text-navy">Estrela da Manhã</span>
            </h2>
            <Link
              href="/loja"
              className="label group inline-flex items-center gap-3 self-start rounded-full border border-ink px-6 py-4 transition-colors hover:bg-ink hover:text-bone md:self-auto"
            >
              Ver tudo <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
          <ul className="mt-14 grid grid-cols-2 gap-x-3 gap-y-10 md:mt-20 md:grid-cols-3 md:gap-x-5 md:gap-y-16">
            {PRODUCTS.map((p, i) => (
              <Reveal as="li" key={p.slug} delay={(i % 3) * 0.08}>
                <ProductCard product={p} priority={i < 3} />
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <Manifesto />
      <PieceSpec />
      <HowItWorks />
      <Faq />
    </>
  );
}
