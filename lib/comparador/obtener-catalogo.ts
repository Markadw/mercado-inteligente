import { formatoFechaCorta, formatoPrecio } from "@/lib/formato";
import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { leerPublicacion } from "./configuracion";
import { ordenarOfertas } from "./comparar";
import { estaVencida, leerVigenciaMs } from "@/lib/vigencia";
import type {
  ComercioPublico,
  OfertaPublica,
  ProductoConOfertas,
  ResultadoCatalogo,
} from "./tipos";

type Fila = Record<string, unknown>;

const texto = (v: unknown) => (typeof v === "string" ? v : "");
const unico = (v: unknown): Fila | null =>
  Array.isArray(v) ? ((v[0] as Fila) ?? null) : ((v as Fila) ?? null);

function aOferta(fila: Fila, ahoraMs: number, vigenciaMs: number | null): OfertaPublica | null {
  const c = unico(fila.comercios);
  const precio = Number(fila.precio);
  const confirmadoEn = texto(fila.confirmado_en);
  // Sin comercio visible (inactivo u oculto por RLS), retirada o con datos inválidos: se omite.
  if (!c || fila.retirada === true || fila.disponible !== true || !Number.isFinite(precio) || precio <= 0 || !Number.isFinite(Date.parse(confirmadoEn)) || estaVencida(confirmadoEn, ahoraMs, vigenciaMs)) {
    return null;
  }

  const comercio: ComercioPublico = {
    id: texto(c.id),
    nombre: texto(c.nombre),
  };

  return {
    id: texto(fila.id),
    precio,
    precioTexto: formatoPrecio.format(precio),
    disponible: true,
    confirmadoEn,
    confirmadoTexto: formatoFechaCorta.format(new Date(confirmadoEn)),
    vencida: false,
    comercio,
  };
}

/** Usa siempre el rol anónimo para ofrecer el mismo catálogo a todos. */
export async function obtenerCatalogo(): Promise<ResultadoCatalogo> {
  await connection();
  const publicacion = leerPublicacion();
  if (!publicacion) return { ok: true, productos: [] };

  const aprobados = new Set(publicacion.ids);
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const { data, error } = await supabase
      .from("productos")
      .select(
        "id, nombre, marca, presentacion, unidad, ofertas ( id, precio, disponible, confirmado_en, retirada, comercios ( id, nombre ) )",
      )
      .in("ofertas.comercio_id", publicacion.ids)
      .eq("ofertas.retirada", false)
      .eq("ofertas.disponible", true)
      .order("nombre")
      .order("marca")
      .order("presentacion");

    if (error) {
      console.error("Error al consultar el catálogo:", error.message);
      return { ok: false, mensaje: "No pudimos consultar las ofertas." };
    }

    // Momento de esta petición (la ruta espera la conexión).
    const ahoraMs = Date.now();
    const vigenciaMs = leerVigenciaMs();
    const productos: ProductoConOfertas[] = (data as Fila[]).map((p) => ({
      id: texto(p.id),
      nombre: texto(p.nombre),
      marca: texto(p.marca),
      presentacion: texto(p.presentacion),
      unidad: texto(p.unidad),
      ofertas: ordenarOfertas((Array.isArray(p.ofertas) ? (p.ofertas as Fila[]) : [])
        .map((o) => aOferta(o, ahoraMs, vigenciaMs))
        .filter((o): o is OfertaPublica => o !== null && aprobados.has(o.comercio.id))),
    })).filter((p) => p.ofertas.length > 0);

    return { ok: true, productos };
  } catch (e) {
    console.error("Fallo inesperado al consultar el catálogo:", e);
    return { ok: false, mensaje: "No pudimos conectar con el servicio de precios." };
  }
}
