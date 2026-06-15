"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Field";
import {
  categoriasApi,
  formatMoney,
  productosApi,
} from "@/lib/api";
import type { Categoria, Producto } from "@/lib/types";
import {
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ProductoForm } from "./ProductoForm";

export default function ProductosPage() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [categoriaId, setCategoriaId] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Producto | null>(null);
  const [toDelete, setToDelete] = useState<Producto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await productosApi.list({
        q: q || undefined,
        categoriaId: categoriaId || undefined,
        pageSize: 100,
      });
      setProductos(res.data);
      setTotal(res.total);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al cargar");
    } finally {
      setLoading(false);
    }
  }, [q, categoriaId]);

  useEffect(() => {
    categoriasApi.list().then(setCategorias).catch(() => {});
  }, []);

  useEffect(() => {
    clearTimeout(debounce.current);
    debounce.current = setTimeout(load, 250);
    return () => clearTimeout(debounce.current);
  }, [load]);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await productosApi.remove(toDelete.id);
      toast.success("Producto eliminado");
      setToDelete(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al eliminar");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Productos"
        subtitle={`${total} producto${total === 1 ? "" : "s"} en el catálogo`}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Nuevo producto
          </Button>
        }
      />

      {/* Filtros */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-2" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre o código..."
            className="pl-10"
          />
        </div>
        <Select
          value={categoriaId}
          onChange={(e) => setCategoriaId(e.target.value)}
          className="sm:w-56"
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </Select>
      </div>

      {/* Tabla */}
      <div className="card overflow-hidden">
        {loading ? (
          <TableSkeleton />
        ) : productos.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Sin productos"
            description={
              q || categoriaId
                ? "No hay resultados para tu búsqueda."
                : "Crea tu primer producto para empezar a cotizar."
            }
            action={
              !q && !categoriaId ? (
                <Button
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Nuevo producto
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-semibold tracking-wide text-muted uppercase">
                  <th className="px-5 py-3.5">Producto</th>
                  <th className="px-5 py-3.5">Categoría</th>
                  <th className="px-5 py-3.5 text-right">Precio</th>
                  <th className="px-5 py-3.5 text-center">IVA</th>
                  <th className="px-5 py-3.5 text-center">Estado</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productos.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-border last:border-0 transition-colors hover:bg-surface-2/50"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                          <Package className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {p.nombre}
                          </p>
                          <p className="font-mono text-xs text-muted">
                            {p.codigo} · {p.unidad}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {p.categoria ? (
                        <Badge tone="brand">{p.categoria.nombre}</Badge>
                      ) : (
                        <span className="text-muted-2">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-foreground">
                      {formatMoney(p.precioUnitario)}
                    </td>
                    <td className="px-5 py-3.5 text-center text-muted">
                      {p.iva ? `${parseFloat(p.iva)}%` : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {p.activo ? (
                        <Badge tone="success">Activo</Badge>
                      ) : (
                        <Badge tone="neutral">Inactivo</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setEditing(p);
                            setFormOpen(true);
                          }}
                          className="focus-ring rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-brand-strong"
                          title="Editar"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setToDelete(p)}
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

      <ProductoForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={load}
        categorias={categorias}
        producto={editing}
      />

      <ConfirmDialog
        open={!!toDelete}
        title="Eliminar producto"
        message={`¿Seguro que deseas eliminar "${toDelete?.nombre}"? Si está usado en cotizaciones, se desactivará en su lugar.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}

function TableSkeleton() {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <div className="skeleton h-9 w-9 rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-1/3 rounded" />
            <div className="skeleton h-3 w-1/5 rounded" />
          </div>
          <div className="skeleton h-3.5 w-20 rounded" />
        </div>
      ))}
    </div>
  );
}
