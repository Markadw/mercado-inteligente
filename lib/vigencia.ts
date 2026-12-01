// Vigencia de las ofertas: cuánto tiempo sigue siendo válida una oferta desde
// su última confirmación. Se configura en el servidor con la variable de
// entorno OFERTAS_VIGENCIA_HORAS (número positivo, admite decimales).
// Sin configurar, las ofertas no vencen: el plazo es una decisión del negocio.

let avisoMostrado = false;

export function leerVigenciaMs(): number | null {
  const valor = process.env.OFERTAS_VIGENCIA_HORAS;
  if (valor === undefined || valor.trim() === "") return null;
  const horas = Number(valor.trim());
  const milisegundos = horas * 60 * 60 * 1000;
  if (!Number.isFinite(milisegundos) || milisegundos <= 0) {
    if (!avisoMostrado) {
      console.warn("OFERTAS_VIGENCIA_HORAS no es un número positivo; las ofertas no vencerán.");
      avisoMostrado = true;
    }
    return null;
  }
  return milisegundos;
}

/** Vencida si pasó más tiempo que la vigencia desde la última confirmación. */
export function estaVencida(
  confirmadoEn: string,
  ahoraMs: number,
  vigenciaMs: number | null,
): boolean {
  if (vigenciaMs === null) return false;
  const confirmada = Date.parse(confirmadoEn);
  if (!Number.isFinite(confirmada)) return true; // sin fecha válida no se puede garantizar vigencia
  return ahoraMs - confirmada > vigenciaMs;
}
