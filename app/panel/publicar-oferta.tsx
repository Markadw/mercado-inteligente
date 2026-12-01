"use client";

import { useActionState, useDeferredValue, useId, useMemo, useState } from "react";
import { filtrarProductos } from "@/lib/comparador/comparar";
import type { ProductoCatalogo } from "@/lib/panel/datos";
import { publicarOferta, type EstadoPublicar } from "./acciones";

const inicial: EstadoPublicar = { estado: "inicial" };
const MAX_RESULTADOS = 8;

/**
 * Buscar un producto del catálogo común que el comercio aún no ofrece y
 * publicar su precio y disponibilidad. Los productos ya ofrecidos (incluidos
 * los retirados) no aparecen: una oferta retirada se reactiva, no se duplica.
 */
export function PublicarOferta({
  comercioId,
  productos,
}: {
  comercioId: string;
  productos: ProductoCatalogo[];
}) {
  const [estado, accion, publicando] = useActionState(publicarOferta, inicial);
  const [busqueda, setBusqueda] = useState("");
  const [seleccionId, setSeleccionId] = useState<string | null>(null);
  const [precio, setPrecio] = useState("");
  const [disponible, setDisponible] = useState(true);
  const busquedaDiferida = useDeferredValue(busqueda);
  const ids = { buscador: useId(), precio: useId(), disponible: useId(), mensaje: useId() };

  const resultados = useMemo(
    () =>
      filtrarProductos(
        productos.map((p) => ({ ...p, unidad: "", ofertas: [] })),
        busquedaDiferida,
      ),
    [productos, busquedaDiferida],
  );
  // Tras publicar, el producto deja de estar en la lista y la selección se libera sola.
  const elegido = productos.find((p) => p.id === seleccionId) ?? null;

  const elegir = (id: string) => {
    setSeleccionId(id);
    setPrecio("");
    setDisponible(true);
  };

  return (
    <section
      aria-labelledby={`${ids.buscador}-titulo`}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <h2 id={`${ids.buscador}-titulo`} className="text-base font-semibold text-slate-900">
        Publicar un producto
      </h2>

      {productos.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">
          Ya ofreces todos los productos del catálogo común.
        </p>
      ) : (
        <>
          <label htmlFor={ids.buscador} className="mt-3 mb-1.5 block text-sm text-slate-700">
            Busca en el catálogo común por producto, marca o presentación
          </label>
          <input
            id={ids.buscador}
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/15"
          />

          {resultados.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              Ningún producto disponible para publicar coincide con la búsqueda.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {resultados.slice(0, MAX_RESULTADOS).map((p) => {
                const activo = p.id === elegido?.id;
                return (
                  <li key={p.id} className={activo ? "bg-emerald-50/60" : ""}>
                    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-slate-900">{p.nombre}</p>
                        <p className="break-words text-xs text-slate-600">
                          {p.marca}
                          <span aria-hidden="true" className="px-1 text-slate-300">
                            ·
                          </span>
                          {p.presentacion}
                        </p>
                      </div>
                      {!activo && (
                        <button
                          type="button"
                          onClick={() => elegir(p.id)}
                          className="inline-flex h-9 shrink-0 items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                        >
                          Elegir<span className="sr-only"> {p.nombre} {p.marca} {p.presentacion}</span>
                        </button>
                      )}
                    </div>

                    {activo && (
                      <form action={accion} className="flex flex-wrap items-end gap-3 px-3 pb-3">
                        <input type="hidden" name="comercio_id" value={comercioId} />
                        <input type="hidden" name="producto_id" value={p.id} />
                        <div className="w-36">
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
                              required
                              autoFocus
                              value={precio}
                              onChange={(e) => setPrecio(e.target.value)}
                              readOnly={publicando}
                              aria-describedby={ids.mensaje}
                              className="block h-10 w-full rounded-lg border border-slate-300 bg-white pl-7 pr-3 text-base tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/15 read-only:bg-slate-50"
                            />
                          </div>
                        </div>
                        <div className="flex h-10 items-center gap-2">
                          <input
                            id={ids.disponible}
                            name="disponible"
                            type="checkbox"
                            checked={disponible}
                            onChange={(e) => setDisponible(e.target.checked)}
                            disabled={publicando}
                            className="size-4 accent-emerald-700"
                          />
                          <label htmlFor={ids.disponible} className="text-sm text-slate-800">
                            Disponible
                          </label>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={publicando || precio.trim() === ""}
                            className="inline-flex h-10 items-center rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {publicando ? "Publicando…" : "Publicar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSeleccionId(null)}
                            disabled={publicando}
                            className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-semibold text-slate-600 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:opacity-50"
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {resultados.length > MAX_RESULTADOS && (
            <p className="mt-2 text-xs text-slate-500">
              Mostrando {MAX_RESULTADOS} de {resultados.length}. Escribe más para acotar.
            </p>
          )}
        </>
      )}

      <p id={ids.mensaje} aria-live="polite" className="mt-3 min-h-5 text-sm">
        {publicando ? (
          <span className="text-slate-600">Publicando…</span>
        ) : estado.estado === "error" ? (
          <span role="alert" className="text-red-700">
            {estado.mensaje}
          </span>
        ) : estado.estado === "ok" ? (
          <span className="text-emerald-800">{estado.mensaje}</span>
        ) : null}
      </p>
    </section>
  );
}
