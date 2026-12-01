// Validación estricta del precio para numeric(12,2): hasta 10 dígitos enteros
// y hasta 2 decimales, mayor que cero. Nunca redondea: una entrada con más
// decimales o con formato distinto se rechaza con un mensaje.

export type PrecioValidado =
  | { ok: true; valor: string } // texto canónico, p. ej. "30.75"
  | { ok: false; mensaje: string };

const FORMATO = /^(\d+)(?:\.(\d+))?$/;

export function validarPrecio(entrada: unknown): PrecioValidado {
  if (typeof entrada !== "string" || entrada.trim() === "") {
    return { ok: false, mensaje: "Escribe un precio." };
  }
  const texto = entrada.trim();
  const partes = FORMATO.exec(texto);
  if (!partes) {
    return {
      ok: false,
      mensaje: "Usa solo números y punto decimal, por ejemplo 32.50 (sin $ ni comas).",
    };
  }
  const [, enteros, decimales = ""] = partes;
  if (decimales.length > 2) {
    return { ok: false, mensaje: "El precio admite como máximo dos decimales." };
  }
  const enterosSinCeros = enteros.replace(/^0+(?=\d)/, "");
  if (enterosSinCeros.length > 10) {
    return { ok: false, mensaje: "El precio no puede ser mayor que 9,999,999,999.99." };
  }
  const valor = decimales ? `${enterosSinCeros}.${decimales}` : enterosSinCeros;
  if (!(Number(valor) > 0)) {
    return { ok: false, mensaje: "El precio debe ser mayor que cero." };
  }
  return { ok: true, valor };
}
