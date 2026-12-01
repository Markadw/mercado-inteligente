import type { OfertaPublica, ProductoConOfertas } from "./tipos";

export type Orden = "nombre" | "precio";

/** Minúsculas y sin acentos, para que "LACTEOS" encuentre "Lácteos". */
export function normalizar(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase("es-MX")
    .trim();
}

/**
 * Filtra por nombre, marca y presentación; todos los términos deben aparecer.
 * "arroz 1 kg" y "arroz 1kg" encuentran "Arroz blanco · Bolsa 1 kg".
 */
export function filtrarProductos(
  productos: ProductoConOfertas[],
  busqueda: string,
): ProductoConOfertas[] {
  const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);
  if (terminos.length === 0) return productos;
  return productos.filter((p) => {
    const campos = normalizar(`${p.nombre} ${p.marca} ${p.presentacion}`);
    const compacto = campos.replace(/\s+/g, "");
    return terminos.every((t) => campos.includes(t) || compacto.includes(t));
  });
}

const centavos = (precio: number) => Math.round(precio * 100);

/**
 * Una oferta cuenta como disponible solo si el comercio la marcó disponible y
 * sigue vigente. Las vencidas ("Pendiente de actualización") no entran en el
 * mínimo, ni en el conteo de comercios, ni en "Solo disponibles".
 */
export function estaDisponibleYVigente(oferta: OfertaPublica): boolean {
  return oferta.disponible && !oferta.vencida;
}

/** 0: disponible y vigente · 1: pendiente de actualización · 2: agotada. */
function grupo(oferta: OfertaPublica): number {
  if (estaDisponibleYVigente(oferta)) return 0;
  return oferta.vencida ? 1 : 2;
}

/** Disponibles vigentes primero por precio; luego pendientes de actualización; agotadas al final. */
export function ordenarOfertas(ofertas: OfertaPublica[]): OfertaPublica[] {
  return [...ofertas].sort(
    (a, b) =>
      grupo(a) - grupo(b) ||
      centavos(a.precio) - centavos(b.precio) ||
      a.comercio.nombre.localeCompare(b.comercio.nombre, "es-MX"),
  );
}

/** Menor precio entre ofertas disponibles y vigentes (en centavos), o null si no hay ninguna. */
export function menorPrecioDisponible(ofertas: OfertaPublica[]): number | null {
  const disponibles = ofertas.filter(estaDisponibleYVigente).map((o) => centavos(o.precio));
  return disponibles.length ? Math.min(...disponibles) : null;
}

export function esMejorPrecio(oferta: OfertaPublica, menor: number | null): boolean {
  return menor !== null && estaDisponibleYVigente(oferta) && centavos(oferta.precio) === menor;
}

export type ResumenProducto = {
  /** Oferta disponible y vigente más barata; null si no hay ninguna. */
  mejorOferta: OfertaPublica | null;
  /** Comercios distintos con al menos una oferta disponible y vigente. */
  comerciosDisponibles: number;
};

export function resumirProducto(producto: ProductoConOfertas): ResumenProducto {
  const disponibles = ordenarOfertas(producto.ofertas).filter(estaDisponibleYVigente);
  return {
    mejorOferta: disponibles[0] ?? null,
    comerciosDisponibles: new Set(disponibles.map((o) => o.comercio.id)).size,
  };
}

/**
 * Ordena por nombre (nombre, marca, presentación) o por menor precio disponible.
 * En ambos casos, los productos sin disponibilidad van al final.
 */
export function ordenarProductos(
  productos: ProductoConOfertas[],
  orden: Orden,
): ProductoConOfertas[] {
  const porNombre = (a: ProductoConOfertas, b: ProductoConOfertas) =>
    a.nombre.localeCompare(b.nombre, "es-MX") ||
    a.marca.localeCompare(b.marca, "es-MX") ||
    a.presentacion.localeCompare(b.presentacion, "es-MX");

  const conMenor = productos.map((p) => ({ p, menor: menorPrecioDisponible(p.ofertas) }));
  conMenor.sort((a, b) => {
    const sinA = a.menor === null;
    const sinB = b.menor === null;
    if (sinA !== sinB) return sinA ? 1 : -1;
    if (orden === "precio" && a.menor !== null && b.menor !== null && a.menor !== b.menor) {
      return a.menor - b.menor;
    }
    return porNombre(a.p, b.p);
  });
  return conMenor.map(({ p }) => p);
}
