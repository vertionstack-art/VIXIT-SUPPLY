import { StarIcon } from "../brand";
import { Reveal } from "../Reveal";

const STEPS = [
  {
    title: "Você escolhe",
    text: "Estampa, cor e tamanho. Paga no Pix, cartão ou boleto pelo Mercado Pago.",
  },
  {
    title: "A peça nasce",
    text: "Só depois do pagamento a camiseta é estampada, em Silk Digital HD, numa fábrica no Brasil. Nada parado em estoque.",
  },
  {
    title: "Chega na porta",
    text: "Sai pelos Correios ou transportadora, com rastreio. Prazo e valor do frete aparecem pelo seu CEP antes de pagar.",
  },
];

export function HowItWorks() {
  return (
    <section className="border-t border-line bg-paper" aria-labelledby="como-titulo">
      <div className="mx-auto max-w-[1600px] px-5 py-24 md:px-10 md:py-32">
        <h2 id="como-titulo" className="display max-w-[16ch] text-[clamp(2.2rem,5vw,4.6rem)]">
          Feita quando você compra
        </h2>
        <ol className="relative mt-14 grid gap-10 md:mt-20 md:grid-cols-3 md:gap-0">
          <span className="absolute top-[11px] right-0 left-0 hidden h-px bg-line-strong md:block" aria-hidden="true" />
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 0.12} className="relative md:pr-12">
              <StarIcon className="relative h-6 w-4 bg-paper text-navy md:pr-0" />
              <h3 className="display-tight mt-6 text-2xl">{s.title}</h3>
              <p className="mt-3 max-w-[36ch] text-ink-soft">{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
