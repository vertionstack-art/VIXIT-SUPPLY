"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { COLORS, PRICE_CENTS, formatBRL, getProduct } from "@/lib/catalog";
import { cartCount, useCart } from "@/lib/cart";
import { useHydrated } from "@/lib/use-hydrated";
import { ArrowRight } from "@/components/brand";
import { Tee } from "@/components/Tee";
import { fetchQuotes, formatCep, type Quote } from "@/components/ShippingEstimate";

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");

const maskCpf = (v: string) =>
  v
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

type Form = {
  name: string;
  email: string;
  cpf: string;
  phone: string;
  zipcode: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
};

const EMPTY: Form = {
  name: "",
  email: "",
  cpf: "",
  phone: "",
  zipcode: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
};

export function CheckoutForm() {
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const params = useSearchParams();
  const [f, setF] = useState<Form>(EMPTY);
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [simulated, setSimulated] = useState(false);
  const [method, setMethod] = useState<number | null>(null);
  const [cepState, setCepState] = useState<"idle" | "loading" | "error">("idle");
  const [cepMsg, setCepMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("pagamento") === "falhou" ? "O pagamento não foi concluído. Seu carrinho continua aqui: tente de novo ou escolha outra forma." : null,
  );

  const count = cartCount(lines);
  const subtotal = count * PRICE_CENTS;
  const shipping = quotes?.find((q) => q.delivery_method_id === method);
  const total = subtotal + Math.round((shipping?.value ?? 0) * 100);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  const lookupCep = async (raw: string) => {
    const cep = raw.replace(/\D/g, "");
    if (cep.length !== 8) return;
    setCepState("loading");
    setCepMsg("");
    try {
      const [via, frete] = await Promise.all([
        fetch(`https://viacep.com.br/ws/${cep}/json/`).then((r) => r.json()).catch(() => null),
        fetchQuotes(cep, Math.max(1, count)),
      ]);
      if (via && !via.erro) {
        setF((s) => ({
          ...s,
          street: via.logradouro || s.street,
          neighborhood: via.bairro || s.neighborhood,
          city: via.localidade || s.city,
          state: via.uf || s.state,
        }));
      }
      setQuotes(frete.quotes);
      setSimulated(frete.simulated);
      setMethod(frete.quotes[0]?.delivery_method_id ?? null);
      setCepState("idle");
    } catch (e) {
      setQuotes(null);
      setCepState("error");
      setCepMsg((e as Error).message);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!method) {
      setError("Informe o CEP e escolha uma opção de frete.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines,
          customer: { name: f.name, email: f.email, cpf: f.cpf, phone: f.phone },
          address: {
            zipcode: f.zipcode,
            street: f.street,
            number: f.number,
            complement: f.complement,
            neighborhood: f.neighborhood,
            city: f.city,
            state: f.state,
          },
          delivery_method_id: method,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Não foi possível abrir o pagamento.");
      sessionStorage.setItem("vixit-last-order", data.orderRef);
      window.location.href = data.url;
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  };

  if (!hydrated) return <div className="h-96" />;

  if (lines.length === 0) {
    return (
      <div className="mt-12 max-w-xl">
        <p className="text-lg text-ink-soft">Sua sacola está vazia, então ainda não tem o que finalizar.</p>
        <Link href="/loja" className="label mt-6 inline-flex items-center gap-3 rounded-full bg-ink px-6 py-4 text-bone hover:bg-navy">
          Ir pra loja <ArrowRight />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-10 grid gap-12 md:mt-14 lg:grid-cols-12" noValidate={false}>
      <div className="space-y-12 lg:col-span-7">
        <Group title="Contato">
          <Field label="Nome completo" className="sm:col-span-2">
            <input required autoComplete="name" value={f.name} onChange={set("name")} minLength={3} />
          </Field>
          <Field label="E-mail" hint="O comprovante e o rastreio vão pra cá.">
            <input required type="email" autoComplete="email" value={f.email} onChange={set("email")} />
          </Field>
          <Field label="Celular">
            <input
              required
              type="tel"
              autoComplete="tel-national"
              inputMode="tel"
              value={f.phone}
              onChange={(e) => setF((s) => ({ ...s, phone: maskPhone(e.target.value) }))}
              placeholder="(11) 90000-0000"
              pattern="\(\d{2}\) \d{4,5}-\d{4}"
            />
          </Field>
          <Field label="CPF" hint="Obrigatório pra emitir a nota fiscal.">
            <input
              required
              inputMode="numeric"
              value={f.cpf}
              onChange={(e) => setF((s) => ({ ...s, cpf: maskCpf(e.target.value) }))}
              placeholder="000.000.000-00"
              pattern="\d{3}\.\d{3}\.\d{3}-\d{2}"
            />
          </Field>
        </Group>

        <Group title="Entrega">
          <Field label="CEP" hint={cepState === "loading" ? "Buscando endereço e frete…" : undefined} error={cepState === "error" ? cepMsg : undefined}>
            <input
              required
              inputMode="numeric"
              autoComplete="postal-code"
              value={f.zipcode}
              placeholder="00000-000"
              onChange={(e) => {
                const v = formatCep(e.target.value);
                setF((s) => ({ ...s, zipcode: v }));
                if (v.replace(/\D/g, "").length === 8) lookupCep(v);
                else setQuotes(null);
              }}
            />
          </Field>
          <Field label="Rua" className="sm:col-span-2">
            <input required autoComplete="address-line1" value={f.street} onChange={set("street")} />
          </Field>
          <Field label="Número">
            <input required autoComplete="address-line2" value={f.number} onChange={set("number")} />
          </Field>
          <Field label="Complemento (opcional)">
            <input value={f.complement} onChange={set("complement")} />
          </Field>
          <Field label="Bairro">
            <input required value={f.neighborhood} onChange={set("neighborhood")} />
          </Field>
          <Field label="Cidade">
            <input required autoComplete="address-level2" value={f.city} onChange={set("city")} />
          </Field>
          <Field label="Estado">
            <select required autoComplete="address-level1" value={f.state} onChange={set("state")}>
              <option value="">UF</option>
              {UFS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </Field>
        </Group>

        <Group title="Frete" single>
          {!quotes ? (
            <p className="text-ink-soft">Digite o CEP acima e as opções aparecem aqui.</p>
          ) : (
            <div role="radiogroup" aria-label="Opções de frete" className="divide-y divide-line border-y border-line">
              {quotes.map((q) => (
                <label key={q.delivery_method_id} className="flex cursor-pointer items-center gap-4 py-4">
                  <input
                    type="radio"
                    name="frete"
                    checked={method === q.delivery_method_id}
                    onChange={() => setMethod(q.delivery_method_id)}
                    className="size-4 accent-[var(--color-navy)]"
                  />
                  <span className="flex-1">
                    <span className="block font-medium">{q.name}</span>
                    <span className="text-sm text-ink-soft">{q.business_days} dias úteis após a produção</span>
                  </span>
                  <span className="tabular">{q.value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                </label>
              ))}
              {simulated && <p className="label py-3 text-ink-soft">Valores de teste: a chave da Dimona ainda não foi ligada.</p>}
            </div>
          )}
        </Group>
      </div>

      <aside className="lg:col-span-5">
        <div className="bg-paper p-6 md:p-8 lg:sticky lg:top-[calc(var(--header-h)+24px)]">
          <h2 className="display text-2xl">Resumo</h2>
          <ul className="mt-6 divide-y divide-line">
            {lines.map((l) => {
              const p = getProduct(l.slug);
              if (!p) return null;
              return (
                <li key={`${l.slug}-${l.color}-${l.size}`} className="flex items-center gap-4 py-3">
                  <div className="w-16 shrink-0 bg-tile p-1.5">
                    <Tee color={l.color} print={p.print} side="back" className="w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="display-tight truncate text-sm">{p.name}</p>
                    <p className="label mt-0.5 text-ink-soft">
                      {COLORS[l.color].name} · {l.size} · {l.qty}x
                    </p>
                  </div>
                  <p className="tabular text-sm">{formatBRL(PRICE_CENTS * l.qty)}</p>
                </li>
              );
            })}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd className="tabular">{formatBRL(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-soft">Frete</dt>
              <dd className="tabular">{shipping ? formatBRL(Math.round(shipping.value * 100)) : "—"}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="label">Total</dt>
              <dd className="display-tight tabular text-2xl">{formatBRL(total)}</dd>
            </div>
          </dl>

          {error && (
            <p role="alert" className="mt-5 border border-alert/40 bg-alert/5 p-3 text-sm text-alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="label mt-6 flex h-16 w-full items-center justify-between rounded-full bg-ink px-7 text-bone transition-colors hover:bg-navy disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? "Abrindo pagamento…" : "Pagar com Mercado Pago"}
            <ArrowRight />
          </button>
          <p className="mt-3 text-center text-xs text-ink-soft">Pix, cartão ou boleto. Você vai pra página segura do Mercado Pago.</p>
        </div>
      </aside>
    </form>
  );
}

function Group({ title, children, single }: { title: string; children: React.ReactNode; single?: boolean }) {
  return (
    <fieldset>
      <legend className="display-tight mb-6 text-xl">{title}</legend>
      <div className={single ? "" : "grid gap-x-6 gap-y-6 sm:grid-cols-2"}>{children}</div>
    </fieldset>
  );
}

function Field({
  label,
  hint,
  error,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactElement;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label text-ink-soft">{label}</span>
      <span className="mt-1.5 block border-b border-line-strong transition-colors focus-within:border-navy [&>input]:h-11 [&>input]:w-full [&>input]:bg-transparent [&>input]:text-base [&>input]:outline-none [&>input]:placeholder:text-ink-soft/50 [&>select]:h-11 [&>select]:w-full [&>select]:bg-transparent [&>select]:text-base [&>select]:outline-none">
        {children}
      </span>
      {error ? (
        <span role="alert" className="mt-1.5 block text-xs text-alert">
          {error}
        </span>
      ) : (
        hint && <span className="mt-1.5 block text-xs text-ink-soft">{hint}</span>
      )}
    </label>
  );
}
