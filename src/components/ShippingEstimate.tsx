"use client";

import { useState } from "react";

export type Quote = { name: string; value: number; business_days: number; delivery_method_id: number };

export function formatCep(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export async function fetchQuotes(cep: string, quantity: number) {
  const res = await fetch("/api/frete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ zipcode: cep, quantity }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Não deu pra calcular o frete.");
  return data as { quotes: Quote[]; simulated: boolean };
}

export function ShippingEstimate({ className = "" }: { className?: string }) {
  const [cep, setCep] = useState("");
  const [state, setState] = useState<
    { kind: "idle" } | { kind: "loading" } | { kind: "error"; msg: string } | { kind: "ok"; quotes: Quote[]; simulated: boolean }
  >({ kind: "idle" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cep.replace(/\D/g, "").length !== 8) {
      setState({ kind: "error", msg: "O CEP tem 8 números." });
      return;
    }
    setState({ kind: "loading" });
    try {
      const r = await fetchQuotes(cep, 1);
      setState({ kind: "ok", ...r });
    } catch (err) {
      setState({ kind: "error", msg: (err as Error).message });
    }
  };

  return (
    <form onSubmit={submit} className={className} noValidate>
      <label htmlFor="cep-estimativa" className="label text-ink-soft">
        Calcular frete
      </label>
      <div className="mt-2 flex border-b border-ink">
        <input
          id="cep-estimativa"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          value={cep}
          onChange={(e) => setCep(formatCep(e.target.value))}
          className="tabular h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-soft/60"
        />
        <button type="submit" className="label px-2 hover:text-navy disabled:opacity-50" disabled={state.kind === "loading"}>
          {state.kind === "loading" ? "Calculando…" : "Calcular"}
        </button>
      </div>
      <div aria-live="polite">
        {state.kind === "error" && <p className="mt-2 text-sm text-alert">{state.msg}</p>}
        {state.kind === "ok" && (
          <ul className="mt-3 space-y-1.5 text-sm">
            {state.quotes.map((q) => (
              <li key={q.delivery_method_id} className="flex justify-between gap-4">
                <span>{q.name}</span>
                <span className="tabular text-ink-soft">
                  {q.business_days} dias úteis ·{" "}
                  <span className="text-ink">{q.value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                </span>
              </li>
            ))}
            {state.simulated && <li className="label pt-1 text-ink-soft">Valores de teste: a chave da Dimona ainda não foi ligada.</li>}
          </ul>
        )}
      </div>
    </form>
  );
}
