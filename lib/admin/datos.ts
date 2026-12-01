import { obtenerUsuario } from "@/lib/auth/sesion";
import type { SupabaseClient } from "@supabase/supabase-js";

export const secciones = {
  indicadores: "Indicadores", jornadas: "Jornadas", actividad: "Actividad",
  historial: "Historial de precios", ayuda: "Ayuda declarada", auditoria: "Auditoría",
  comercios: "Comercios", productos: "Productos", ofertas: "Ofertas",
  asignaciones: "Productos asignados", cuentas: "Cuentas", vinculos: "Acceso a comercios",
} as const;
export type Seccion = keyof typeof secciones;
export type Fila = Record<string, unknown>;

export const exportables: Seccion[] = ["jornadas", "actividad", "historial", "ayuda", "indicadores", "auditoria"];
export const estados = { prevista: "Prevista", completa: "Completa", incompleta: "Incompleta", "sin actividad": "Sin actividad" };
export const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function esSeccion(valor: string): valor is Seccion {
  return Object.hasOwn(secciones, valor);
}

export function leerFiltros(get: (k: string) => string) {
  const filtros: Record<string, string> = {};
  for (const k of ["comercio", "producto", "estado", "desde", "hasta"]) {
    const v = get(k);
    if (!v) continue;
    if (k === "comercio" || k === "producto") {
      if (!uuid.test(v)) return null;
    } else if (k === "estado") {
      if (!Object.hasOwn(estados, v)) return null;
    } else {
      const ms = Date.parse(v);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== v) return null;
    }
    filtros[k] = v;
  }
  if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) return null;
  return filtros;
}

export async function esAdministrador(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc("mi_admin");
  return !error && data === true;
}

export async function accesoAdministrativo() {
  const { supabase, usuario } = await obtenerUsuario();
  return { supabase, usuario, autorizado: !!usuario && await esAdministrador(supabase) };
}

export async function listar(supabase: SupabaseClient, seccion: Seccion, filtros = {}, offset = 0, limite = 50) {
  const { data, error } = await supabase.rpc("mi_admin_listar", {
    p_seccion: seccion, p_filtros: filtros, p_offset: offset, p_limite: limite,
  });
  if (error || !Array.isArray(data)) return null;
  return data as Fila[];
}

export async function opciones(supabase: SupabaseClient, seccion: "comercios" | "productos" | "cuentas") {
  const datos: Fila[] = [];
  for (let offset = 0; ; offset += 500) {
    const lote = await listar(supabase, seccion, {}, offset, 500);
    if (!lote) return null;
    datos.push(...lote);
    if (lote.length < 500) return datos;
  }
}
