import type { Seccion } from "./datos";

type Columna = readonly [string, string];
const actividad: Columna[] = [
  ["registrado_en", "Fecha y hora"], ["comercio", "Comercio"], ["producto", "Producto"], ["presentacion", "Presentación"],
  ["unidad", "Unidad"], ["tipo", "Operación"], ["precio_anterior", "Precio anterior (MXN)"], ["precio_nuevo", "Precio nuevo (MXN)"],
  ["disponible_anterior", "Disponibilidad anterior"], ["disponible_nuevo", "Disponibilidad nueva"],
  ["retirada_anterior", "Retirada antes"], ["retirada_nueva", "Retirada después"], ["usuario", "Cuenta"],
  ["version_anterior", "Versión anterior"], ["version_nueva", "Versión nueva"], ["estado", "Estado de jornada"],
];

export const columnas: Record<Seccion, Columna[]> = {
  comercios: [["nombre", "Comercio"], ["direccion", "Dirección"], ["horario", "Horario"], ["activo", "Activo"]],
  productos: [["nombre", "Producto"], ["marca", "Marca"], ["categoria", "Categoría"], ["presentacion", "Presentación"], ["unidad", "Unidad"]],
  cuentas: [["email", "Correo"], ["administrador", "Administrador"], ["activo", "Acceso activo"], ["comercios", "Comercios"]],
  vinculos: [["email", "Cuenta"], ["comercio", "Comercio"], ["activo", "Acceso"]],
  asignaciones: [["comercio", "Comercio"], ["producto", "Producto"], ["activo", "Asignado"]],
  ofertas: [["comercio", "Comercio"], ["producto", "Producto"], ["precio", "Precio (MXN)"], ["disponible", "Disponible"], ["retirada", "Retirada"]],
  jornadas: [["fecha", "Fecha"], ["comercio", "Comercio"], ["estado", "Estado"], ["prevista", "Programada"],
    ["inicio", "Inicio"], ["fin", "Fin"], ["minutos_activos", "Minutos activos"], ["origen_tiempo", "Origen del tiempo"],
    ["minutos_ayuda", "Minutos de ayuda"], ["origen_ayuda", "Origen de ayuda"], ["productos_asignados", "Productos asignados"],
    ["asignados_revisados", "Asignados revisados"], ["revisados", "Productos revisados"], ["actualizados", "Productos actualizados"],
    ["confirmados", "Confirmados sin cambios"], ["incidencia", "Incidencia"], ["motivo", "Motivo de corrección"],
    ["inicio_registrado","Inicio original"], ["fin_registrado","Fin original"],
    ["minutos_activos_registrados","Minutos estimados originales"], ["minutos_ayuda_declarados","Minutos declarados originales"]],
  actividad, historial: actividad,
  indicadores: [["comercio", "Comercio"], ["jornadas", "Jornadas"], ["previstas", "Previstas"], ["completas", "Completas"],
    ["incompletas", "Incompletas"], ["sin_actividad", "Sin actividad"], ["revisiones", "Productos revisados"],
    ["minutos_activos", "Minutos activos"], ["minutos_ayuda", "Minutos de ayuda"]],
  ayuda: [["fecha","Jornada"], ["comercio","Comercio"], ["usuario","Cuenta"], ["registrado_en","Registro"],
    ["minutos","Minutos de ayuda"], ["origen","Origen"], ["estado","Estado de jornada"]],
  auditoria: [["registrado_en","Fecha y hora"], ["usuario","Responsable"], ["entidad","Sección"], ["referencia","Registro"],
    ["anterior","Valor anterior"], ["nuevo","Valor nuevo"]],
};

const nombres: Record<string, string> = {
  confirmacion: "Confirmación sin cambios", modificacion: "Modificación",
  publicacion: "Publicación", retiro: "Retiro", reactivacion: "Reactivación",
};
const fechaHora = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });
const dia = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "America/Mexico_City" });
export function presentar(valor: unknown, campo: string, sinHora = false): string {
  if (valor == null) return "";
  if (typeof valor === "boolean") return valor ? "Sí" : "No";
  if (Array.isArray(valor)) return valor.join(", ");
  if (typeof valor === "object") return JSON.stringify(valor);
  if (campo === "tipo") return nombres[String(valor)] ?? String(valor);
  if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}T/.test(valor)) return (sinHora ? dia : fechaHora).format(new Date(valor));
  return String(valor);
}
