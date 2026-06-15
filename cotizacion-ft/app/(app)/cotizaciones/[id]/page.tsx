"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { cotizacionesApi, formatMoney, pdfUrl } from "@/lib/api";
import { ESTADO_OPCIONES, ESTADOS } from "@/lib/estado";
import type { Cotizacion, EstadoCotizacion } from "@/lib/types";
import {
  ArrowLeft,
  Building2,
  Clock,
  FileDown,
  Pencil,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function CotizacionDetallePage() {
  const { id } = useParams<{ id: string }>();
  const [cot, setCot] = useState<Cotizacion | null>(null);
  const [loading, setLoading] = useState(true);
  const [changing, setChanging] = useState(false);

  const load = () =>
    cotizacionesApi
      .get(id)
      .then(setCot)
      .catch((e) =>
        toast.error(e instanceof Error ? e.message : "Error al cargar"),
      )
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const cambiarEstado = async (estado: EstadoCotizacion) => {
    setChanging(true);
    try {
      await cotizacionesApi.cambiarEstado(id, estado);
      toast.success("Estado actualizado");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setChanging(false);
    }
  };

  const fmtFechaHora = (s: string) =>
    new Date(s).toLocaleString("es-CO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  if (loading) return <div className="card h-96 animate-pulse" />;
  if (!cot) return <p className="text-muted">No se encontró la cotización.</p>;

  return (
    <>
      <PageHeader
        title={cot.numero}
        subtitle={`${cot.cliente?.empresa ?? ""} · ${new Date(
          cot.fecha,
        ).toLocaleDateString("es-CO")}`}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/cotizaciones">
              <Button variant="outline" size="icon" title="Volver">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <a href={pdfUrl(id)} target="_blank" rel="noopener noreferrer">
              <Button variant="outline">
                <FileDown className="h-4 w-4" />
                PDF
              </Button>
            </a>
            <Link href={`/cotizaciones/${id}/editar`}>
              <Button>
                <Pencil className="h-4 w-4" />
                Editar
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* Cliente + estado */}
          <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {cot.cliente?.empresa}
                </p>
                <p className="text-sm text-muted">
                  {cot.cliente?.nit ? `NIT ${cot.cliente.nit} · ` : ""}
                  Validez: {cot.validezDias} días
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={ESTADOS[cot.estado].tone}>
                {ESTADOS[cot.estado].label}
              </Badge>
              <Select
                value={cot.estado}
                disabled={changing}
                onChange={(e) =>
                  cambiarEstado(e.target.value as EstadoCotizacion)
                }
                className="h-9 w-40 py-1.5"
              >
                {ESTADO_OPCIONES.map((e) => (
                  <option key={e} value={e}>
                    {ESTADOS[e].label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Items */}
          <div className="card overflow-hidden">
            <div className="border-b border-border px-5 py-4">
              <h2 className="font-semibold text-foreground">Detalle</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-semibold tracking-wide text-muted uppercase">
                    <th className="px-5 py-3">Producto</th>
                    <th className="px-5 py-3 text-right">Cant.</th>
                    <th className="px-5 py-3 text-right">Precio</th>
                    <th className="px-5 py-3 text-right">Desc.</th>
                    <th className="px-5 py-3 text-right">IVA</th>
                    <th className="px-5 py-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {cot.items?.map((it) => (
                    <tr
                      key={it.id}
                      className="border-b border-border last:border-0"
                    >
                      <td className="px-5 py-3">
                        <p className="font-medium text-foreground">
                          {it.nombre}
                        </p>
                        <p className="font-mono text-xs text-muted">
                          {it.codigo} · {it.unidad}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-right text-muted">
                        {parseFloat(it.cantidad)}
                      </td>
                      <td className="px-5 py-3 text-right text-muted">
                        {formatMoney(it.precioUnitario)}
                      </td>
                      <td className="px-5 py-3 text-right text-muted">
                        {parseFloat(it.descuentoPct)}%
                      </td>
                      <td className="px-5 py-3 text-right text-muted">
                        {parseFloat(it.ivaPct)}%
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-foreground">
                        {formatMoney(it.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Descuentos aplicados */}
          {cot.descuentos && cot.descuentos.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 font-semibold text-foreground">
                Descuentos aplicados
              </h2>
              <div className="space-y-2">
                {cot.descuentos.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-xl bg-surface-2/40 px-4 py-2.5 text-sm"
                  >
                    <span className="text-foreground">
                      {d.descripcion ||
                        `${d.alcance === "GLOBAL" ? "Global" : d.alcance === "CATEGORIA" ? "Por categoría" : "Por productos"}`}
                    </span>
                    <Badge tone="brand">
                      {d.tipo === "PORCENTAJE"
                        ? `${parseFloat(d.valor)}%`
                        : formatMoney(d.valor)}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notas */}
          {cot.notas && (
            <div className="card p-5">
              <h2 className="mb-2 font-semibold text-foreground">Notas</h2>
              <p className="text-sm whitespace-pre-wrap text-muted">
                {cot.notas}
              </p>
            </div>
          )}
        </div>

        {/* Lateral */}
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="brand-gradient px-5 py-4 text-white">
              <p className="text-xs text-white/80">Total</p>
              <p className="text-2xl font-bold">{formatMoney(cot.total)}</p>
            </div>
            <div className="space-y-2 p-5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="text-foreground">
                  {formatMoney(cot.subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Descuentos</span>
                <span className="text-danger">
                  − {formatMoney(cot.descuentoTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">IVA</span>
                <span className="text-foreground">
                  {formatMoney(cot.ivaTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Historial */}
          <div className="card p-5">
            <div className="mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand-strong" />
              <h2 className="font-semibold text-foreground">Historial</h2>
            </div>
            <ol className="relative space-y-4 border-l border-border pl-4">
              {cot.auditLogs?.map((log) => (
                <li key={log.id} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand ring-4 ring-surface" />
                  <p className="text-sm font-medium text-foreground">
                    {accionLabel(log.accion)}
                  </p>
                  <p className="text-xs text-muted">
                    {fmtFechaHora(log.createdAt)}
                  </p>
                </li>
              ))}
              {(!cot.auditLogs || cot.auditLogs.length === 0) && (
                <li className="text-sm text-muted">Sin movimientos.</li>
              )}
            </ol>
          </div>
        </div>
      </div>
    </>
  );
}

function accionLabel(a: string) {
  const map: Record<string, string> = {
    CREAR: "Cotización creada",
    EDITAR: "Cotización editada",
    CAMBIAR_ESTADO: "Cambio de estado",
    GENERAR_PDF: "PDF generado",
    ELIMINAR: "Eliminada",
  };
  return map[a] ?? a;
}
