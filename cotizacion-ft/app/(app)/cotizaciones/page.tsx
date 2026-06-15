"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Field";
import { cotizacionesApi, formatMoney } from "@/lib/api";
import { ESTADO_OPCIONES, ESTADOS } from "@/lib/estado";
import type { Cotizacion } from "@/lib/types";
import {
  FileText,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export default function CotizacionesPage() {
  const [items, setItems] = useState<Cotizacion[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [estado, setEstado] = useState("");

  const [toDelete, setToDelete] = useState<Cotizacion | null>(null);
  const [deleting, setDeleting] = useState(false);

  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = async () => {
    setLoading(true);
    try {
      const res = await cotizacionesApi.list({
        q: q || undefined,
        estado: estado || undefined,
        pageSize: 100,
      });
      setItems(res.data);
      setTotal(res.total);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al cargar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    clearTimeout(debounce.current);
    debounce.current = setTimeout(load, 250);
    return () => clearTimeout(debounce.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, estado]);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await cotizacionesApi.remove(toDelete.id);
      toast.success("Cotización eliminada");
      setToDelete(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al eliminar");
    } finally {
      setDeleting(false);
    }
  };

  const fmtFecha = (s: string) =>
    new Date(s).toLocaleDateString("es-CO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <>
      <PageHeader
        title="Cotizaciones"
        subtitle={`${total} cotización${total === 1 ? "" : "es"}`}
        actions={
          <Link href="/cotizaciones/nueva">
            <Button>
              <Plus className="h-4 w-4" />
              Nueva cotización
            </Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-2" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por número o cliente..."
            className="pl-10"
          />
        </div>
        <Select
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
          className="sm:w-52"
        >
          <option value="">Todos los estados</option>
          {ESTADO_OPCIONES.map((e) => (
            <option key={e} value={e}>
              {ESTADOS[e].label}
            </option>
          ))}
        </Select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="skeleton h-9 w-9 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3.5 w-1/4 rounded" />
                  <div className="skeleton h-3 w-1/3 rounded" />
                </div>
                <div className="skeleton h-3.5 w-24 rounded" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Sin cotizaciones"
            description={
              q || estado
                ? "No hay resultados para tu búsqueda."
                : "Crea tu primera cotización para un cliente."
            }
            action={
              !q && !estado ? (
                <Link href="/cotizaciones/nueva">
                  <Button>
                    <Plus className="h-4 w-4" />
                    Nueva cotización
                  </Button>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-semibold tracking-wide text-muted uppercase">
                  <th className="px-5 py-3.5">Número</th>
                  <th className="px-5 py-3.5">Cliente</th>
                  <th className="px-5 py-3.5">Fecha</th>
                  <th className="px-5 py-3.5 text-center">Estado</th>
                  <th className="px-5 py-3.5 text-right">Total</th>
                  <th className="px-5 py-3.5"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr
                    key={c.id}
                    className="group border-b border-border last:border-0 transition-colors hover:bg-surface-2/50"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/cotizaciones/${c.id}`}
                        className="flex items-center gap-3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                          <FileText className="h-4 w-4" />
                        </div>
                        <span className="font-mono font-semibold text-foreground">
                          {c.numero}
                        </span>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-foreground">
                        {c.cliente?.empresa ?? "—"}
                      </p>
                      <p className="text-xs text-muted">
                        {c._count?.items ?? 0} ítems
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-muted">
                      {fmtFecha(c.fecha)}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <Badge tone={ESTADOS[c.estado].tone}>
                        {ESTADOS[c.estado].label}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-foreground">
                      {formatMoney(c.total)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          onClick={() => setToDelete(c)}
                          className="focus-ring rounded-lg p-2 text-muted hover:bg-red-500/10 hover:text-danger"
                          title="Eliminar"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Eliminar cotización"
        message={`¿Eliminar la cotización ${toDelete?.numero}? Esta acción no se puede deshacer.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
