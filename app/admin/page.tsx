import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { accesoAdministrativo, esSeccion, estados, exportables, leerFiltros, listar, opciones, secciones, type Fila, type Seccion } from "@/lib/admin/datos";
import { columnas, presentar } from "@/lib/admin/columnas";
import { Marca } from "../_componentes/marca";
import { NavegacionComercio } from "../_componentes/navegacion-comercio";
import { FormularioAdmin } from "./formulario";

export const metadata: Metadata = { title:"Administración · Mercado Inteligente" };

const control = "block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const enlace = "rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const grupos: [string, Seccion[]][] = [
  ["Seguimiento",["indicadores","jornadas","actividad","historial","ayuda","auditoria"]],
  ["Catálogo",["comercios","productos","ofertas","asignaciones"]],
  ["Acceso",["cuentas","vinculos"]],
];
const porPagina = 40;
const id = (fila?: Fila) => String(fila?.id ?? "");
const texto = (fila: Fila | undefined,k: string) => String(fila?.[k] ?? "");

export default function AdminPage({searchParams}: PageProps<"/admin">) {
  return <Suspense fallback={<p role="status" className="p-8 text-sm">Cargando administración…</p>}><Administracion searchParams={searchParams} /></Suspense>;
}

async function Administracion({searchParams}: Pick<PageProps<"/admin">,"searchParams">) {
  const { supabase, usuario, autorizado } = await accesoAdministrativo();
  if (!usuario) redirect("/login");
  if (!autorizado) return <main className="mx-auto max-w-xl space-y-4 p-8"><h1 className="text-xl font-bold">Acceso restringido</h1><Link className={enlace} href="/panel">Ir a Mi panel</Link></main>;
  const query = await searchParams;
  const get = (k: string) => typeof query[k] === "string" ? query[k] : "";
  const pedida = get("vista");
  const vista: Seccion = esSeccion(pedida) ? pedida : "indicadores";
  const filtros = leerFiltros(get);
  const permiteFiltros = exportables.includes(vista) || vista === "ofertas" || vista === "asignaciones";
  const pagina = /^\d{1,6}$/.test(get("pagina")) ? Math.max(1, Number(get("pagina"))) : 1;
  const necesitaComercios = permiteFiltros && vista !== "auditoria" || vista === "vinculos";
  const necesitaProductos = permiteFiltros && !["auditoria","ayuda"].includes(vista);
  const [registros, comercios, productos, cuentas] = await Promise.all([
    filtros ? listar(supabase,vista,filtros,(pagina-1)*porPagina,porPagina+1) : Promise.resolve([]),
    necesitaComercios ? opciones(supabase,"comercios") : Promise.resolve([]),
    necesitaProductos ? opciones(supabase,"productos") : Promise.resolve([]),
    vista === "vinculos" ? opciones(supabase,"cuentas") : Promise.resolve([]),
  ]);
  const filas = registros?.slice(0,porPagina) ?? [];
  const parametros = new URLSearchParams({vista,...filtros});
  const urlPagina = (n: number) => "/admin?" + new URLSearchParams({ ...Object.fromEntries(parametros), pagina:String(n) }).toString();
  const editar = (fila: Fila) => "/admin?" + new URLSearchParams({
    ...Object.fromEntries(parametros), pagina:String(pagina), editar:id(fila),
    ...(fila.comercio_id && !fila.id ? { elegirComercio:String(fila.comercio_id), elegirProducto:String(fila.producto_id) } : {}),
    ...(vista === "vinculos" ? { elegirComercio:String(fila.comercio_id) } : {}),
  }).toString();
  const filaEditada = filas.find((f) =>
    vista === "asignaciones" ? get("elegirComercio") === String(f.comercio_id) && get("elegirProducto") === String(f.producto_id)
      : get("editar") !== "" && id(f) === get("editar") && (vista !== "vinculos" || get("elegirComercio") === String(f.comercio_id)));
  const editable = ["comercios","productos","ofertas","asignaciones","jornadas","cuentas","vinculos"].includes(vista);

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Marca compacta /><NavegacionComercio pagina="admin" mostrarAdmin />
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside>
          <p className="mb-3 text-sm font-bold text-slate-900">Administración</p>
          <nav aria-label="Secciones de administración" className="space-y-3">
            {grupos.map(([nombre, grupo]) => (
              <div key={nombre}>
                <p className="mb-1 text-xs font-semibold text-slate-600">{nombre}</p>
                <div className="flex flex-wrap gap-1 lg:block">
                  {grupo.map(s => <Link key={s} href={"/admin?vista="+s} aria-current={s===vista?"page":undefined} className="block rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-700 aria-[current=page]:bg-emerald-50 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-950">{secciones[s]}</Link>)}
                </div>
              </div>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 space-y-5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">{secciones[vista]}</h1>
          {permiteFiltros && (
            <form className="grid items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-3">
              <input type="hidden" name="vista" value={vista} />
              {vista !== "auditoria" && <Selector nombre="comercio" etiqueta="Comercio" filas={comercios ?? []} valor={get("comercio")} />}
              {!["auditoria","ayuda"].includes(vista) && <Selector nombre="producto" etiqueta="Producto" filas={productos ?? []} valor={get("producto")} />}
              {["jornadas","indicadores","actividad","historial","ayuda"].includes(vista) && (
                <Campo etiqueta="Estado"><select className={control} name="estado" defaultValue={get("estado")}><option value="">Todos</option>{Object.entries(estados).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Campo>
              )}
              {exportables.includes(vista) && <><Entrada nombre="desde" etiqueta="Desde" tipo="date" valor={get("desde")} /><Entrada nombre="hasta" etiqueta="Hasta" tipo="date" valor={get("hasta")} /></>}
              <div className="flex gap-2"><button className={enlace} type="submit">Filtrar</button><Link className={enlace} href={"/admin?vista="+vista}>Limpiar</Link></div>
            </form>
          )}
          {!filtros && <p role="alert" className="text-sm text-red-700">Revisa los valores y el intervalo de fechas.</p>}
          {(!registros || !comercios || !productos || !cuentas) && <p role="alert" className="text-sm text-red-700">No se pudieron cargar todos los datos.</p>}
          {filtros && registros && exportables.includes(vista) && (
            <div className="flex flex-wrap gap-2">
              <Link prefetch={false} className={enlace} href={"/admin/exportar?"+parametros}>Descargar CSV</Link>
              <Link prefetch={false} className={enlace} href={"/admin/exportar?"+parametros+"&anonimo=1"}>CSV anonimizado</Link>
            </div>
          )}
          {(vista === "indicadores" || vista === "jornadas") && <p className="text-sm text-slate-600">El tiempo activo es una estimación basada en operaciones consecutivas separadas por hasta dos minutos.</p>}
          {editable && (
            <Editor key={vista+":"+get("editar")+":"+get("elegirComercio")+":"+get("elegirProducto")} vista={vista} fila={filaEditada}
              comercios={comercios ?? []} productos={productos ?? []} cuentas={cuentas ?? []} />
          )}
          {registros && !filas.length && <p className="rounded-xl border border-slate-200 p-5 text-sm text-slate-600">No hay registros para mostrar.</p>}
          {filas.length>0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200" tabIndex={0} role="region" aria-label={"Registros de "+secciones[vista]}>
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50"><tr>{columnas[vista].map(([k,t])=><th key={k} scope="col" className="whitespace-nowrap px-3 py-3">{t}</th>)}{editable && <th scope="col" className="px-3 py-3">Acción</th>}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {filas.map((f,i)=><tr key={id(f)+":"+i} className="align-top">
                    {columnas[vista].map(([k])=><td key={k} className={"px-3 py-3 "+(["anterior","nuevo","incidencia","motivo","productos_asignados"].includes(k)?"min-w-48 break-words":"whitespace-nowrap")}>{presentar(f[k],k)||"—"}</td>)}
                    {editable && <td className="px-3 py-3"><Link className="font-semibold text-emerald-800 underline" href={editar(f)}>{vista === "jornadas" ? "Corregir" : "Editar"}</Link></td>}
                  </tr>)}
                </tbody>
              </table>
            </div>
          )}
          {(pagina>1 || (registros?.length ?? 0)>porPagina) && <nav aria-label="Páginas de resultados" className="flex items-center gap-3">
            {pagina>1 && <Link href={urlPagina(pagina-1)} className={enlace}>Anterior</Link>}
            <span className="text-sm">Página {pagina}</span>
            {(registros?.length ?? 0)>porPagina && <Link href={urlPagina(pagina+1)} className={enlace}>Siguiente</Link>}
          </nav>}
        </div>
      </main>
    </>
  );
}

