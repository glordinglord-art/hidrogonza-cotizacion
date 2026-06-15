"use client";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Field";
import {
  categoriasApi,
  clientesApi,
  cotizacionesApi,
  empresaApi,
  formatMoney,
  productosApi,
  type CotizacionInput,
} from "@/lib/api";
import { calcular, type CalcDescuento, type CalcLine } from "@/lib/calc";
import { cn } from "@/lib/cn";
import type {
  AlcanceDescuento,
  Categoria,
  Cliente,
  Cotizacion,
  Producto,
  TipoDescuento,
} from "@/lib/types";
import {
  GripVertical,
  Package,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

interface Line {
  key: string;
  productoId?: string;
  codigo: string;
  nombre: string;
  unidad: string;
  categoriaId?: string | null;
  cantidad: number;
  precioUnitario: number;
  descuentoPct: number;
  ivaPct: number;
}

interface DescuentoUI {
  key: string;
  tipo: TipoDescuento;
  alcance: AlcanceDescuento;
  valor: number;
  categoriaId?: string;
  productoIds: string[];
  descripcion?: string;
}

export function Builder({ initial }: { initial?: Cotizacion }) {
  const router = useRouter();
  const editing = !!initial;

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [ivaDefault, setIvaDefault] = useState(19);

  const [clienteId, setClienteId] = useState(initial?.clienteId ?? "");
  const [validezDias, setValidezDias] = useState(initial?.validezDias ?? 15);
  const [notas, setNotas] = useState(initial?.notas ?? "");
  const [lines, setLines] = useState<Line[]>([]);
  const [descuentos, setDescuentos] = useState<DescuentoUI[]>([]);
  const [pickerQ, setPickerQ] = useState("");
  const [saving, setSaving] = useState(false);

  const keyRef = useRef(0);
  const nextKey = () => `k${keyRef.current++}`;

  // Carga catalogos
  useEffect(() => {
    clientesApi.list().then(setClientes).catch(() => {});
    categoriasApi.list().then(setCategorias).catch(() => {});
    productosApi
      .list({ pageSize: 100, activo: "true" })
      .then((r) => setProductos(r.data))
      .catch(() => {});
    empresaApi
      .get()
      .then((e) => setIvaDefault(parseFloat(e.ivaDefault)))
      .catch(() => {});
  }, []);

  // Precargar lineas/descuentos en edicion
  useEffect(() => {
    if (!initial) return;
    setLines(
      (initial.items ?? []).map((it) => ({
        key: nextKey(),
        productoId: it.productoId ?? undefined,
        codigo: it.codigo,
        nombre: it.nombre,
        unidad: it.unidad,
        categoriaId: null,
        cantidad: parseFloat(it.cantidad),
        precioUnitario: parseFloat(it.precioUnitario),
        descuentoPct: parseFloat(it.descuentoPct),
        ivaPct: parseFloat(it.ivaPct),
      })),
    );
    setDescuentos(
      (initial.descuentos ?? []).map((d) => ({
        key: nextKey(),
        tipo: d.tipo,
        alcance: d.alcance,
        valor: parseFloat(d.valor),
        categoriaId: d.categoriaId ?? undefined,
        productoIds: d.productoIds,
        descripcion: d.descripcion ?? undefined,
      })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  // Asignar categoriaId a lineas cuando lleguen productos (para descuentos por categoria)
  useEffect(() => {
    if (productos.length === 0) return;
    setLines((prev) =>
      prev.map((l) => {
        if (l.categoriaId || !l.productoId) return l;
        const p = productos.find((x) => x.id === l.productoId);
        return p ? { ...l, categoriaId: p.categoriaId ?? null } : l;
      }),
    );
  }, [productos]);

  const addProducto = (p: Producto) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.productoId === p.id);
      if (existing) {
        return prev.map((l) =>
          l.productoId === p.id ? { ...l, cantidad: l.cantidad + 1 } : l,
        );
      }
      return [
        ...prev,
        {
          key: nextKey(),
          productoId: p.id,
          codigo: p.codigo,
          nombre: p.nombre,
          unidad: p.unidad,
          categoriaId: p.categoriaId ?? null,
          cantidad: 1,
          precioUnitario: parseFloat(p.precioUnitario),
          descuentoPct: 0,
          ivaPct: p.iva ? parseFloat(p.iva) : ivaDefault,
        },
      ];
    });
  };

  const updateLine = (key: string, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const removeLine = (key: string) =>
    setLines((prev) => prev.filter((l) => l.key !== key));

  const addDescuento = () =>
    setDescuentos((prev) => [
      ...prev,
      {
        key: nextKey(),
        tipo: "PORCENTAJE",
        alcance: "GLOBAL",
        valor: 0,
        productoIds: [],
      },
    ]);
  const updateDesc = (key: string, patch: Partial<DescuentoUI>) =>
    setDescuentos((prev) =>
      prev.map((d) => (d.key === key ? { ...d, ...patch } : d)),
    );
  const removeDesc = (key: string) =>
    setDescuentos((prev) => prev.filter((d) => d.key !== key));

  // Totales en vivo
  const calc = useMemo(() => {
    const calcLines: CalcLine[] = lines.map((l) => ({
      productoId: l.productoId,
      categoriaId: l.categoriaId,
      cantidad: l.cantidad || 0,
      precioUnitario: l.precioUnitario || 0,
      descuentoPct: l.descuentoPct || 0,
      ivaPct: l.ivaPct || 0,
    }));
    const calcDesc: CalcDescuento[] = descuentos.map((d) => ({
      tipo: d.tipo,
      alcance: d.alcance,
      valor: d.valor || 0,
      categoriaId: d.categoriaId,
      productoIds: d.productoIds,
    }));
    return calcular(calcLines, calcDesc);
  }, [lines, descuentos]);

  const filteredProductos = useMemo(() => {
    const q = pickerQ.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.codigo.toLowerCase().includes(q),
    );
  }, [pickerQ, productos]);

  const save = async () => {
    if (!clienteId) return toast.error("Selecciona un cliente");
    if (lines.length === 0) return toast.error("Agrega al menos un producto");

    const payload: CotizacionInput = {
      clienteId,
      validezDias,
      notas: notas || undefined,
      items: lines.map((l) => ({
        productoId: l.productoId,
        codigo: l.productoId ? undefined : l.codigo,
        nombre: l.productoId ? undefined : l.nombre,
        cantidad: l.cantidad,
        precioUnitario: l.precioUnitario,
        descuentoPct: l.descuentoPct,
        ivaPct: l.ivaPct,
      })),
      descuentos: descuentos.map((d) => ({
        tipo: d.tipo,
        alcance: d.alcance,
        valor: d.valor,
        categoriaId: d.alcance === "CATEGORIA" ? d.categoriaId : undefined,
        productoIds: d.alcance === "PRODUCTOS" ? d.productoIds : undefined,
        descripcion: d.descripcion || undefined,
      })),
    };

    setSaving(true);
    try {
      const res = editing
        ? await cotizacionesApi.update(initial!.id, payload)
        : await cotizacionesApi.create(payload);
      toast.success(editing ? "Cotización actualizada" : `Cotización ${res.numero} creada`);
      router.push(`/cotizaciones/${res.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
      {/* Columna principal */}
      <div className="space-y-6">
        {/* Cliente + validez */}
        <div className="card p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Label htmlFor="cliente" required>
                Cliente
              </Label>
              <Select
                id="cliente"
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
              >
                <option value="">Selecciona un cliente...</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.empresa}
                    {c.nit ? ` · ${c.nit}` : ""}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="validez">Validez (días)</Label>
              <Input
                id="validez"
                type="number"
                min={0}
                value={validezDias}
                onChange={(e) => setValidezDias(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        {/* Líneas */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-semibold text-foreground">
              Productos cotizados
            </h2>
            <Badge tone="neutral">{lines.length} líneas</Badge>
          </div>

          {lines.length === 0 ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/producto");
                const p = productos.find((x) => x.id === id);
                if (p) addProducto(p);
              }}
              className="m-5 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border py-12 text-center"
            >
              <Package className="mb-2 h-8 w-8 text-muted-2" />
              <p className="text-sm font-medium text-foreground">
                Arrastra productos aquí
              </p>
              <p className="text-xs text-muted">
                o haz clic en un producto del panel derecho
              </p>
            </div>
          ) : (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/producto");
                const p = productos.find((x) => x.id === id);
                if (p) addProducto(p);
              }}
              className="divide-y divide-border"
            >
              {lines.map((l) => {
                const lineCalc =
                  calc.lineas[lines.findIndex((x) => x.key === l.key)];
                return (
                  <div key={l.key} className="px-5 py-4">
                    <div className="flex items-start gap-3">
                      <GripVertical className="mt-2 h-4 w-4 shrink-0 text-muted-2" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {l.nombre}
                            </p>
                            <p className="font-mono text-xs text-muted">
                              {l.codigo} · {l.unidad}
                            </p>
                          </div>
                          <button
                            onClick={() => removeLine(l.key)}
                            className="focus-ring rounded-lg p-1.5 text-muted hover:bg-red-500/10 hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div>
                            <label className="text-[11px] text-muted">
                              Cantidad
                            </label>
                            <Input
                              type="number"
                              min={0}
                              step="0.001"
                              value={l.cantidad}
                              onChange={(e) =>
                                updateLine(l.key, {
                                  cantidad: Number(e.target.value),
                                })
                              }
                              className="h-9 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-muted">
                              Precio
                            </label>
                            <Input
                              type="number"
                              min={0}
                              step="0.01"
                              value={l.precioUnitario}
                              onChange={(e) =>
                                updateLine(l.key, {
                                  precioUnitario: Number(e.target.value),
                                })
                              }
                              className="h-9 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-muted">
                              Desc %
                            </label>
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              step="0.01"
                              value={l.descuentoPct}
                              onChange={(e) =>
                                updateLine(l.key, {
                                  descuentoPct: Number(e.target.value),
                                })
                              }
                              className="h-9 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-muted">
                              IVA %
                            </label>
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              step="0.01"
                              value={l.ivaPct}
                              onChange={(e) =>
                                updateLine(l.key, {
                                  ivaPct: Number(e.target.value),
                                })
                              }
                              className="h-9 py-1.5"
                            />
                          </div>
                        </div>

                        <div className="mt-2 flex justify-end text-sm">
                          <span className="text-muted">
                            Subtotal:{" "}
                            <span className="font-semibold text-foreground">
                              {formatMoney(lineCalc?.base ?? 0)}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Descuentos */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-brand-strong" />
              <h2 className="font-semibold text-foreground">Descuentos</h2>
            </div>
            <Button variant="outline" size="sm" onClick={addDescuento}>
              <Plus className="h-4 w-4" />
              Agregar
            </Button>
          </div>

          {descuentos.length === 0 ? (
            <p className="text-sm text-muted">
              Sin descuentos. Puedes aplicar descuentos globales, por categoría o
              a productos específicos.
            </p>
          ) : (
            <div className="space-y-3">
              {descuentos.map((d) => (
                <div
                  key={d.key}
                  className="rounded-xl border border-border bg-surface-2/40 p-3"
                >
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div>
                      <label className="text-[11px] text-muted">Alcance</label>
                      <Select
                        value={d.alcance}
                        onChange={(e) =>
                          updateDesc(d.key, {
                            alcance: e.target.value as AlcanceDescuento,
                          })
                        }
                        className="h-9 py-1.5"
                      >
                        <option value="GLOBAL">Global</option>
                        <option value="CATEGORIA">Por categoría</option>
                        <option value="PRODUCTOS">Por productos</option>
                      </Select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted">Tipo</label>
                      <Select
                        value={d.tipo}
                        onChange={(e) =>
                          updateDesc(d.key, {
                            tipo: e.target.value as TipoDescuento,
                          })
                        }
                        className="h-9 py-1.5"
                      >
                        <option value="PORCENTAJE">Porcentaje %</option>
                        <option value="FIJO">Monto fijo</option>
                      </Select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted">
                        {d.tipo === "PORCENTAJE" ? "Valor %" : "Monto"}
                      </label>
                      <Input
                        type="number"
                        min={0}
                        value={d.valor}
                        onChange={(e) =>
                          updateDesc(d.key, { valor: Number(e.target.value) })
                        }
                        className="h-9 py-1.5"
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeDesc(d.key)}
                        className="text-danger"
                      >
                        <X className="h-4 w-4" />
                        Quitar
                      </Button>
                    </div>
                  </div>

                  {d.alcance === "CATEGORIA" && (
                    <div className="mt-2">
                      <Select
                        value={d.categoriaId ?? ""}
                        onChange={(e) =>
                          updateDesc(d.key, { categoriaId: e.target.value })
                        }
                        className="h-9 py-1.5"
                      >
                        <option value="">Selecciona categoría...</option>
                        {categorias.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre}
                          </option>
                        ))}
                      </Select>
                    </div>
                  )}

                  {d.alcance === "PRODUCTOS" && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {lines.length === 0 && (
                        <p className="text-xs text-muted">
                          Agrega productos primero.
                        </p>
                      )}
                      {lines
                        .filter((l) => l.productoId)
                        .map((l) => {
                          const on = d.productoIds.includes(l.productoId!);
                          return (
                            <button
                              key={l.key}
                              onClick={() =>
                                updateDesc(d.key, {
                                  productoIds: on
                                    ? d.productoIds.filter(
                                        (x) => x !== l.productoId,
                                      )
                                    : [...d.productoIds, l.productoId!],
                                })
                              }
                              className={cn(
                                "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                                on
                                  ? "brand-gradient text-white"
                                  : "bg-surface text-muted hover:text-foreground",
                              )}
                            >
                              {l.nombre}
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notas */}
        <div className="card p-5">
          <Label htmlFor="notas">Notas / observaciones</Label>
          <Textarea
            id="notas"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Condiciones de pago, tiempos de entrega, etc."
          />
        </div>
      </div>

      {/* Columna lateral: catálogo + totales (sticky) */}
      <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        {/* Totales */}
        <div className="card overflow-hidden">
          <div className="brand-gradient px-5 py-4 text-white">
            <p className="text-xs text-white/80">Total cotización</p>
            <p className="text-2xl font-bold">{formatMoney(calc.total)}</p>
          </div>
          <div className="space-y-2 p-5 text-sm">
            <Row label="Subtotal" value={formatMoney(calc.subtotal)} />
            <Row
              label="Descuentos"
              value={`− ${formatMoney(calc.descuentoTotal)}`}
              tone="danger"
            />
            <Row label="IVA" value={formatMoney(calc.ivaTotal)} />
            <div className="!mt-3 border-t border-border pt-3">
              <Row
                label="Total"
                value={formatMoney(calc.total)}
                bold
              />
            </div>
          </div>
          <div className="border-t border-border p-4">
            <Button onClick={save} loading={saving} className="w-full">
              {editing ? "Guardar cambios" : "Crear cotización"}
            </Button>
          </div>
        </div>

        {/* Catálogo */}
        <div className="card overflow-hidden">
          <div className="border-b border-border p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-2" />
              <Input
                value={pickerQ}
                onChange={(e) => setPickerQ(e.target.value)}
                placeholder="Buscar producto..."
                className="h-9 pl-9"
              />
            </div>
          </div>
          <div className="max-h-[420px] space-y-1 overflow-y-auto p-2">
            {filteredProductos.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-muted">
                Sin productos.
              </p>
            ) : (
              filteredProductos.map((p) => (
                <button
                  key={p.id}
                  draggable
                  onDragStart={(e) =>
                    e.dataTransfer.setData("text/producto", p.id)
                  }
                  onClick={() => addProducto(p)}
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface-2"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                    <Package className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {p.nombre}
                    </p>
                    <p className="font-mono text-xs text-muted">
                      {formatMoney(p.precioUnitario)}
                    </p>
                  </div>
                  <Plus className="h-4 w-4 text-muted-2 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  bold,
  tone,
}: {
  label: string;
  value: string;
  bold?: boolean;
  tone?: "danger";
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={cn("text-muted", bold && "font-semibold text-foreground")}>
        {label}
      </span>
      <span
        className={cn(
          bold ? "text-lg font-bold text-foreground" : "text-foreground",
          tone === "danger" && "text-danger",
        )}
      >
        {value}
      </span>
    </div>
  );
}
