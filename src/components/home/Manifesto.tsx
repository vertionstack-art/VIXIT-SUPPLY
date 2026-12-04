import { StarIcon } from "../brand";
import { Reveal } from "../Reveal";

export function Manifesto() {
  return (
    <section className="on-navy relative overflow-hidden bg-navy text-bone" aria-labelledby="manifesto-titulo">
      <StarIcon className="pointer-events-none absolute -top-[18%] -right-[8%] h-[150%] text-navy-deep" />
      <div className="relative mx-auto max-w-[1600px] px-5 py-24 md:px-10 md:py-40">
        <Reveal>
          <h2 id="manifesto-titulo" className="display max-w-[14ch] text-[clamp(2.8rem,8.4vw,8rem)]">
            Não é camiseta de evento.
          </h2>
        </Reveal>

        <div className="mt-16 grid gap-12 md:mt-24 md:grid-cols-12">
          <Reveal className="md:col-span-5 md:col-start-1" delay={0.1}>
            <p className="text-lg leading-relaxed text-navy-ink md:text-xl">
              A gente cresceu vendo a fé estampada em camiseta de acampamento, com fonte de convite de
              aniversário. A VIXIT existe pra fazer o contrário: peça que você usaria mesmo se não tivesse
              versículo nenhum, e que tem.
            </p>
            <p className="mt-6 text-lg leading-relaxed text-navy-ink md:text-xl">
              Corte oversized, algodão pesado, estampa grande nas costas. A mensagem vai escrita por
              inteiro, com capítulo e versículo, sem pedir desculpa.
            </p>
          </Reveal>

          <Reveal className="md:col-span-6 md:col-start-7" delay={0.2}>
            <figure className="border-t border-bone/25 pt-8">
              <blockquote className="font-gothic text-[clamp(2.2rem,4.4vw,4rem)] leading-[1.05]">
                “Eu sou a resplandecente Estrela da Manhã.”
              </blockquote>
              <figcaption className="label mt-6 flex items-center gap-3 text-navy-ink">
                <StarIcon className="h-4 w-2.5 text-bone" />
                Apocalipse 22:16 · o nome do Drop 01
              </figcaption>
            </figure>
            <p className="mt-8 max-w-[52ch] leading-relaxed text-navy-ink">
              A estrela da manhã é a última que some quando o dia chega. Jesus usa essa imagem pra falar de
              si mesmo no fim da Bíblia. Por isso ela é o símbolo da marca: está nas costas, no peito e
              na manga das peças.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
