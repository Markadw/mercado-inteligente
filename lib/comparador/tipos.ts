// Tipos compartidos entre la consulta del servidor y el comparador del navegador.
// Los textos de precio y fecha se formatean en el servidor para evitar
// diferencias de hidratación entre el formato de Node y el del navegador.

export type ComercioPublico = {
  id: string;
  nombre: string;
};

export type OfertaPublica = {
  id: string;
  precio: number;
  precioTexto: string;
  disponible: boolean;
  confirmadoEn: string; // ISO 8601
  confirmadoTexto: string;
  /** Superó la vigencia configurada desde su última confirmación. */
  vencida: boolean;
  comercio: ComercioPublico;
};

export type ProductoConOfertas = {
  id: string;
  nombre: string;
  marca: string;
  presentacion: string;
  unidad: string;
  ofertas: OfertaPublica[];
};

export type ResultadoCatalogo =
  | { ok: true; productos: ProductoConOfertas[] }
  | { ok: false; mensaje: string };
