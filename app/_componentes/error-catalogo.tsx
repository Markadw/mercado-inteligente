"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Error esperado de la consulta: vuelve a pedir la ruta al servidor sin recargar la página. */
export function ErrorCatalogo({ mensaje }: { mensaje: string }) {
  const router = useRouter();
  const [reintentando, startTransition] = useTransition();

  return (
    <div role="alert" className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
      <p className="text-base font-semibold text-slate-900">{mensaje}</p>
      <p className="mt-1 text-sm text-slate-600">Inténtalo de nuevo en unos momentos.</p>
      <button
        type="button"
        onClick={() => startTransition(() => router.refresh())}
        disabled={reintentando}
        className="mt-5 inline-flex h-10 items-center rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-wait disabled:opacity-70"
      >
        {reintentando ? "Reintentando…" : "Reintentar"}
      </button>
    </div>
  );
}
