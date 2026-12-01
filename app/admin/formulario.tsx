"use client";

import { useActionState, type ReactNode } from "react";
import { guardarAdmin } from "./acciones";

export function FormularioAdmin({ entidad, children }: { entidad: string; children: ReactNode }) {
  const [estado, accion, pendiente] = useActionState(guardarAdmin, { ok:false,mensaje:"" });
  return (
    <form action={accion} className="space-y-4">
      <input type="hidden" name="entidad" value={entidad} />
      <fieldset disabled={pendiente} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pendiente} className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60">
          {pendiente ? "Guardando…" : "Guardar"}
        </button>
        {estado.mensaje && <p role={estado.ok ? "status" : "alert"} className={estado.ok ? "text-sm text-emerald-800" : "text-sm text-red-700"}>{estado.mensaje}</p>}
      </div>
    </form>
  );
}