function Campo({etiqueta,children}:{etiqueta:string;children:ReactNode}) {
  return <label className="grid min-w-0 gap-1 text-sm font-medium text-slate-800">{etiqueta}{children}</label>;
}
function Entrada({nombre,etiqueta,valor="",tipo="text",requerido=false,max}:{nombre:string;etiqueta:string;valor?:string;tipo?:string;requerido?:boolean;max?:number}) {
  return <Campo etiqueta={etiqueta}><input className={control} name={nombre} type={tipo} defaultValue={valor} required={requerido}
    maxLength={tipo==="text" || tipo==="password" ? max : undefined} min={tipo==="number"?0:undefined} max={tipo==="number"?max:undefined} /></Campo>;
}
function Selector({nombre,etiqueta,filas,valor="",requerido=false}:{nombre:string;etiqueta:string;filas:Fila[];valor?:string;requerido?:boolean}) {
  return <Campo etiqueta={etiqueta}><select name={nombre} defaultValue={valor} required={requerido} className={control}>
    <option value="">{requerido?"Selecciona…":"Todos"}</option>
    {filas.map(f=><option key={id(f)} value={id(f)}>{String(f.nombre ?? f.email ?? id(f))}{f.presentacion ? " · "+String(f.presentacion) : ""}</option>)}
  </select></Campo>;
}
function Opcion({nombre,etiqueta,valor}:{nombre:string;etiqueta:string;valor:boolean}) {
  return <label className="flex min-h-10 items-center gap-2 text-sm font-medium"><input name={nombre} type="checkbox" defaultChecked={valor} className="size-4 accent-emerald-800" />{etiqueta}</label>;
}
function Editor({vista,fila,comercios,productos,cuentas}:{vista:Seccion;fila?:Fila;comercios:Fila[];productos:Fila[];cuentas:Fila[]}) {
  const valor = (k:string) => texto(fila,k);
  const v = (k:string) => Boolean(fila?.[k]);
  if (vista === "cuentas" && !fila) return (
    <details className="space-y-3 rounded-xl border border-slate-200 p-4">
      <summary className="cursor-pointer text-sm font-semibold">Crear cuenta</summary>
      <FormularioAdmin entidad="crear_cuenta">
        <Entrada nombre="email" etiqueta="Correo" tipo="email" requerido />
        <Entrada nombre="password" etiqueta="Contraseña inicial (mínimo 12 caracteres)" tipo="password" max={72} requerido />
      </FormularioAdmin>
    </details>
  );
  return <details open={!!fila} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <summary className="cursor-pointer font-semibold">{fila ? vista==="jornadas" ? "Corregir jornada de "+valor("comercio") : "Editar "+(valor("nombre")||valor("email")||valor("producto")) : vista==="jornadas" ? "Programar o cancelar jornada" : vista==="asignaciones" ? "Asignar producto" : vista==="vinculos" ? "Vincular cuenta" : "Crear registro"}</summary>
    <FormularioAdmin entidad={vista==="jornadas" && fila?"correcciones":vista}>
      {fila && vista!=="asignaciones" && vista!=="vinculos" && <input type="hidden" name="id" value={id(fila)} />}
      {vista==="comercios" && <><Entrada nombre="nombre" etiqueta="Nombre" valor={valor("nombre")} max={120} requerido /><Entrada nombre="direccion" etiqueta="Dirección" valor={valor("direccion")} max={250} requerido /><Entrada nombre="horario" etiqueta="Horario" valor={valor("horario")} max={250} requerido /><Opcion nombre="activo" etiqueta="Comercio activo" valor={!fila||v("activo")} /></>}
      {vista==="productos" && <>
        <Entrada nombre="nombre" etiqueta="Producto" valor={valor("nombre")} max={120} requerido /><Entrada nombre="marca" etiqueta="Marca" valor={valor("marca")} max={80} requerido /><Entrada nombre="categoria" etiqueta="Categoría" valor={valor("categoria")} max={80} /><Entrada nombre="presentacion" etiqueta="Presentación" valor={valor("presentacion")} max={80} requerido />
        <Campo etiqueta="Unidad"><select className={control} name="unidad" defaultValue={valor("unidad")||"pieza"}>{["pieza","paquete","kg","g","l","ml"].map(k=><option key={k}>{k}</option>)}</select></Campo>
      </>}
      {vista==="cuentas" && <><p className="self-center text-sm">{valor("email")}</p><Opcion nombre="administrador" etiqueta="Acceso de administrador" valor={v("administrador")} /><Opcion nombre="activo" etiqueta="Cuenta activa" valor={v("activo")} /></>}
      {vista==="vinculos" && <Selector nombre="id" etiqueta="Cuenta" filas={cuentas} valor={id(fila)} requerido />}
      {(["asignaciones","vinculos"].includes(vista) || (!fila && ["ofertas","jornadas"].includes(vista))) && <Selector nombre="comercio_id" etiqueta="Comercio" filas={comercios} valor={valor("comercio_id")} requerido />}
      {(vista==="asignaciones" || (vista==="ofertas" && !fila)) && <Selector nombre="producto_id" etiqueta="Producto" filas={productos} valor={valor("producto_id")} requerido />}
      {["asignaciones","vinculos"].includes(vista) && <Opcion nombre="activo" etiqueta={vista==="asignaciones"?"Producto asignado":"Permitir acceso"} valor={!fila||v("activo")} />}
      {vista==="ofertas" && <>
        {fila && <input type="hidden" name="version" value={valor("version")} />}
        <Entrada nombre="precio" etiqueta="Precio (MXN)" valor={valor("precio")} requerido />
        <Opcion nombre="disponible" etiqueta="Disponible" valor={!fila||v("disponible")} /><Opcion nombre="retirada" etiqueta="Retirada del catálogo" valor={v("retirada")} />
      </>}
      {vista==="jornadas" && (!fila ? <><Entrada nombre="fecha" etiqueta="Fecha" tipo="date" requerido /><Opcion nombre="activo" etiqueta="Jornada programada" valor /></> : <>
        <Entrada nombre="motivo" etiqueta="Motivo de la corrección" max={500} requerido /><Entrada nombre="incidencia" etiqueta="Incidencia" max={500} />
        <Entrada nombre="inicio" etiqueta="Inicio (hora de México)" tipo="datetime-local" /><Entrada nombre="fin" etiqueta="Fin (hora de México)" tipo="datetime-local" />
        <Entrada nombre="minutos_activos" etiqueta="Minutos activos corregidos" tipo="number" max={1440} /><Entrada nombre="minutos_ayuda" etiqueta="Minutos de ayuda corregidos" tipo="number" max={1440} />
      </>)}
    </FormularioAdmin>
  </details>;
}
