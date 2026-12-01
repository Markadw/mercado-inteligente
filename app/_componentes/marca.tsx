import Link from "next/link";

/**
 * Logotipo textual; enlaza al comparador. Con `compacta`, en pantallas
 * estrechas muestra solo el símbolo para dejar sitio a la navegación.
 */
export function Marca({ compacta = false, destino = "/" }: { compacta?: boolean; destino?: "/" | "/panel" }) {
  return (
    <Link
      href={destino}
      aria-label="Mercado Inteligente"
      className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
    >
      <span
        aria-hidden="true"
        className="grid size-8 place-items-center rounded-lg bg-emerald-700 text-sm font-bold text-white"
      >
        MI
      </span>
      <span
        aria-hidden="true"
        className={`whitespace-nowrap text-base font-bold tracking-tight text-slate-900 sm:text-lg ${
          compacta ? "hidden sm:inline" : "hidden min-[350px]:inline"
        }`}
      >
        Mercado <span className="text-emerald-700">Inteligente</span>
      </span>
    </Link>
  );
}
