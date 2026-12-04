import Link from "next/link";
import { Logo, StarIcon } from "./brand";

const instagram = process.env.NEXT_PUBLIC_INSTAGRAM_URL;
const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export function Footer() {
  return (
    <footer className="on-navy relative overflow-hidden bg-navy text-bone">
      <div className="mx-auto max-w-[1600px] px-5 pt-20 md:px-10 md:pt-28">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <p className="display max-w-[12ch] text-[clamp(2.2rem,4.2vw,3.6rem)] leading-[0.92]">
              Vista o que você crê.
            </p>
            <p className="mt-6 max-w-[38ch] text-navy-ink">
              Camisetas oversized estampadas e produzidas no Brasil, uma por uma, quando você compra.
            </p>
          </div>
          <FooterCol title="Loja">
            <FooterLink href="/loja">Todas as peças</FooterLink>
            <FooterLink href="/#drop">Drop 01: Estrela da Manhã</FooterLink>
            <FooterLink href="/#a-peca">A peça</FooterLink>
          </FooterCol>
          <FooterCol title="Ajuda">
            <FooterLink href="/pedido">Acompanhar pedido</FooterLink>
            <FooterLink href="/#duvidas">Trocas e prazos</FooterLink>
            <FooterLink href="/#duvidas">Tamanhos</FooterLink>
          </FooterCol>
          <FooterCol title="Contato">
            {instagram && <FooterLink href={instagram}>Instagram</FooterLink>}
            {email && <FooterLink href={`mailto:${email}`}>{email}</FooterLink>}
            {!instagram && !email && <li className="text-navy-ink">Canais oficiais em breve.</li>}
          </FooterCol>
        </div>
      </div>

      <div className="mx-auto mt-16 flex max-w-[1600px] items-end justify-between gap-6 px-5 select-none md:mt-24 md:px-10" aria-hidden="true">
        <Logo className="block w-[clamp(180px,26vw,380px)] text-bone" label="" />
        <StarIcon className="mb-2 h-10 text-bone/80 md:h-14" />
      </div>

      <div className="mx-auto mt-8 flex max-w-[1600px] flex-col gap-2 border-t border-bone/15 px-5 py-6 md:flex-row md:items-center md:justify-between md:px-10">
        <p className="label text-navy-ink">© {new Date().getFullYear()} VIXIT SUPPLY</p>
        <p className="label text-navy-ink">Produção sob demanda · Brasil</p>
        <p className="label text-navy-ink">Apocalipse 22:16</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="label mb-5 text-navy-ink">{title}</h3>
      <ul className="space-y-3">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="decoration-bone/40 transition-colors hover:underline">
        {children}
      </Link>
    </li>
  );
}
