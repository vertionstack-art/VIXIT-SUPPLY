import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Mercado Pago, Checkout Pro (Pix, cartão e boleto) via REST.
 * Credenciais: MP_ACCESS_TOKEN e MP_WEBHOOK_SECRET (painel do Mercado Pago > Suas integrações).
 */

const API = "https://api.mercadopago.com";

export function mpConfigured() {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

async function mp<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("MP_ACCESS_TOKEN não configurado");
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`Mercado Pago ${res.status}: ${await res.text()}`);
  }
  return res.json() as Promise<T>;
}

export type PreferenceInput = {
  externalReference: string;
  items: { id: string; title: string; quantity: number; unit_price: number; picture_url?: string }[];
  shippingCost: number;
  payer: { name: string; email: string; cpf: string; phone: string };
  metadata: Record<string, unknown>;
  siteUrl: string;
  idempotencyKey: string;
};

export function createPreference(input: PreferenceInput) {
  const { siteUrl } = input;
  const isPublic = siteUrl.startsWith("https://");
  return mp<{ id: string; init_point: string; sandbox_init_point: string }>("/checkout/preferences", {
    method: "POST",
    headers: { "X-Idempotency-Key": input.idempotencyKey },
    body: JSON.stringify({
      external_reference: input.externalReference,
      items: input.items.map((i) => ({ ...i, currency_id: "BRL", category_id: "fashion" })),
      shipments: { cost: input.shippingCost, mode: "not_specified" },
      payer: {
        name: input.payer.name,
        email: input.payer.email,
        identification: { type: "CPF", number: input.payer.cpf },
      },
      payment_methods: { installments: 3 },
      statement_descriptor: "VIXIT SUPPLY",
      metadata: input.metadata,
      back_urls: {
        success: `${siteUrl}/pedido/confirmado`,
        pending: `${siteUrl}/pedido/confirmado`,
        failure: `${siteUrl}/checkout?pagamento=falhou`,
      },
      ...(isPublic && {
        auto_return: "approved",
        notification_url: `${siteUrl}/api/webhooks/mercadopago`,
      }),
    }),
  });
}

export type Payment = {
  id: number;
  status: "approved" | "pending" | "in_process" | "rejected" | "cancelled" | "refunded" | "charged_back";
  external_reference: string;
  transaction_amount: number;
  metadata: Record<string, unknown>;
};

export function getPayment(id: string) {
  return mp<Payment>(`/v1/payments/${encodeURIComponent(id)}`);
}

/**
 * Valida o cabeçalho x-signature do webhook.
 * Manifesto: id:<data.id>;request-id:<x-request-id>;ts:<ts>;
 */
export function verifyWebhookSignature(opts: {
  signature: string | null;
  requestId: string | null;
  dataId: string;
}) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret || !opts.signature) return false;
  const parts = Object.fromEntries(
    opts.signature.split(",").map((p) => p.trim().split("=") as [string, string]),
  );
  if (!parts.ts || !parts.v1) return false;
  const id = /^[a-z0-9]+$/i.test(opts.dataId) ? opts.dataId.toLowerCase() : opts.dataId;
  let manifest = `id:${id};`;
  if (opts.requestId) manifest += `request-id:${opts.requestId};`;
  manifest += `ts:${parts.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
