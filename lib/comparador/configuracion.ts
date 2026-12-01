const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** La instancia publica exclusivamente los comercios aprobados en su propio entorno. */
export function leerPublicacion(
  modo = process.env.CATALOGO_MODO,
  comercios = process.env.CATALOGO_COMERCIOS,
) {
  if (modo !== "demo" && modo !== "publico") return null;

  const ids = (comercios ?? "").split(",").map((id) => id.trim().toLowerCase());
  if (!ids.every((id) => UUID.test(id))) return null;

  return { modo, ids: [...new Set(ids)] };
}
