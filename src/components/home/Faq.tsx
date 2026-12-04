import { PlusIcon } from "../brand";

export const FAQ = [
  {
    q: "Qual tamanho eu escolho?",
    a: "A peça é oversized: corpo largo, ombro caído e manga mais comprida. Pra ter o caimento solto das fotos, escolha o seu tamanho de sempre. Se prefere menos folga, desça um tamanho.",
  },
  {
    q: "Quanto tempo demora pra chegar?",
    a: "Cada camiseta é estampada depois que o pagamento é aprovado e só então sai pra entrega. No checkout você vê o prazo e o valor do frete pro seu CEP antes de pagar. O código de rastreio fica disponível em “Meu pedido”.",
  },
  {
    q: "Posso devolver?",
    a: "Sim. Toda compra online tem 7 dias de direito de arrependimento a partir do recebimento, pelo artigo 49 do Código de Defesa do Consumidor. Defeito de fabricação também é coberto.",
  },
  {
    q: "Quais as formas de pagamento?",
    a: "Pix, cartão de crédito e boleto, tudo pelo Mercado Pago. A loja não vê nem guarda os dados do seu cartão.",
  },
  {
    q: "Como lavo sem estragar a estampa?",
    a: "Do avesso, em água fria, sem alvejante. Não use secadora e não passe ferro em cima da estampa. O algodão 220 g aguenta bem; quem desgasta primeiro é sempre a estampa.",
  },
];

export function Faq() {
  return (
    <section id="duvidas" className="scroll-mt-[var(--header-h)] border-t border-line bg-studio" aria-labelledby="duvidas-titulo">
      <div className="mx-auto grid max-w-[1600px] gap-12 px-5 py-24 md:grid-cols-12 md:px-10 md:py-32">
        <h2 id="duvidas-titulo" className="display text-[clamp(2.2rem,5vw,4.6rem)] md:col-span-4">
          Dúvidas
        </h2>
        <div className="divide-y divide-line border-y border-line md:col-span-8">
          {FAQ.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
                <span className="display-tight text-lg md:text-xl">{f.q}</span>
                <PlusIcon className="size-5 shrink-0 transition-transform duration-500 ease-[var(--ease-out-expo)] group-open:rotate-45" />
              </summary>
              <p className="max-w-[62ch] pb-7 leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
