import { NextResponse } from "next/server";
import { COLORS } from "@/lib/catalog";
import { dimonaConfigured, mockQuote, quoteShipping } from "@/lib/dimona";
import { createPreference, mpConfigured } from "@/lib/mercadopago";
import {
  OrderError,
  assertPrintable,
  checkoutSchema,
  newOrderRef,
  priceLines,
  siteUrl,
  type OrderMetadata,
} from "@/lib/order";

export async function POST(req: Request) {
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { error: first?.message && first.message.length < 60 ? first.message : "Confira os dados do formulário." },
      { status: 400 },
    );
  }
  const input = parsed.data;

  try {
    const { priced } = priceLines(input.lines);
    assertPrintable(input.lines);

    if (!mpConfigured()) {
      throw new OrderError("O pagamento ainda não foi configurado na loja. Volte em breve.", 503);
    }

    // Frete recalculado no servidor: o valor que veio do navegador não vale.
    const qty = input.lines.reduce((n, l) => n + l.qty, 0);
    const quotes = dimonaConfigured()
      ? await quoteShipping(input.address.zipcode, qty)
      : process.env.NODE_ENV === "production"
        ? []
        : mockQuote(input.address.zipcode);
    const shipping = quotes.find((q) => q.delivery_method_id === input.delivery_method_id);
    if (!shipping) throw new OrderError("Essa opção de frete não está mais disponível. Escolha outra.", 409);

    const orderRef = newOrderRef();
    const site = siteUrl();
    const metadata: OrderMetadata = {
      order_ref: orderRef,
      lines: input.lines,
      customer: input.customer,
      address: input.address,
      delivery_method_id: shipping.delivery_method_id,
    };

    const pref = await createPreference({
      externalReference: orderRef,
      idempotencyKey: orderRef,
      siteUrl: site,
      shippingCost: Number(shipping.value.toFixed(2)),
      payer: input.customer,
      metadata,
      items: priced.map((l) => ({
        id: `${l.slug}-${l.color}-${l.size}`,
        title: `${l.product.name} · Oversized ${COLORS[l.color].name} · ${l.size}`,
        quantity: l.qty,
        unit_price: l.unitCents / 100,
      })),
    });

    return NextResponse.json({ url: pref.init_point, orderRef });
  } catch (e) {
    if (e instanceof OrderError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    console.error("[checkout]", e);
    return NextResponse.json(
      { error: "Algo travou do nosso lado ao abrir o pagamento. Seu carrinho continua salvo: tente de novo." },
      { status: 500 },
    );
  }
}
