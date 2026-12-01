"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { accesoAdministrativo } from "@/lib/admin/datos";
import { validarPrecio } from "@/lib/panel/validar-precio";

export type EstadoAdmin = { ok: boolean; mensaje: string };

const campos: Record<string, string[]> = {
  comercios: ["id","nombre","direccion","horario","activo"],
  productos: ["id","nombre","marca","categoria","presentacion","unidad"],
  ofertas: ["id","comercio_id","producto_id","precio","version","disponible","retirada"],
  cuentas: ["id","administrador","activo"],
  vinculos: ["id","comercio_id","activo"],
  asignaciones: ["comercio_id","producto_id","activo"],
  jornadas: ["comercio_id","fecha","activo"],
  correcciones: ["id","motivo","inicio","fin","minutos_activos","minutos_ayuda","incidencia"],
};
const booleanos = new Set(["activo","administrador","disponible","retirada"]);
const fallo = (mensaje: string): EstadoAdmin => ({ ok: false, mensaje });

export async function guardarAdmin(_previo: EstadoAdmin, datos: FormData): Promise<EstadoAdmin> {
  const { supabase, autorizado } = await accesoAdministrativo();
  if (!autorizado) return fallo("Tu cuenta no tiene acceso administrativo.");
  const entidad = String(datos.get("entidad") ?? "");
  if (entidad === "crear_cuenta") {
    const email = String(datos.get("email") ?? "").trim();
    const password = String(datos.get("password") ?? "");
    const clave = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!clave) return fallo("La creación de cuentas no está configurada en este servidor.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 12 || password.length > 72) {
      return fallo("Indica un correo válido y una contraseña de 12 a 72 caracteres.");
    }
    const auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, clave, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await auth.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) return fallo("No se pudo crear la cuenta. Comprueba si el correo ya está registrado.");
    const registro = await supabase.rpc("mi_admin_guardar", { p_entidad:"cuentas", p:{ id:data.user.id, administrador:false, activo:true } });
    revalidatePath("/admin");
    return registro.error
      ? fallo("La cuenta se creó sin vínculos. Su alta administrativa no se pudo registrar.")
      : { ok:true, mensaje:"Cuenta creada. Asigna su acceso en Acceso a comercios." };
  }

  if (!Object.hasOwn(campos, entidad)) return fallo("Selecciona una operación válida.");
  const p: Record<string, string | boolean> = {};
  for (const campo of campos[entidad]) {
    p[campo] = booleanos.has(campo) ? datos.get(campo) === "on" : String(datos.get(campo) ?? "").trim();
  }
  if (entidad === "ofertas") {
    const validado = validarPrecio(p.precio);
    if (!validado.ok) return fallo(validado.mensaje);
    p.precio = validado.valor;
  }
  for (const campo of ["inicio","fin"]) {
    if (p[campo]) {
      if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(String(p[campo]))) return fallo("Revisa la fecha y hora.");
    }
  }
  const { error } = await supabase.rpc("mi_admin_guardar", { p_entidad: entidad, p });
  if (error) {
    if (error.code === "40001") return fallo("Otra persona cambió la oferta. Recarga antes de guardar.");
    if (error.code === "23505") return fallo("Ya existe un registro con esos datos.");
    if (error.code === "42501") return fallo("Tu cuenta no puede aplicar este cambio.");
    return fallo("No se pudo guardar. Comprueba los campos y sus valores.");
  }
  revalidatePath("/admin");
  if (["comercios","productos","ofertas"].includes(entidad)) revalidatePath("/");
  return { ok:true, mensaje:"Cambios guardados." };
}
