"use client"; // Los límites de error deben ser componentes de cliente

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <div role="alert" className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
        <h1 className="text-base font-semibold text-slate-900">No pudimos mostrar los productos.</h1>
        <p className="mt-1 text-sm text-slate-600">Inténtalo de nuevo en unos momentos.</p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-5 inline-flex h-10 items-center rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          Reintentar
        </button>
      </div>
    </main>
  );
}
