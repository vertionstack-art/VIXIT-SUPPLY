"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "@/components/brand";

type Result = {
  ref: string;
  status: string;
  shipping: string;
  createdAt: string;
  trackingUrl: string | null;
  trackingCode: string | null;
};

export function OrderLookup() {
  const params = useSearchParams();
  // useSearchParams já força este trecho a renderizar só no navegador (dentro do Suspense).
  const [ref, setRef] = useState(
    () => params.get("ref") ?? (typeof window !== "undefined" ? sessionStorage.getItem("vixit-last-order") : null) ?? "",
  );
  const [state, setState] = useState<{ kind: "idle" | "loading" } | { kind: "error"; msg: string } | { kind: "ok"; data: Result }>({
    kind: "idle",
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ kind: "loading" });
    try {
      const res = await fetch(`/api/pedido?ref=${encodeURIComponent(ref.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setState({ kind: "ok", data });
    } catch (err) {
      setState({ kind: "error", msg: (err as Error).message || "Não deu pra consultar agora." });
    }
  };

  return (
    <div className="mt-12">
      <form onSubmit={submit} className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <label className="block flex-1">
          <span className="label text-ink-soft">Número do pedido</span>
          <input
            value={ref}
            onChange={(e) => setRef(e.target.value.toUpperCase())}
            placeholder="VX..."
            autoComplete="off"
            spellCheck={false}
            className="display-tight mt-2 h-16 w-full border-b border-ink bg-transparent text-2xl tracking-wide uppercase outline-none placeholder:text-ink-soft/40 focus:border-navy"
          />
        </label>
        <button
          type="submit"
          disabled={state.kind === "loading" || ref.trim().length < 4}
          className="label flex h-16 items-center justify-between gap-6 rounded-full bg-ink px-8 text-bone transition-colors hover:bg-navy disabled:opacity-50"
        >
          {state.kind === "loading" ? "Consultando…" : "Consultar"} <ArrowRight />
        </button>
      </form>

      <div aria-live="polite" className="mt-10">
        {state.kind === "error" && <p className="text-alert">{state.msg}</p>}
        {state.kind === "ok" && (
          <div className="grid gap-px border border-line bg-line sm:grid-cols-3">
            <Cell k="Pedido" v={state.data.ref} />
            <Cell k="Status" v={state.data.status} strong />
            <Cell k="Entrega" v={state.data.shipping || "—"} />
            <div className="bg-paper p-6 sm:col-span-3">
              {state.data.trackingUrl ? (
                <a href={state.data.trackingUrl} target="_blank" rel="noreferrer" className="label inline-flex items-center gap-3 underline">
                  Abrir rastreio {state.data.trackingCode ? `(${state.data.trackingCode})` : ""} <ArrowRight />
                </a>
              ) : (
                <p className="text-ink-soft">O código de rastreio aparece aqui assim que a peça sair pra entrega.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Cell({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="bg-paper p-6">
      <p className="label text-ink-soft">{k}</p>
      <p className={`mt-2 ${strong ? "display-tight text-xl text-navy" : "text-lg"}`}>{v}</p>
    </div>
  );
}
