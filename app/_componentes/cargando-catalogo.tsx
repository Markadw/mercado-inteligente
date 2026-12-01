export function CargandoCatalogo() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Cargando precios…</span>
      <div aria-hidden="true" className="flex items-end justify-between gap-5 border-b border-slate-200 pb-6 motion-safe:animate-pulse">
        <div className="h-9 w-56 max-w-[55%] rounded-lg bg-slate-200" />
        <div className="hidden h-12 w-96 rounded-lg bg-slate-200 lg:block" />
      </div>
      <div aria-hidden="true" className="grid gap-5 motion-safe:animate-pulse md:grid-cols-[17rem_minmax(0,1fr)] lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="h-24 rounded-xl border border-slate-200 bg-white md:h-56" />
        <div className="h-52 rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
