import type { SupabaseClient } from "@supabase/supabase-js";
import { formatoFecha, formatoPrecio } from "@/lib/formato";
import { estaVencida, leerVigenciaMs } from "@/lib/vigencia";

export type ComercioAutorizado = { id: string; nombre: string; direccion: string };

export type OfertaPanel = {
  id: string;
  comercioId: string;
  producto: { nombre: string; marca: string; presentacion: string };
  precio: number;
  precioEntrada: string; // "32.50", valor inicial del campo
  precioTexto: string;
  disponible: boolean;
  confirmadoEn: string;
  confirmadoTexto: string;
  /** Versión que vio el operador; se exige al guardar (concurrencia optimista). */
  version: number;
  /** Superó la vigencia configurada: "Pendiente de actualización". */
  vencida: boolean;
  /** Retirada de la consulta pública por el comercio (distinto de agotada). */
  retirada: boolean;
};

export type ProductoCatalogo = {
  id: string;
  nombre: string;
  marca: string;
  presentacion: string;
};

type Fila = Record<string, unknown>;
const texto = (v: unknown) => (typeof v === "string" ? v : "");
const unico = (v: unknown): Fila | null =>
  Array.isArray(v) ? ((v[0] as Fila) ?? null) : ((v as Fila) ?? null);

/**
 * Comercios activos a los que pertenece el usuario. RLS ya limita
 * miembros_comercio a sus propias filas y comercios a los activos; el filtro
 * por user_id y activo se repite aquí como defensa.
 */
export async function obtenerComerciosAutorizados(
  supabase: SupabaseClient,
  userId: string,
): Promise<{ ok: true; comercios: ComercioAutorizado[] } | { ok: false }> {
  const { data, error } = await supabase
    .from("miembros_comercio")
    .select("comercio_id, comercios ( id, nombre, direccion, activo )")
    .eq("user_id", userId);
  if (error) {
    console.error("Error al leer pertenencias:", error.message);
    return { ok: false };
  }
  const comercios = (data as Fila[])
    .map((m) => unico(m.comercios))
    .filter((c): c is Fila => c !== null && c.activo === true)
    .map((c) => ({ id: texto(c.id), nombre: texto(c.nombre), direccion: texto(c.direccion) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es-MX"));
  return { ok: true, comercios };
}

export function aOfertaPanel(fila: Fila, producto: Fila | null): OfertaPanel {
  const precio = Number(fila.precio);
  const confirmadoEn = texto(fila.confirmado_en);
  return {
    id: texto(fila.id),
    comercioId: texto(fila.comercio_id),
    producto: {
      nombre: texto(producto?.nombre),
      marca: texto(producto?.marca),
      presentacion: texto(producto?.presentacion),
    },
    precio,
    precioEntrada: precio.toFixed(2),
    precioTexto: formatoPrecio.format(precio),
    disponible: fila.disponible === true,
    confirmadoEn,
    confirmadoTexto: confirmadoEn ? formatoFecha.format(new Date(confirmadoEn)) : "",
    version: Number(fila.version),
    vencida: estaVencida(confirmadoEn, Date.now(), leerVigenciaMs()),
    retirada: fila.retirada === true,
  };
}

export const COLUMNAS_OFERTA_PANEL =
  "id, comercio_id, producto_id, precio, disponible, confirmado_en, version, retirada, productos ( nombre, marca, presentacion )";

/** Catálogo común (lectura pública) para elegir qué producto publicar. */
export async function obtenerCatalogoComun(
  supabase: SupabaseClient,
): Promise<{ ok: true; productos: ProductoCatalogo[] } | { ok: false }> {
  const { data, error } = await supabase
    .from("productos")
    .select("id, nombre, marca, presentacion")
    .order("nombre")
    .order("marca")
    .order("presentacion");
  if (error) {
    console.error("Error al leer el catálogo común:", error.message);
    return { ok: false };
  }
  return {
    ok: true,
    productos: (data as Fila[]).map((p) => ({
      id: texto(p.id),
      nombre: texto(p.nombre),
      marca: texto(p.marca),
      presentacion: texto(p.presentacion),
    })),
  };
}

export async function obtenerOfertasDeComercio(
  supabase: SupabaseClient,
  comercioId: string,
): Promise<{ ok: true; ofertas: (OfertaPanel & { productoId: string })[] } | { ok: false }> {
  const { data, error } = await supabase
    .from("ofertas")
    .select(COLUMNAS_OFERTA_PANEL)
    .eq("comercio_id", comercioId);
  if (error) {
    console.error("Error al leer ofertas del comercio:", error.message);
    return { ok: false };
  }
  const ofertas = (data as Fila[])
    .map((f) => ({ ...aOfertaPanel(f, unico(f.productos)), productoId: texto(f.producto_id) }))
    .sort(
      (a, b) =>
        a.producto.nombre.localeCompare(b.producto.nombre, "es-MX") ||
        a.producto.marca.localeCompare(b.producto.marca, "es-MX"),
    );
  return { ok: true, ofertas };
}
