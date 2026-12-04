import "server-only";
import { z } from "zod";
import {
  COLORS,
  PRICE_CENTS,
  SIZES,
  dimonaSkuId,
  getProduct,
  inkTone,
  storeSku,
  type ColorId,
  type Size,
} from "./catalog";
import type { DimonaOrder } from "./dimona";

const colorIds = Object.keys(COLORS) as [ColorId, ...ColorId[]];

export const lineSchema = z.object({
  slug: z.string().min(1),
  color: z.enum(colorIds),
  size: z.enum(SIZES),
  qty: z.number().int().min(1).max(10),
});

const onlyDigits = (s: string) => s.replace(/\D/g, "");

export function validCpf(raw: string) {
  const cpf = onlyDigits(raw);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

export const checkoutSchema = z.object({
  lines: z.array(lineSchema).min(1).max(20),
  customer: z.object({
    name: z.string().trim().min(3).max(120),
    email: z.email(),
    cpf: z.string().transform(onlyDigits).refine(validCpf, "CPF inválido"),
    phone: z.string().transform(onlyDigits).refine((s) => s.length >= 10 && s.length <= 11, "Telefone inválido"),
  }),
  address: z.object({
    zipcode: z.string().transform(onlyDigits).refine((s) => s.length === 8, "CEP inválido"),
    street: z.string().trim().min(2).max(160),
    number: z.string().trim().min(1).max(12),
    complement: z.string().trim().max(80).optional().default(""),
    neighborhood: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().length(2).transform((s) => s.toUpperCase()),
  }),
  delivery_method_id: z.number().int(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

/** O que viaja no metadata do Mercado Pago (chaves em snake_case: o MP converte as outras). */
export type OrderMetadata = {
  order_ref: string;
  lines: { slug: string; color: ColorId; size: Size; qty: number }[];
  customer: CheckoutInput["customer"];
  address: CheckoutInput["address"];
  delivery_method_id: number;
};

export function priceLines(lines: CheckoutInput["lines"]) {
  const priced = lines.map((l) => {
    const product = getProduct(l.slug);
    if (!product) throw new OrderError(`Produto não encontrado: ${l.slug}`);
    if (!product.colors.includes(l.color)) {
      throw new OrderError(`${product.name} não existe na cor ${COLORS[l.color].name}`);
    }
    return { ...l, product, unitCents: PRICE_CENTS };
  });
  const subtotalCents = priced.reduce((n, l) => n + l.unitCents * l.qty, 0);
  return { priced, subtotalCents };
}

/** Garante que toda estampa do carrinho já tem arquivo final de impressão. */
export function assertPrintable(lines: CheckoutInput["lines"]) {
  for (const l of lines) {
    const product = getProduct(l.slug)!;
    const files = product.printFiles?.[inkTone(l.color)];
    if (!files?.front && !files?.back) {
      throw new OrderError(
        `A estampa "${product.name}" ainda está sem arquivo final de impressão. Ela volta pra venda assim que a arte estiver pronta.`,
        409,
      );
    }
  }
}

export class OrderError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

function absolute(url: string, siteUrl: string) {
  return url.startsWith("http") ? url : `${siteUrl}${url}`;
}

export function toDimonaOrder(meta: OrderMetadata, siteUrl: string): DimonaOrder {
  return {
    order_id: meta.order_ref,
    delivery_method_id: String(meta.delivery_method_id),
    shipping_speed: "pac",
    customer_name: meta.customer.name,
    customer_document: meta.customer.cpf,
    customer_email: meta.customer.email,
    webhook_url: siteUrl.startsWith("https://") ? `${siteUrl}/api/webhooks/dimona` : undefined,
    items: meta.lines.map((l) => {
      const product = getProduct(l.slug)!;
      const files = product.printFiles?.[inkTone(l.color)] ?? {};
      return {
        name: `${product.name} Oversized ${COLORS[l.color].name} ${l.size}`,
        sku: storeSku(l.slug, l.color, l.size),
        qty: l.qty,
        dimona_sku_id: dimonaSkuId(l.color, l.size),
        designs: [files.front ? absolute(files.front, siteUrl) : "", files.back ? absolute(files.back, siteUrl) : ""],
        mocks: [],
      };
    }),
    address: {
      name: meta.customer.name,
      street: meta.address.street,
      number: meta.address.number,
      complement: meta.address.complement || undefined,
      city: meta.address.city,
      state: meta.address.state,
      zipcode: meta.address.zipcode,
      neighborhood: meta.address.neighborhood,
      phone: meta.customer.phone,
      country: "BR",
    },
  };
}

export function newOrderRef() {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `VX${t}${r}`;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
