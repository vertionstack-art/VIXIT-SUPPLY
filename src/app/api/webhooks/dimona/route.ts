import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

/*
 * A Dimona manda um POST a cada mudança de status do pedido.
 * Configure a URL em camisadimona.com.br/loja/conta/avancado:
 *   https://SEU-DOMINIO/api/webhooks/dimona
 * O corpo traz a própria api_key, que usamos para conferir a origem.
 */
type DimonaWebhook = {
  api_key?: string;
  dimona_id?: string;
  status_id?: number;
  name?: string;
  seller_id?: string;
  tracking_url?: string;
};

function sameKey(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as DimonaWebhook | null;
  const key = process.env.DIMONA_API_KEY;
  if (!body || !key || !body.api_key || !sameKey(body.api_key, key)) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }

  console.info("[dimona-webhook]", body.dimona_id, body.status_id, body.name, body.tracking_url ?? "");
  // Próximo passo natural: mandar e-mail ao cliente quando o status virar "Enviado".
  return NextResponse.json({ ok: true });
}
