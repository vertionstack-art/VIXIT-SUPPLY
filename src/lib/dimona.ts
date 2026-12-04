import "server-only";

/*
 * Cliente da API V2 da Dimona.
 * Documentação: https://api.camisadimona.com.br/
 * A chave fica em DIMONA_API_KEY (Minha conta > Avançado no site da Dimona). Nunca no front.
 */

const BASE = process.env.DIMONA_API_BASE ?? "https://admin.camisadimona.com.br";

export type ShippingQuote = {
  name: string;
  value: number;
  business_days: number;
  delivery_method_id: number;
};

export type DimonaOrderItem = {
  name: string;
  sku: string;
  qty: number;
  dimona_sku_id: string;
  /** [frente, costas] — URLs públicas das artes em alta resolução. */
  designs: string[];
  mocks?: string[];
};

export type DimonaOrder = {
  order_id: string;
  shipping_speed?: "pac" | "sedex";
  delivery_method_id?: string;
  customer_name: string;
  customer_document: string;
  customer_email: string;
  webhook_url?: string;
  items: DimonaOrderItem[];
  address: {
    name: string;
    street: string;
    number: string;
    complement?: string;
    city: string;
    state: string;
    zipcode: string;
    neighborhood: string;
    phone: string;
    country: "BR";
  };
};

export type DimonaOrderStatus = {
  dimona_id: string;
  status: string;
  status_id: number;
  shipping_cost: number;
  shipping_method_name: string;
  total_value: number;
  created_at: string;
  tracking_url: string | null;
  tracking_code: string | null;
};

export class DimonaError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export function dimonaConfigured() {
  return Boolean(process.env.DIMONA_API_KEY);
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = process.env.DIMONA_API_KEY;
  if (!key) throw new DimonaError("DIMONA_API_KEY não configurada", 503);

  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "api-key": key,
      Accept: "application/json",
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    /* a Dimona às vezes responde texto puro */
  }
  if (!res.ok) {
    const msg = typeof body === "string" ? body : JSON.stringify(body);
    throw new DimonaError(msg || `Dimona respondeu ${res.status}`, res.status);
  }
  return body as T;
}

export function quoteShipping(zipcode: string, quantity: number) {
  return call<ShippingQuote[]>("/api/v2/shipping", {
    method: "POST",
    body: JSON.stringify({ zipcode, quantity: String(quantity) }),
  });
}

/** Cria o pedido. A Dimona recusa order_id repetido (422), o que nos protege de duplicar. */
export async function createOrder(order: DimonaOrder) {
  try {
    return { created: true as const, body: await call<unknown>("/api/v2/order", { method: "POST", body: JSON.stringify(order) }) };
  } catch (e) {
    if (e instanceof DimonaError && e.status === 422 && /j[aá] existe/i.test(e.message)) {
      return { created: false as const, body: e.message };
    }
    throw e;
  }
}

export function getOrder(orderId: string) {
  return call<DimonaOrderStatus>(`/api/v2/order/${encodeURIComponent(orderId)}`);
}

/** Cotação de exemplo para desenvolver sem a chave da Dimona. Nunca usada em produção. */
export function mockQuote(zipcode: string): ShippingQuote[] {
  const far = /^[4-7]/.test(zipcode);
  return [
    { name: "Correios PAC (simulação)", value: far ? 24.9 : 17.9, business_days: far ? 11 : 8, delivery_method_id: 1 },
    { name: "Correios Sedex (simulação)", value: far ? 39.9 : 27.9, business_days: far ? 6 : 4, delivery_method_id: 2 },
  ];
}
