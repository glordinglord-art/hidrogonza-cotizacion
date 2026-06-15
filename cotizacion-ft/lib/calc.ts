// Espejo del motor de calculo del backend (cotizacion.calc.ts) para
// mostrar totales en vivo en el builder. El backend sigue siendo la fuente
// de verdad al guardar.

export type TipoDescuento = "PORCENTAJE" | "FIJO";
export type AlcanceDescuento = "GLOBAL" | "CATEGORIA" | "PRODUCTOS";

export interface CalcLine {
  productoId?: string | null;
  categoriaId?: string | null;
  cantidad: number;
  precioUnitario: number;
  descuentoPct: number;
  ivaPct: number;
}

export interface CalcDescuento {
  tipo: TipoDescuento;
  alcance: AlcanceDescuento;
  valor: number;
  categoriaId?: string | null;
  productoIds?: string[];
}

export interface CalcLineResult {
  bruto: number;
  descuentoLinea: number;
  descuentoCotizacion: number;
  base: number;
  iva: number;
  total: number;
}

export interface CalcResult {
  lineas: CalcLineResult[];
  subtotal: number;
  descuentoTotal: number;
  ivaTotal: number;
  total: number;
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function matches(line: CalcLine, d: CalcDescuento): boolean {
  if (d.alcance === "GLOBAL") return true;
  if (d.alcance === "CATEGORIA")
    return !!line.categoriaId && line.categoriaId === d.categoriaId;
  if (d.alcance === "PRODUCTOS")
    return !!line.productoId && (d.productoIds ?? []).includes(line.productoId);
  return false;
}

export function calcular(
  items: CalcLine[],
  descuentos: CalcDescuento[] = [],
): CalcResult {
  const brutos = items.map((it) => round2(it.cantidad * it.precioUnitario));
  const descLinea = items.map((it, i) =>
    round2(brutos[i] * (it.descuentoPct / 100)),
  );
  const baseTrasLinea = items.map((it, i) => round2(brutos[i] - descLinea[i]));
  const descCotiz = items.map(() => 0);

  for (const d of descuentos) {
    const targets = items
      .map((it, i) => ({ it, i }))
      .filter(({ it }) => matches(it, d));
    if (targets.length === 0) continue;

    if (d.tipo === "PORCENTAJE") {
      for (const { i } of targets) {
        const disp = baseTrasLinea[i] - descCotiz[i];
        descCotiz[i] = round2(descCotiz[i] + disp * (d.valor / 100));
      }
    } else {
      const totalDisp = targets.reduce(
        (s, { i }) => s + (baseTrasLinea[i] - descCotiz[i]),
        0,
      );
      if (totalDisp <= 0) continue;
      const monto = Math.min(d.valor, totalDisp);
      for (const { i } of targets) {
        const disp = baseTrasLinea[i] - descCotiz[i];
        descCotiz[i] = round2(descCotiz[i] + (disp / totalDisp) * monto);
      }
    }
  }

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
