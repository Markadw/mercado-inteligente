import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requerirUsuario } from "@/lib/auth/sesion";
import {
  obtenerCatalogoComun,
  obtenerComerciosAutorizados,
  obtenerOfertasDeComercio,
} from "@/lib/panel/datos";
import { ErrorCatalogo } from "../_componentes/error-catalogo";
import { Marca } from "../_componentes/marca";
import { NavegacionComercio } from "../_componentes/navegacion-comercio";
import { AyudaJornada } from "./ayuda-jornada";
import { FilaOferta } from "./fila-oferta";
import { PublicarOferta } from "./publicar-oferta";

export const metadata: Metadata = { title: "Panel de comercio · Mercado Inteligente" };

export default function PanelPage({ searchParams }: PageProps<"/panel">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
          <Marca compacta destino="/panel" />
          <NavegacionComercio pagina="panel" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={<CargandoPanel />}>
          <ContenidoPanel searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

/** Lee la sesión y la URL en cada petición; por eso va dentro de Suspense. */
async function ContenidoPanel({ searchParams }: { searchParams: PageProps<"/panel">["searchParams"] }) {
  const { supabase, usuario } = await requerirUsuario();
  const pertenencias = await obtenerComerciosAutorizados(supabase, usuario.id);

  if (!pertenencias.ok) {
    return <ErrorCatalogo mensaje="No pudimos cargar tus comercios." />;
  }

  const { comercios } = pertenencias;
  if (comercios.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
        <h1 className="text-base font-semibold text-slate-900">
          Tu cuenta no tiene comercios activos asignados.
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pide al administrador de Mercado Inteligente que vincule tu cuenta a un comercio.
        </p>
      </div>
    );
  }

  const pedido = (await searchParams).comercio;
  const seleccionado =
    comercios.find((c) => c.id === (Array.isArray(pedido) ? pedido[0] : pedido)) ?? comercios[0];
  const [resultado, catalogo, ayuda] = await Promise.all([
    obtenerOfertasDeComercio(supabase, seleccionado.id),
    obtenerCatalogoComun(supabase),
    supabase.rpc("mi_ayuda_actual", { p_comercio: seleccionado.id }),
  ]);
  const publicadas = resultado.ok ? resultado.ofertas.filter((o) => !o.retirada) : [];
  const retiradas = resultado.ok ? resultado.ofertas.filter((o) => o.retirada) : [];
  const yaOfrecidos = new Set(resultado.ok ? resultado.ofertas.map((o) => o.productoId) : []);
  const publicables = catalogo.ok ? catalogo.productos.filter((p) => !yaOfrecidos.has(p.id)) : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-slate-600">
          Panel de comercio{usuario.email ? ` · ${usuario.email}` : ""}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{seleccionado.nombre}</h1>
        <p className="text-sm text-slate-600">{seleccionado.direccion}</p>
      </div>

      {comercios.length > 1 && (
        <nav aria-label="Elegir comercio" className="flex flex-wrap gap-2">
          {comercios.map((c) => {
            const activo = c.id === seleccionado.id;
            return (
              <Link
                key={c.id}
                href={`/panel?comercio=${c.id}`}
                aria-current={activo ? "page" : undefined}
                className={`rounded-lg border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  activo
                    ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {c.nombre}
              </Link>
            );
          })}
        </nav>
      )}

      {!resultado.ok ? (
        <ErrorCatalogo mensaje="No pudimos cargar las ofertas." />
      ) : (
        <section aria-labelledby="titulo-publicadas" className="flex flex-col gap-3">
          <h2 id="titulo-publicadas" className="text-base font-semibold text-slate-900">
            Ofertas activas <span className="font-normal text-slate-500">({publicadas.length})</span>
          </h2>
          {publicadas.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-white px-5 py-6 text-sm text-slate-600">
              No tienes ofertas activas. Agrega un producto del catálogo para registrar su precio.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <ul className="divide-y divide-slate-200">
                {publicadas.map((o) => (
                  <FilaOferta key={o.id} oferta={o} />
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {!catalogo.ok ? (
        <ErrorCatalogo mensaje="No pudimos cargar el catálogo para publicar." />
      ) : (
        resultado.ok && <PublicarOferta comercioId={seleccionado.id} productos={publicables} />
      )}

      {!ayuda.error && <AyudaJornada key={seleccionado.id} comercio={seleccionado.id} minutos={typeof ayuda.data === "number" ? ayuda.data : null} />}

      {retiradas.length > 0 && (
        <section aria-labelledby="titulo-retiradas" className="flex flex-col gap-3">
          <h2 id="titulo-retiradas" className="text-base font-semibold text-slate-900">
            Ofertas retiradas <span className="font-normal text-slate-500">({retiradas.length})</span>
          </h2>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60">
            <ul className="divide-y divide-slate-200">
              {retiradas.map((o) => (
                <FilaOferta key={o.id} oferta={o} />
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}

function CargandoPanel() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Cargando panel…</span>
      <div aria-hidden="true" className="flex animate-pulse flex-col gap-6">
        <div className="space-y-2">
          <div className="h-4 w-48 rounded bg-slate-200" />
          <div className="h-7 w-72 max-w-full rounded bg-slate-200" />
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-6 border-b border-slate-100 px-5 py-5 last:border-0">
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 rounded bg-slate-200" />
                <div className="h-3 w-56 max-w-full rounded bg-slate-100" />
              </div>
              <div className="h-10 w-36 rounded-lg bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
