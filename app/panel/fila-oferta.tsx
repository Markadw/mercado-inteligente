"use client";

import { useActionState, useId, useState } from "react";
import type { OfertaPanel } from "@/lib/panel/datos";
import { guardarOferta, type EstadoOferta } from "./acciones";

const inicial: EstadoOferta = { estado: "inicial" };

/** La más reciente según la versión del servidor. */
function masReciente(...ofertas: (OfertaPanel | null)[]) {
  return ofertas
    .filter((o): o is OfertaPanel => o !== null)
    .reduce((a, b) => (b.version > a.version ? b : a));
}

/**
 * Una oferta editable. El estado de la acción vive aquí; los campos viven en
 * <Campos>, que solo se vuelve a montar cuando cambia la versión que se está
 * editando. Ante un error o un conflicto, lo escrito se conserva hasta que el
 * operador decida cargar los valores actuales.
 */
export function FilaOferta({ oferta }: { oferta: OfertaPanel }) {
  const [estado, accion, guardando] = useActionState(guardarOferta, inicial);
  const [cargada, setCargada] = useState<OfertaPanel | null>(null);

  const vigente = masReciente(oferta, estado.estado === "ok" ? estado.oferta : null, cargada);

  return (
    <li className="px-4 py-4 sm:px-5">
      <Campos
        key={`${vigente.id}|${vigente.version}`}
        vigente={vigente}
        accion={accion}
        guardando={guardando}
        estado={estado}
        onCargarActual={setCargada}
      />
    </li>
  );
}

function Campos({
  vigente,
  accion,
  guardando,
  estado,
  onCargarActual,
}: {
  vigente: OfertaPanel;
  accion: (formData: FormData) => void;
  guardando: boolean;
  estado: EstadoOferta;
  onCargarActual: (oferta: OfertaPanel) => void;
}) {
  const [precio, setPrecio] = useState(vigente.precioEntrada);
  const [disponible, setDisponible] = useState(vigente.disponible);
  const ids = { precio: useId(), disponible: useId(), mensaje: useId() };
  const sinGuardar = precio.trim() !== vigente.precioEntrada || disponible !== vigente.disponible;
  // Un conflicto sobre una versión anterior a la que ya se está editando no aplica.
  const enConflicto = estado.estado === "conflicto" && estado.actual.version > vigente.version;
  const { producto } = vigente;

  return (
    <form
      action={accion}
      className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-[minmax(0,1fr)_9.5rem_9rem_minmax(0,13rem)] md:items-start"
    >
      <input type="hidden" name="oferta_id" value={vigente.id} />
      <input type="hidden" name="version" value={vigente.version} />

      <div className="min-w-0">
        <h3 className="break-words font-semibold text-slate-900">{producto.nombre}</h3>
        <p className="break-words text-sm text-slate-600">
          {producto.marca}
          <span aria-hidden="true" className="px-1.5 text-slate-300">
            ·
          </span>
          {producto.presentacion}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Confirmada: <time dateTime={vigente.confirmadoEn}>{vigente.confirmadoTexto}</time>
        </p>
        {vigente.retirada ? (
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span aria-hidden="true" className="size-2 rounded-full bg-slate-400" />
            Retirada: no aparece en el catálogo. Revisa precio y disponibilidad para reactivarla.
          </p>
        ) : vigente.vencida && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
            <span aria-hidden="true" className="size-2 rounded-full bg-amber-500" />
            Pendiente de actualización: confírmala o guarda sus valores para renovarla.
          </p>
        )}
      </div>

      <div>
        <label htmlFor={ids.precio} className="mb-1 block text-xs font-medium text-slate-600">
          Precio (MXN)
        </label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-500"
          >
            $
          </span>
          <input
            id={ids.precio}
            name="precio"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            readOnly={guardando}
            aria-invalid={estado.estado === "error" || undefined}
            aria-describedby={ids.mensaje}
            className="block h-10 w-full rounded-lg border border-slate-300 bg-white pl-7 pr-3 text-base tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/15 read-only:bg-slate-50"
          />
        </div>
      </div>

      <div className="md:pt-5">
        <div className="flex h-10 items-center gap-2">
          <input
            id={ids.disponible}
            name="disponible"
            type="checkbox"
            checked={disponible}
            onChange={(e) => setDisponible(e.target.checked)}
            disabled={guardando}
            className="size-4 accent-emerald-700"
          />
          <label htmlFor={ids.disponible} className="text-sm text-slate-800">
            Disponible
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-2 md:pt-5">
        {vigente.retirada ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              name="intencion"
              value="reactivar"
              disabled={guardando || enConflicto}
              className="inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {guardando ? "Reactivando…" : "Reactivar"}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              name="intencion"
              value="guardar"
              disabled={guardando || !sinGuardar}
              className="inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {guardando ? "Guardando…" : "Guardar"}
            </button>
            <button
              type="submit"
              name="intencion"
              value="confirmar"
              disabled={guardando || sinGuardar || enConflicto}
              title={sinGuardar ? "Guarda o deshaz los cambios antes de confirmar" : undefined}
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirmar
            </button>
            <button
              type="submit"
              name="intencion"
              value="retirar"
              disabled={guardando || enConflicto}
              title="Ocultar esta oferta del catálogo sin borrarla"
              className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-semibold text-slate-600 underline-offset-2 hover:text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Retirar
            </button>
          </div>
        )}
        <div id={ids.mensaje} aria-live="polite" className="min-h-5 text-sm">
          {guardando ? (
            <span className="text-slate-600">Guardando…</span>
          ) : enConflicto ? (
            <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
              <p>{estado.mensaje}</p>
              <p className="mt-1 text-xs">
                Ahora: {estado.actual.precioTexto} ·{" "}
                {estado.actual.disponible ? "disponible" : "agotado"} · confirmada{" "}
                {estado.actual.confirmadoTexto}
              </p>
              <button
                type="button"
                onClick={() => onCargarActual(estado.actual)}
                className="mt-2 inline-flex h-8 items-center rounded-md border border-amber-400 bg-white px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-700"
              >
                Cargar valores actuales
              </button>
            </div>
          ) : estado.estado === "error" ? (
            <span role="alert" className="text-red-700">
              {estado.mensaje}
            </span>
          ) : estado.estado === "ok" && !sinGuardar && estado.oferta.version === vigente.version ? (
            <span className="text-emerald-800">{estado.mensaje}</span>
          ) : sinGuardar ? (
            <span className="text-amber-800">Cambios sin guardar</span>
          ) : null}
        </div>
      </div>
    </form>
  );
}
