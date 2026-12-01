"use client";

import { useActionState,useId,useState } from "react";
import { registrarAyuda } from "./acciones-ayuda";

export function AyudaJornada({comercio,minutos}:{comercio:string;minutos:number|null}) {
  const [respuesta,setRespuesta] = useState(minutos===null?"":minutos>0?"si":"no");
  const [valor,setValor] = useState(minutos && minutos>0?String(minutos):"");
  const [estado,accion,pendiente] = useActionState(registrarAyuda,{ok:false,mensaje:""});
  const campo = useId();
  return (
    <form action={accion} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <input type="hidden" name="comercio" value={comercio} />
      <fieldset disabled={pendiente}>
        <legend className="mb-2 font-semibold text-slate-900">¿Necesitaste ayuda para realizar esta revisión?</legend>
        <div className="flex gap-5">
          {[["si","Sí"],["no","No"]].map(([k,t])=><label key={k} className="flex min-h-9 items-center gap-2 text-sm"><input type="radio" name="respuesta" value={k} required checked={respuesta===k} onChange={()=>setRespuesta(k)} className="size-4 accent-emerald-700" />{t}</label>)}
        </div>
        {respuesta==="si" && <div className="mt-2 grid justify-items-start gap-1">
          <label htmlFor={campo} className="text-sm font-medium">¿Cuántos minutos aproximadamente?</label>
          <input id={campo} name="minutos" type="number" min={1} max={1440} step={1} required value={valor} onChange={e=>setValor(e.target.value)} className="w-32 rounded-lg border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-emerald-700" />
        </div>}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pendiente || !respuesta} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:opacity-50">{pendiente?"Registrando…":"Registrar respuesta"}</button>
        {estado.mensaje && <p role={estado.ok?"status":"alert"} className={estado.ok?"text-sm text-emerald-800":"text-sm text-red-700"}>{estado.mensaje}</p>}
      </div>
    </form>
  );
}
