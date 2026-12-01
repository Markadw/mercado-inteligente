"use server";

import { obtenerUsuario } from "@/lib/auth/sesion";
import { uuid } from "@/lib/admin/datos";

export type EstadoAyuda = { ok: boolean; mensaje: string };

export async function registrarAyuda(_previo: EstadoAyuda, datos: FormData): Promise<EstadoAyuda> {
  const { supabase, usuario } = await obtenerUsuario();
  if (!usuario) return {ok:false,mensaje:"Inicia sesión para registrar tu respuesta."};
  const comercio = String(datos.get("comercio") ?? "");
  const respuesta = datos.get("respuesta");
  const entrada = String(datos.get("minutos") ?? "").trim();
  const minutos = respuesta==="no" ? 0 : Number(entrada);
  if (!uuid.test(comercio) || (respuesta!=="si" && respuesta!=="no") ||
    (respuesta==="si" && (!/^\d+$/.test(entrada) || !Number.isInteger(minutos) || minutos<1 || minutos>1440))) {
    return {ok:false,mensaje:"Selecciona una respuesta y, si recibiste ayuda, indica los minutos."};
  }
  const {error} = await supabase.rpc("mi_registrar_ayuda",{p_comercio:comercio,p_minutos:minutos});
  return error ? {ok:false,mensaje:"No se pudo registrar la respuesta. Inténtalo de nuevo."}
    : {ok:true,mensaje:"Respuesta registrada."};
}
