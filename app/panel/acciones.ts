"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { obtenerUsuario } from "@/lib/auth/sesion";
import { aOfertaPanel, COLUMNAS_OFERTA_PANEL, type OfertaPanel } from "@/lib/panel/datos";
import { validarPrecio } from "@/lib/panel/validar-precio";
import { createClient } from "@/lib/supabase/server";

export type EstadoOferta =
  | { estado: "inicial" }
  | { estado: "ok"; mensaje: string; oferta: OfertaPanel; marca: number }
  | { estado: "error"; mensaje: string; marca: number }
  /** Otra operación cambió la oferta después de que el operador la viera. */
  | { estado: "conflicto"; mensaje: string; actual: OfertaPanel; marca: number };

type Intencion = "guardar" | "confirmar" | "retirar" | "reactivar";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ENTERO = /^[1-9]\d{0,15}$/;

const error = (mensaje: string): EstadoOferta => ({ estado: "error", mensaje, marca: Date.now() });

const conflicto = (fila: Record<string, unknown>): EstadoOferta => ({
  estado: "conflicto",
  mensaje:
    "Esta oferta cambió desde que la abriste y no se aplicó tu operación. Revisa los valores actuales antes de continuar.",
  actual: aOfertaPanel(fila, productoDe(fila)),
  marca: Date.now(),
});

function productoDe(fila: Record<string, unknown>) {
  const p = Array.isArray(fila.productos) ? fila.productos[0] : fila.productos;
  return (p as Record<string, unknown>) ?? null;
}

async function leerOferta(supabase: SupabaseClient, ofertaId: string) {
  return supabase.from("ofertas").select(COLUMNAS_OFERTA_PANEL).eq("id", ofertaId).maybeSingle();
}

/** El usuario pertenece al comercio y el comercio está activo (RLS lo exige también). */
async function esMiembroActivo(supabase: SupabaseClient, userId: string, comercioId: string) {
  const { data, error: err } = await supabase
    .from("miembros_comercio")
    .select("comercio_id, comercios!inner ( activo )")
    .eq("user_id", userId)
    .eq("comercio_id", comercioId)
    .eq("comercios.activo", true)
    .maybeSingle();
  if (err) return "error" as const;
  return data ? ("si" as const) : ("no" as const);
}

const MENSAJES: Record<Intencion, string> = {
  guardar: "Cambios guardados.",
  confirmar: "Oferta confirmada.",
  retirar: "Oferta retirada de la consulta pública.",
  reactivar: "Oferta reactivada.",
};

/**
 * Guarda, confirma, retira o reactiva una oferta, solo si sigue en la versión
 * que vio el operador. La versión va en el WHERE del mismo UPDATE (atómico).
 * Los triggers incrementan la versión, fijan confirmado_en y registran el
 * historial en la misma transacción.
 */
export async function guardarOferta(
  _previo: EstadoOferta,
  formData: FormData,
): Promise<EstadoOferta> {
  const { supabase, usuario } = await obtenerUsuario();
  if (!usuario) return error("Tu sesión terminó. Vuelve a iniciar sesión para guardar.");

  const ofertaId = String(formData.get("oferta_id") ?? "");
  const versionTexto = String(formData.get("version") ?? "");
  const pedida = String(formData.get("intencion") ?? "guardar");
  if (pedida !== "guardar" && pedida !== "confirmar" && pedida !== "retirar" && pedida !== "reactivar") {
    return error("La acción indicada no es válida.");
  }
  const intencion: Intencion = pedida;
  if (!UUID.test(ofertaId)) return error("La oferta indicada no es válida.");
  if (!ENTERO.test(versionTexto)) return error("Recarga la página: falta la versión de la oferta.");
  const versionVista = Number(versionTexto);
  if (!Number.isSafeInteger(versionVista)) return error("Recarga la página: la versión no es válida.");

  const { data: actual, error: errLectura } = await leerOferta(supabase, ofertaId);
  if (errLectura) return error("No pudimos leer la oferta. Inténtalo de nuevo.");
  if (!actual) return error("La oferta no existe o no pertenece a tus comercios activos.");

  const miembro = await esMiembroActivo(supabase, usuario.id, actual.comercio_id);
  if (miembro === "error") return error("No pudimos comprobar tus permisos. Inténtalo de nuevo.");
  if (miembro === "no") return error("No tienes permiso para modificar esta oferta.");

  // Aviso temprano; la garantía real es el filtro por versión del UPDATE.
  if (Number(actual.version) !== versionVista) return conflicto(actual);

  const retirada = actual.retirada === true;
  if (retirada && (intencion === "guardar" || intencion === "confirmar")) {
    return error("Esta oferta está retirada. Reactívala para volver a publicarla.");
  }
  if (!retirada && intencion === "reactivar") return error("Esta oferta ya está publicada.");
  if (retirada && intencion === "retirar") return error("Esta oferta ya está retirada.");

  let cambios: { precio?: string; disponible?: boolean; retirada?: boolean };
  if (intencion === "confirmar") {
    // Misma versión ⇒ son exactamente los valores que el operador revisó.
    cambios = { precio: String(actual.precio), disponible: actual.disponible === true };
  } else if (intencion === "retirar") {
    cambios = { retirada: true };
  } else {
    // guardar o reactivar: el operador revisa precio y disponibilidad.
    const validado = validarPrecio(formData.get("precio"));
    if (!validado.ok) return error(validado.mensaje);
    cambios = { precio: validado.valor, disponible: formData.get("disponible") === "on" };
    if (intencion === "reactivar") cambios.retirada = false;
  }

  const { data: filas, error: errUpdate } = await supabase
    .from("ofertas")
    .update(cambios)
    .eq("id", ofertaId)
    .eq("comercio_id", actual.comercio_id)
    .eq("version", versionVista)
    .select(COLUMNAS_OFERTA_PANEL);

  if (errUpdate) {
    console.error("Error al actualizar oferta:", errUpdate.code, errUpdate.message);
    return error(
      errUpdate.code === "23514" ? "El precio no es válido." : "No se pudo guardar. Inténtalo de nuevo.",
    );
  }

  if (!filas || filas.length !== 1) {
    const { data: ahora } = await leerOferta(supabase, ofertaId);
    if (ahora && Number(ahora.version) !== versionVista) return conflicto(ahora);
    return error("No se guardó ningún cambio: la oferta no se actualizó.");
  }

  const fila = filas[0] as Record<string, unknown>;
  const oferta = aOfertaPanel(fila, productoDe(fila));

  // El comparador no usa caché persistente; esto descarta además la copia del router para "/".
  revalidatePath("/");
  // Retirar o reactivar mueve la oferta de sección: el panel se vuelve a leer.
  // Las demás filas conservan lo escrito porque su versión no cambia.
  if (intencion === "retirar" || intencion === "reactivar") refresh();

  return { estado: "ok", mensaje: MENSAJES[intencion], oferta, marca: Date.now() };
}

