import { NextResponse } from "next/server";
import { DimonaError, dimonaConfigured, getOrder } from "@/lib/dimona";

export async function GET(req: Request) {
  const ref = new URL(req.url).searchParams.get("ref")?.trim().toUpperCase() ?? "";
  if (!/^VX[A-Z0-9]{6,20}$/.test(ref)) {
    return NextResponse.json({ error: "Esse número não parece um pedido VIXIT. Ele começa com VX." }, { status: 400 });
  }
  if (!dimonaConfigured()) {
    return NextResponse.json({ error: "O rastreio ainda não foi ligado na loja." }, { status: 503 });
  }
  try {
    const o = await getOrder(ref);
    return NextResponse.json({
      ref,
      status: o.status,
      shipping: o.shipping_method_name,
      createdAt: o.created_at,
      trackingUrl: o.tracking_url,
      trackingCode: o.tracking_code,
    });
  } catch (e) {
    if (e instanceof DimonaError && e.status === 404) {
      return NextResponse.json(
        { error: "Ainda não achamos esse pedido. Se você acabou de pagar, ele aparece aqui em alguns minutos." },
        { status: 404 },
      );
    }
    console.error("[pedido]", e);
    return NextResponse.json({ error: "Não deu pra consultar agora. Tente de novo em instantes." }, { status: 502 });
  }
}
