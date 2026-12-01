"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { filtrarProductos, ordenarProductos } from "@/lib/comparador/comparar";
import type { ProductoConOfertas } from "@/lib/comparador/tipos";

export function Comparador({ productos }: { productos: ProductoConOfertas[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const campo = useId();
  const tituloPanel = useId();
  const panel = useRef<HTMLDialogElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);
  const resultados = useMemo(
    () => filtrarProductos(ordenarProductos(productos, "nombre"), busqueda),
    [productos, busqueda],
  );
  const producto = productos.find(({ id }) => id === seleccion);
  useEffect(() => {
    const dialogo = panel.current;
    if (producto && dialogo && !dialogo.open) dialogo.showModal();
    else if (!producto && dialogo?.open) {
      dialogo.close();
      disparador.current?.focus();
    }
  }, [producto]);
  const hayBusqueda = busqueda.trim() !== "";

  return (
    <div className="space-y-6">
      <form role="search" onSubmit={(event) => event.preventDefault()} className="flex flex-col gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Precios de productos</h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">Consulta cuánto cuesta un producto en cada tienda.</p>
        </div>
        <div className="w-full lg:max-w-md">
          <label htmlFor={campo} className="mb-1.5 block text-sm font-semibold text-slate-800">Buscar un producto</label>
          <div className="relative">
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-500">
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="m13 13 4 4" strokeLinecap="round" />
            </svg>
            <input
              id={campo}
              type="search"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Producto, marca o presentación"
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-base text-slate-950 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            />
          </div>
        </div>
      </form>

      {resultados.length > 0 ? (
        <section aria-label="Productos">
          <p className="mb-3 text-sm text-slate-600" role="status">
            {resultados.length} {resultados.length === 1 ? "producto" : "productos"}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resultados.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={(event) => {
                    disparador.current = event.currentTarget;
                    setSeleccion(item.id);
                  }}
                  className="group flex h-full min-h-28 w-full items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-emerald-600 hover:bg-emerald-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:p-5"
                >
                  <span className="min-w-0 break-words">
                    <span className="block font-semibold text-slate-950">{item.nombre}</span>
                    <span className="mt-1 block text-sm text-slate-600">{item.marca} · {item.presentacion}</span>
                  </span>
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5 shrink-0 text-slate-500 group-hover:text-emerald-700">
                    <path d="m8 5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section role="status" className="rounded-xl border border-slate-200 bg-white p-8 text-center sm:p-12">
          <h2 className="text-lg font-semibold text-slate-950">
            {hayBusqueda ? "No encontramos ese producto" : "Por ahora no hay precios para consultar"}
          </h2>
          {hayBusqueda && (
            <button type="button" onClick={() => setBusqueda("")} className="mt-3 min-h-10 rounded-lg px-3 text-sm font-semibold text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-emerald-700">
              Borrar búsqueda
            </button>
          )}
        </section>
      )}
      <dialog
        ref={panel}
        aria-labelledby={tituloPanel}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-950/55"
        onCancel={(event) => {
          event.preventDefault();
          setSeleccion(null);
        }}
      >
        {producto && <PreciosProducto producto={producto} titulo={tituloPanel} cerrar={() => setSeleccion(null)} />}
      </dialog>
    </div>
  );
}

function PreciosProducto({ producto, titulo, cerrar }: { producto: ProductoConOfertas; titulo: string; cerrar: () => void }) {

  return (
    <div>
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-5 sm:px-6">
        <div className="min-w-0">
          <h2 id={titulo} className="break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{producto.nombre}</h2>
          <p className="mt-1 break-words text-sm text-slate-600">{producto.marca} · {producto.presentacion}</p>
        </div>
        <button type="button" onClick={cerrar} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">Cerrar</button>
      </div>
      <table className="w-full table-fixed text-left">
        <caption className="sr-only">Precios de {producto.nombre} por tienda</caption>
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 sm:text-sm">
          <tr>
            <th scope="col" className="w-[62%] px-4 py-3 lg:w-auto sm:px-6">Tienda</th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 text-right lg:w-36 sm:px-6">Precio <span className="font-normal">(MXN)</span></th>
            <th scope="col" className="hidden px-6 py-3 text-right lg:table-cell lg:w-52">Última actualización</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {producto.ofertas.map((oferta) => (
            <tr key={oferta.id}>
              <th scope="row" className="break-words px-4 py-4 text-sm font-semibold text-slate-900 sm:px-6">
                {oferta.comercio.nombre}
                <span className="mt-1 block text-xs font-normal text-slate-600 lg:hidden">
                  Actualizado el <time dateTime={oferta.confirmadoEn}>{oferta.confirmadoTexto}</time>
                </span>
              </th>
              <td className={"px-4 py-4 text-right text-base font-bold tabular-nums sm:px-6 " + (oferta.precio === producto.ofertas[0]?.precio ? "text-emerald-800" : "text-slate-900")}>
                {oferta.precioTexto}
              </td>
              <td className="hidden px-6 py-4 text-right text-sm text-slate-600 lg:table-cell">
                <time dateTime={oferta.confirmadoEn}>{oferta.confirmadoTexto}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
