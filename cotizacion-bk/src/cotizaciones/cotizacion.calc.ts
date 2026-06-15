// Motor de calculo de cotizaciones (puro, sin DB).
// Orden: bruto linea -> descuento de linea -> descuentos de cotizacion
// (global/categoria/productos) -> IVA por linea -> totales.

export type TipoDescuento = 'PORCENTAJE' | 'FIJO';
export type AlcanceDescuento = 'GLOBAL' | 'CATEGORIA' | 'PRODUCTOS';

export interface CalcLineInput {
  productoId?: string | null;
  categoriaId?: string | null;
  cantidad: number;
  precioUnitario: number;
  descuentoPct: number; // 0-100
  ivaPct: number; // 0-100
}

export interface CalcDescuentoInput {
  tipo: TipoDescuento;
  alcance: AlcanceDescuento;
  valor: number; // % si PORCENTAJE, monto si FIJO
  categoriaId?: string | null;
  productoIds?: string[];
}

export interface CalcLineResult {
  bruto: number; // cantidad * precio
  descuentoLinea: number; // por descuentoPct
  descuentoCotizacion: number; // por descuentos a nivel cotizacion
  base: number; // neto sin IVA (bruto - descuentos)
  iva: number;
  total: number; // base + iva
}

export interface CalcResult {
  lineas: CalcLineResult[];
  subtotal: number; // suma de brutos
  descuentoTotal: number; // suma de todos los descuentos
  ivaTotal: number;
  total: number;
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function lineMatches(line: CalcLineInput, d: CalcDescuentoInput): boolean {
  if (d.alcance === 'GLOBAL') return true;
  if (d.alcance === 'CATEGORIA')
    return !!line.categoriaId && line.categoriaId === d.categoriaId;
  if (d.alcance === 'PRODUCTOS')
    return !!line.productoId && (d.productoIds ?? []).includes(line.productoId);
  return false;
}

export function calcularCotizacion(
  items: CalcLineInput[],
  descuentos: CalcDescuentoInput[] = [],
): CalcResult {
  // 1) bruto + descuento de linea
  const brutos = items.map((it) => round2(it.cantidad * it.precioUnitario));
  const descLinea = items.map((it, i) =>
    round2(brutos[i] * (it.descuentoPct / 100)),
  );
  // base tras descuento de linea
  const baseTrasLinea = items.map((it, i) => round2(brutos[i] - descLinea[i]));

  // 2) descuentos de cotizacion sobre baseTrasLinea
  const descCotiz = items.map(() => 0);

  for (const d of descuentos) {
    const targets = items
      .map((it, i) => ({ it, i }))
      .filter(({ it }) => lineMatches(it, d));
    if (targets.length === 0) continue;

    if (d.tipo === 'PORCENTAJE') {
      for (const { i } of targets) {
        const disp = baseTrasLinea[i] - descCotiz[i];
        descCotiz[i] = round2(descCotiz[i] + disp * (d.valor / 100));
      }
    } else {
      // FIJO: repartir proporcional a la base disponible de los targets
      const baseDisponibleTotal = targets.reduce(
        (s, { i }) => s + (baseTrasLinea[i] - descCotiz[i]),
        0,
      );
      if (baseDisponibleTotal <= 0) continue;
      const monto = Math.min(d.valor, baseDisponibleTotal);
      for (const { i } of targets) {
        const disp = baseTrasLinea[i] - descCotiz[i];
        const parte = round2((disp / baseDisponibleTotal) * monto);
        descCotiz[i] = round2(descCotiz[i] + parte);
      }
    }
  }

  // 3) base final, IVA por linea, totales
  const lineas: CalcLineResult[] = items.map((it, i) => {
    const base = round2(Math.max(0, baseTrasLinea[i] - descCotiz[i]));
    const iva = round2(base * (it.ivaPct / 100));
    return {
      bruto: brutos[i],
      descuentoLinea: descLinea[i],
      descuentoCotizacion: round2(descCotiz[i]),
      base,
      iva,
      total: round2(base + iva),
    };
  });

  const subtotal = round2(brutos.reduce((s, n) => s + n, 0));
  const descuentoTotal = round2(
    lineas.reduce((s, l) => s + l.descuentoLinea + l.descuentoCotizacion, 0),
  );
  const ivaTotal = round2(lineas.reduce((s, l) => s + l.iva, 0));
  const total = round2(subtotal - descuentoTotal + ivaTotal);

  return { lineas, subtotal, descuentoTotal, ivaTotal, total };
}
