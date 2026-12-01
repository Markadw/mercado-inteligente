import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { esAdministrador } from "@/lib/admin/datos";
import { obtenerUsuario } from "@/lib/auth/sesion";
import { Marca } from "../_componentes/marca";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Iniciar sesión · Mercado Inteligente" };

export default function LoginPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Marca />
          <Link
            href="/"
            className="text-sm font-medium text-slate-700 hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            Ver catálogo
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-12 sm:py-20">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Inicia sesión</h1>
          <p className="mt-1 mb-6 text-sm text-slate-600">
            Usa la cuenta asignada a tu comercio para administrar tus ofertas.
          </p>
          <Suspense fallback={<p role="status" className="text-sm text-slate-600">Cargando acceso…</p>}>
            <Acceso />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

async function Acceso() {
  const { usuario, supabase } = await obtenerUsuario();
  if (usuario) redirect(await esAdministrador(supabase) ? "/admin" : "/panel");
  return <FormularioLogin />;
}
