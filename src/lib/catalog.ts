import dimona from "../../data/dimona-oversized.json";

/** Preço de venda de qualquer oversized, em centavos. */
export const PRICE_CENTS = 15990;

export const SIZES = ["P", "M", "G", "GG", "XGG"] as const;
export type Size = (typeof SIZES)[number];

export type ColorId = "preto" | "branco" | "offwhite" | "verde-musgo" | "marrom";

export type ShirtColor = {
  id: ColorId;
  name: string;
  /** Nome exatamente como está na tabela da Dimona. */
  dimonaName: keyof typeof dimona.skus;
  fabric: string;
  /** Cor da tinta da estampa sobre esse tecido. */
  ink: string;
  dark: boolean;
};

export const COLORS: Record<ColorId, ShirtColor> = {
  preto: { id: "preto", name: "Preto", dimonaName: "Preto", fabric: "#17171a", ink: "#ece8de", dark: true },
  branco: { id: "branco", name: "Branco", dimonaName: "Branco", fabric: "#f5f5f2", ink: "#1b2d55", dark: false },
  offwhite: { id: "offwhite", name: "Offwhite", dimonaName: "Offwhite", fabric: "#e8e0cd", ink: "#1b2d55", dark: false },
  "verde-musgo": { id: "verde-musgo", name: "Verde Musgo", dimonaName: "Verde Musgo", fabric: "#4a5036", ink: "#ece8de", dark: true },
  marrom: { id: "marrom", name: "Marrom", dimonaName: "Marrom", fabric: "#5b4134", ink: "#ece8de", dark: true },
};

export type PrintId = "estrela" | "eis-me-aqui" | "sal-da-terra" | "nao-temas" | "graca" | "ide";

export type Product = {
  slug: string;
  name: string;
  print: PrintId;
  verseRef: string;
  verseText: string;
  blurb: string;
  colors: ColorId[];
  /**
   * URLs públicas dos arquivos finais de impressão (PNG 300 dpi, fundo transparente),
   * uma por cor de tinta. Enquanto estiver vazio, a peça aparece na loja mas
   * o checkout recusa o pedido: a Dimona não tem o que imprimir.
   */
  printFiles?: Partial<Record<"light" | "dark", { front?: string; back?: string }>>;
};

export const PRODUCTS: Product[] = [
  {
    slug: "estrela-da-manha",
    name: "Estrela da Manhã",
    print: "estrela",
    verseRef: "Apocalipse 22:16",
    verseText: "Eu sou a raiz e a geração de Davi, a resplandecente Estrela da Manhã.",
    blurb:
      "A peça que abre o drop. Estrela grande nas costas, estrela pequena no peito e na manga. Quem sabe o versículo entende na hora.",
    colors: ["preto", "branco", "marrom", "offwhite", "verde-musgo"],
  },
  {
    slug: "eis-me-aqui",
    name: "Eis-me Aqui",
    print: "eis-me-aqui",
    verseRef: "Isaías 6:8",
    verseText: "Eis-me aqui, envia-me a mim.",
    blurb:
      "Letra gótica em tamanho de parede, ocupando as costas inteiras. Resposta curta para uma pergunta grande.",
    colors: ["offwhite", "preto", "marrom"],
  },
  {
    slug: "nao-temas",
    name: "Não Temas",
    print: "nao-temas",
    verseRef: "Isaías 41:10",
    verseText: "Não temas, porque eu sou contigo.",
    blurb:
      "Tipografia larga empilhada com eco. Pra usar no dia em que você mais precisar ler isso.",
    colors: ["verde-musgo", "preto", "branco"],
  },
  {
    slug: "sal-da-terra",
    name: "Sal da Terra",
    print: "sal-da-terra",
    verseRef: "Mateus 5:13",
    verseText: "Vós sois o sal da terra.",
    blurb:
      "Selo circular nas costas com a estrela no centro. Discreta de longe, direta de perto.",
    colors: ["branco", "offwhite", "preto", "marrom"],
  },
  {
    slug: "graca-sobre-graca",
    name: "Graça sobre Graça",
    print: "graca",
    verseRef: "João 1:16",
    verseText: "Todos nós recebemos da sua plenitude, e graça sobre graça.",
    blurb:
      "Gótico com moldura fina e o versículo inteiro embaixo. A mais clássica do drop.",
    colors: ["marrom", "preto", "offwhite", "verde-musgo"],
  },
  {
    slug: "ide",
    name: "Ide",
    print: "ide",
    verseRef: "Marcos 16:15",
    verseText: "Ide por todo o mundo e pregai o evangelho a toda criatura.",
    blurb:
      "Três letras gigantes e o mapa das estrelas atrás. Uma palavra que já é missão inteira.",
    colors: ["preto", "branco", "verde-musgo", "offwhite"],
  },
];

export function getProduct(slug: string) {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function inkTone(color: ColorId): "light" | "dark" {
  // Tecido claro leva tinta escura, e vice-versa.
  return COLORS[color].dark ? "light" : "dark";
}

/**
 * Código Dimona (dimona_sku_id) da peça lisa.
 * A tabela tem 11 dígitos; o exemplo da documentação tem 12.
 * Se a Dimona confirmar o zero à esquerda, ligue DIMONA_SKU_PAD=1 no ambiente.
 */
export function dimonaSkuId(color: ColorId, size: Size): string {
  const table = dimona.skus[COLORS[color].dimonaName] as Record<Size, string>;
  const raw = table[size];
  return process.env.DIMONA_SKU_PAD === "1" ? raw.padStart(12, "0") : raw;
}

/** SKU interno da loja: estampa + cor + tamanho. */
export function storeSku(slug: string, color: ColorId, size: Size) {
  return `VX-${slug}-${color}-${size}`.toUpperCase();
}

export function formatBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export const FABRIC_SPECS = [
  { k: "Malha", v: "100% algodão" },
  { k: "Gramatura", v: "220 g/m²" },
  { k: "Fio", v: "20.1 penteado" },
  { k: "Gola", v: "Ribana encorpada" },
  { k: "Caimento", v: "Oversized, ombro caído" },
  { k: "Estampa", v: "Silk Digital HD" },
] as const;
