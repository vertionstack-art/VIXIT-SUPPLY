import { NextResponse } from "next/server";
import { createOrder } from "@/lib/dimona";
import { getPayment, verifyWebhookSignature } from "@/lib/mercadopago";
import { siteUrl, toDimonaOrder, type OrderMetadata } from "@/lib/order";

/*
 * Mercado Pago avisa aqui quando um pagamento muda.
 * Pagamento aprovado => pedido criado na Dimona com o mesmo número (order_ref).
 * A Dimona recusa número repetido, então reenvios do MP não duplicam pedido.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const body = (await req.json().catch(() => ({}))) as { type?: string; data?: { id?: string | number } };
  const type = url.searchParams.get("type") ?? body.type;
  const dataId = String(url.searchParams.get("data.id") ?? body.data?.id ?? "");

  if (type !== "payment" || !dataId) {
    return NextResponse.json({ ignored: true });
  }

  const ok = verifyWebhookSignature({
    signature: req.headers.get("x-signature"),
    requestId: req.headers.get("x-request-id"),
    dataId,
  });
  if (!ok) {
    return NextResponse.json({ error: "assinatura inválida" }, { status: 401 });
  }

  try {
    const payment = await getPayment(dataId);
    if (payment.status !== "approved") {
      return NextResponse.json({ status: payment.status });
    }
    const meta = payment.metadata as unknown as OrderMetadata;
    if (!meta?.order_ref || !Array.isArray(meta.lines)) {
      console.error("[mp-webhook] pagamento sem metadata de pedido", payment.id);
      return NextResponse.json({ error: "sem metadata" }, { status: 422 });
    }
    const result = await createOrder(toDimonaOrder(meta, siteUrl()));
    console.info("[mp-webhook] pedido", meta.order_ref, result.created ? "criado na Dimona" : "já existia");
    return NextResponse.json({ ok: true, order: meta.order_ref });
  } catch (e) {
    // 500 faz o Mercado Pago tentar de novo mais tarde.
    console.error("[mp-webhook]", e);
    return NextResponse.json({ error: "falha ao processar" }, { status: 500 });
  }
}
