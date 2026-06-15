"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Label, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { categoriasApi } from "@/lib/api";
import type { Categoria } from "@/lib/types";
import { Layers, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function CategoriasPage() {
  const [items, setItems] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Categoria | null>(null);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const [toDelete, setToDelete] = useState<Categoria | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await categoriasApi.list());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al cargar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditing(null);
    setNombre("");
    setDescripcion("");
    setError(undefined);
    setFormOpen(true);
  };

  const openEdit = (c: Categoria) => {
    setEditing(c);
    setNombre(c.nombre);
    setDescripcion(c.descripcion ?? "");
    setError(undefined);
    setFormOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(undefined);
    try {
      const data = { nombre, descripcion: descripcion || undefined };
      if (editing) {
        await categoriasApi.update(editing.id, data);
        toast.success("Categoría actualizada");
      } else {
        await categoriasApi.create(data);
        toast.success("Categoría creada");
      }
      setFormOpen(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await categoriasApi.remove(toDelete.id);
      toast.success("Categoría eliminada");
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
        title="Categorías"
        subtitle="Organiza tus productos por tipo"
        actions={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" />
            Nueva categoría
          </Button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card h-32 p-5">
              <div className="skeleton mb-3 h-10 w-10 rounded-xl" />
              <div className="skeleton mb-2 h-4 w-2/3 rounded" />
              <div className="skeleton h-3 w-1/3 rounded" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Layers}
            title="Sin categorías"
            description="Crea categorías para clasificar tus tuberías y accesorios."
            action={
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" />
                Nueva categoría
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <div
              key={c.id}
              className="card group animate-fade-in p-5 transition-shadow hover:shadow-lg"
            >
              <div className="mb-3 flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                  <Layers className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    onClick={() => openEdit(c)}
                    className="focus-ring rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-brand-strong"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setToDelete(c)}
                    className="focus-ring rounded-lg p-2 text-muted hover:bg-red-500/10 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <h3 className="font-semibold text-foreground">{c.nombre}</h3>
              {c.descripcion && (
                <p className="mt-1 line-clamp-2 text-sm text-muted">
                  {c.descripcion}
                </p>
              )}
              <div className="mt-3">
                <Badge tone="neutral">
                  <Package className="h-3 w-3" />
                  {c._count?.productos ?? 0} productos
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Editar categoría" : "Nueva categoría"}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" form="categoria-form" loading={saving}>
              {editing ? "Guardar" : "Crear"}
            </Button>
          </>
        }
      >
        <form id="categoria-form" onSubmit={submit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-danger">
              {error}
            </div>
          )}
          <div>
            <Label htmlFor="cat-nombre" required>
              Nombre
            </Label>
            <Input
              id="cat-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Tubería PVC"
              required
              autoFocus
            />
          </div>
          <div>
            <Label htmlFor="cat-desc">Descripción</Label>
            <Textarea
              id="cat-desc"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Opcional"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Eliminar categoría"
        message={`¿Eliminar "${toDelete?.nombre}"? Los productos quedarán sin categoría.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
