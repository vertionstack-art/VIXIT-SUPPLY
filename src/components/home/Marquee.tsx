import { StarIcon } from "../brand";

const ITEMS = [
  "Apocalipse 22:16",
  "Estrela da Manhã",
  "Isaías 6:8",
  "Eis-me aqui",
  "Mateus 5:13",
  "Sal da terra",
  "Isaías 41:10",
  "Não temas",
  "João 1:16",
  "Graça sobre graça",
  "Marcos 16:15",
  "Ide",
];

export function Marquee() {
  const row = (
    <div className="flex shrink-0 items-center">
      {ITEMS.map((t) => (
        <span key={t} className="flex items-center">
          <span className="display px-6 text-[clamp(1.1rem,2vw,1.6rem)] whitespace-nowrap">{t}</span>
          <StarIcon className="h-5 w-3 text-navy-ink" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="on-navy overflow-hidden border-y border-navy-deep bg-navy py-4 text-bone" aria-hidden="true">
      <div className="animate-marquee flex w-max">
        {row}
        {row}
      </div>
    </div>
  );
}