export type EstadoPublicar =
  | { estado: "inicial" }
  | { estado: "ok"; mensaje: string; marca: number }
  | { estado: "error"; mensaje: string; marca: number };

/**
 * Publica una oferta nueva del catálogo común para un comercio del usuario.
 * Comprueba sesión, pertenencia, producto y precio; la RLS de INSERT exige
 * además que el comercio sea suyo y esté activo. El UNIQUE comercio/producto
 * impide duplicados: una oferta retirada se reactiva, no se vuelve a crear.
 */
export async function publicarOferta(
  _previo: EstadoPublicar,
  formData: FormData,
): Promise<EstadoPublicar> {
  const fallo = (mensaje: string): EstadoPublicar => ({ estado: "error", mensaje, marca: Date.now() });
  const { supabase, usuario } = await obtenerUsuario();
  if (!usuario) return fallo("Tu sesión terminó. Vuelve a iniciar sesión para publicar.");

  const comercioId = String(formData.get("comercio_id") ?? "");
  const productoId = String(formData.get("producto_id") ?? "");
  if (!UUID.test(comercioId) || !UUID.test(productoId)) return fallo("Elige un producto del catálogo.");

  const miembro = await esMiembroActivo(supabase, usuario.id, comercioId);
  if (miembro === "error") return fallo("No pudimos comprobar tus permisos. Inténtalo de nuevo.");
  if (miembro === "no") return fallo("No tienes permiso para publicar en este comercio.");

  const { data: producto, error: errProducto } = await supabase
    .from("productos")
    .select("id, nombre")
    .eq("id", productoId)
    .maybeSingle();
  if (errProducto) return fallo("No pudimos comprobar el producto. Inténtalo de nuevo.");
  if (!producto) return fallo("El producto no existe en el catálogo.");

  const validado = validarPrecio(formData.get("precio"));
  if (!validado.ok) return fallo(validado.mensaje);
  const disponible = formData.get("disponible") === "on";

  const { data: filas, error: errInsert } = await supabase
    .from("ofertas")
    .insert({ comercio_id: comercioId, producto_id: productoId, precio: validado.valor, disponible })
    .select("id");

  if (errInsert) {
    if (errInsert.code === "23505") {
      return fallo(
        "Tu comercio ya tiene una oferta de este producto. Si la retiraste, reactívala en «Ofertas retiradas».",
      );
    }
    console.error("Error al publicar oferta:", errInsert.code, errInsert.message);
    return fallo(
      errInsert.code === "23514" ? "El precio no es válido." : "No se pudo publicar. Inténtalo de nuevo.",
    );
  }
  if (!filas || filas.length !== 1) return fallo("No se publicó la oferta. Inténtalo de nuevo.");

  revalidatePath("/");
  refresh();
  return { estado: "ok", mensaje: `${String(producto.nombre)} publicado.`, marca: Date.now() };
}

export async function cerrarSesion() {
  const supabase = await createClient();
  const { error: err } = await supabase.auth.signOut();
  if (err) {
    // Sin conexión con Auth: al menos elimina la sesión de este navegador.
    await supabase.auth.signOut({ scope: "local" });
  }
  revalidatePath("/panel");
  redirect("/login");
}
