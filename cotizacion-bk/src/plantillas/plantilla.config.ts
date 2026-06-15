// Configuracion de plantilla PDF (estructura del campo Json `config`).

export interface PlantillaConfig {
  colorPrimario: string; // hex, ej #0369a1
  colorTexto: string; // hex
  encabezado: string; // titulo del documento, ej "COTIZACIÓN"
  mostrarLogo: boolean;
  logoUrl?: string; // URL http(s) o dataURL base64
  terminos?: string; // terminos y condiciones (pie)
  piePagina?: string; // texto libre del pie de pagina
  mostrarColumnaIva: boolean;
  mostrarColumnaDescuento: boolean;
}

export const DEFAULT_PLANTILLA_CONFIG: PlantillaConfig = {
  colorPrimario: '#0369a1',
  colorTexto: '#0f172a',
  encabezado: 'COTIZACIÓN',
  mostrarLogo: true,
  mostrarColumnaIva: true,
  mostrarColumnaDescuento: true,
  terminos:
    'Precios sujetos a cambio sin previo aviso. Validez de la oferta según se indica en este documento.',
  piePagina: '',
};

export function mergeConfig(
  base: Partial<PlantillaConfig> | null | undefined,
): PlantillaConfig {
  return { ...DEFAULT_PLANTILLA_CONFIG, ...(base ?? {}) };
}
