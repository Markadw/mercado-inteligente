import Link from "next/link";
import { Suspense } from "react";
import { esAdministrador } from "@/lib/admin/datos";
import { obtenerUsuario } from "@/lib/auth/sesion";
import { obtenerCatalogo } from "@/lib/comparador/obtener-catalogo";
import { CargandoCatalogo } from "./_componentes/cargando-catalogo";
import { Comparador } from "./_componentes/comparador";
import { ErrorCatalogo } from "./_componentes/error-catalogo";
import { NavegacionComercio } from "./_componentes/navegacion-comercio";
import { Marca } from "./_componentes/marca";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
          <Marca />
          <Suspense fallback={<span className="h-10 w-28 shrink-0" aria-hidden="true" />}>
            <AccesoCuenta />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={<CargandoCatalogo />}>
          <Catalogo />
        </Suspense>
      </main>
    </div>
  );
}

async function AccesoCuenta() {
  const { usuario, supabase } = await obtenerUsuario();
  if (usuario) return <NavegacionComercio pagina="catalogo" mostrarAdmin={await esAdministrador(supabase)} />;
  return (
    <Link
      href="/login"
      className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-300 px-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:px-3"
    >
      Iniciar sesión
    </Link>
  );
}

/** La consulta pública se resuelve en cada petición. */
async function Catalogo() {
  const resultado = await obtenerCatalogo();
  if (!resultado.ok) return <ErrorCatalogo mensaje={resultado.mensaje} />;
  return <Comparador productos={resultado.productos} />;
}
