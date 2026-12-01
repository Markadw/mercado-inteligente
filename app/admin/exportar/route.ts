import { accesoAdministrativo, esSeccion, exportables, leerFiltros, listar } from "@/lib/admin/datos";
import { columnas, presentar } from "@/lib/admin/columnas";

const omitir = new Set(["usuario","referencia","anterior","nuevo","incidencia","motivo"]);
function celda(valor: string, numerica = false) {
  // Evita que Excel interprete texto almacenado como una fórmula.
  const seguro = !numerica && /^[\s\uFEFF]*[=+\-@\t\r\n]/.test(valor) ? "'" + valor : valor;
  return '"' + seguro.replaceAll('"','""') + '"';
}

export async function GET(request: Request) {
  const { autorizado, supabase } = await accesoAdministrativo();
  if (!autorizado) return new Response("Acceso denegado.", { status:403 });
  const q = new URL(request.url).searchParams;
  const vista = q.get("vista") ?? "";
  const filtros = leerFiltros((k)=>q.get(k) ?? "");
  if (!esSeccion(vista) || !exportables.includes(vista) || !filtros) return new Response("Filtros o vista inválidos.", { status:400 });

  const anonimo = q.get("anonimo")==="1";
  const cols = columnas[vista].filter(([k])=>!anonimo || !omitir.has(k));
  const claves = new Map<string,string>();
  const lineas = [cols.map(([,nombre])=>celda(nombre)).join(",")];
  for (let offset=0;;offset+=500) {
    const filas = await listar(supabase,vista,filtros,offset,500);
    if (!filas) return new Response("No se pudo generar la exportación.", { status:503 });
    for (const fila of filas) {
      lineas.push(cols.map(([k])=>{
        if (anonimo && k==="comercio" && fila.comercio_id) {
          const id = String(fila.comercio_id);
          if (!claves.has(id)) claves.set(id,"Comercio "+String(claves.size+1).padStart(3,"0"));
          return celda(claves.get(id)!);
        }
        return celda(presentar(fila[k],k,anonimo),typeof fila[k]==="number" && Number.isFinite(fila[k]));
      }).join(","));
    }
    if (filas.length<500) break;
  }
  return new Response("\uFEFF"+lineas.join("\r\n")+"\r\n", {headers:{
    "Content-Type":"text/csv; charset=utf-8",
    "Content-Disposition":'attachment; filename="mercado-'+vista+(anonimo?"-anonimo":"")+'.csv"',
    "Cache-Control":"private, no-store",
    "X-Content-Type-Options":"nosniff",
  }});
}
