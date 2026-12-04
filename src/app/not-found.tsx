import Link from "next/link";
import { ArrowRight, StarIcon } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="studio-sweep grain relative flex min-h-[calc(100svh-var(--header-h))] flex-col items-center justify-center overflow-hidden px-5 text-center">
      <StarIcon className="h-24 w-14 text-navy" />
      <h1 className="display mt-8 text-[clamp(2.6rem,9vw,8rem)]">Página perdida</h1>
      <p className="mt-5 max-w-[42ch] text-ink-soft">
        Esse endereço não existe (ou a peça saiu do ar). Mas a ovelha que se perde sempre é procurada.
      </p>
      <Link href="/" className="label mt-10 inline-flex items-center gap-3 rounded-full bg-ink px-7 py-4 text-bone hover:bg-navy">
        Voltar pro início <ArrowRight />
      </Link>
    </div>
  );
}
