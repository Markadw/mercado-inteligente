import Link from "next/link";
import { cerrarSesion } from "../panel/acciones";

export function NavegacionComercio({ pagina, mostrarAdmin = false }: { pagina: "catalogo" | "panel" | "admin"; mostrarAdmin?: boolean }) {
  const enlace = "whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-700 aria-[current=page]:bg-emerald-50 aria-[current=page]:text-emerald-900";
  return (
    <nav aria-label="Navegación de la cuenta" className="flex flex-wrap items-center gap-1 sm:gap-3">
      <Link href="/" prefetch={false} aria-current={pagina === "catalogo" ? "page" : undefined} className={enlace}>Ver catálogo</Link>
      <Link href="/panel" prefetch={false} aria-current={pagina === "panel" ? "page" : undefined} className={enlace}>Mi panel</Link>
      {mostrarAdmin && <Link href="/admin" prefetch={false} aria-current={pagina === "admin" ? "page" : undefined} className={enlace}>Administración</Link>}
      <form action={cerrarSesion}>
        <button type="submit" className="whitespace-nowrap rounded-lg border border-slate-300 px-2.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-700">Cerrar sesión</button>
      </form>
    </nav>
  );
}
