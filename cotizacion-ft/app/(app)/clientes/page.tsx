"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Label } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { clientesApi, type ClienteInput } from "@/lib/api";
import type { Cliente } from "@/lib/types";
import {
  Building2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const EMPTY: ClienteInput = {
  empresa: "",
  nit: "",
  contacto: "",
  email: "",
  telefono: "",
  direccion: "",
  ciudad: "",
};

export default function ClientesPage() {
  const [items, setItems] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Cliente | null>(null);
  const [form, setForm] = useState<ClienteInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const [toDelete, setToDelete] = useState<Cliente | null>(null);
  const [deleting, setDeleting] = useState(false);

  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = async (search?: string) => {
    setLoading(true);
    try {
      setItems(await clientesApi.list(search || undefined));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al cargar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => load(q), 250);
    return () => clearTimeout(debounce.current);
  }, [q]);

  const set = <K extends keyof ClienteInput>(k: K, v: ClienteInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setError(undefined);
    setFormOpen(true);
  };

  const openEdit = (c: Cliente) => {
    setEditing(c);
    setForm({
      empresa: c.empresa,
      nit: c.nit ?? "",
      contacto: c.contacto ?? "",
      email: c.email ?? "",
      telefono: c.telefono ?? "",
      direccion: c.direccion ?? "",
      ciudad: c.ciudad ?? "",
    });
    setError(undefined);
    setFormOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(undefined);
    try {
      const payload: ClienteInput = {
        empresa: form.empresa,
        nit: form.nit || undefined,
        contacto: form.contacto || undefined,
        email: form.email || undefined,
        telefono: form.telefono || undefined,
        direccion: form.direccion || undefined,
        ciudad: form.ciudad || undefined,
      };
      if (editing) {
        await clientesApi.update(editing.id, payload);
        toast.success("Cliente actualizado");
      } else {
        await clientesApi.create(payload);
        toast.success("Cliente creado");
      }
      setFormOpen(false);
      load(q);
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
      await clientesApi.remove(toDelete.id);
      toast.success("Cliente eliminado");
      setToDelete(null);
      load(q);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al eliminar");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Clientes"
        subtitle="Empresas a las que cotizas"
        actions={
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" />
            Nuevo cliente
          </Button>
        }
      />

      <div className="mb-4 relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-2" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por empresa, NIT o contacto..."
          className="pl-10"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-40 p-5">
              <div className="skeleton mb-3 h-11 w-11 rounded-xl" />
              <div className="skeleton mb-2 h-4 w-1/2 rounded" />
              <div className="skeleton h-3 w-1/3 rounded" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Users}
            title="Sin clientes"
            description={
              q
                ? "No hay resultados para tu búsqueda."
                : "Registra empresas para generar cotizaciones a su nombre."
            }
            action={
              !q ? (
                <Button onClick={openNew}>
                  <Plus className="h-4 w-4" />
                  Nuevo cliente
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map((c) => (
            <div
              key={c.id}
              className="card group animate-fade-in p-5 transition-shadow hover:shadow-lg"
            >
              <div className="flex items-start justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-foreground">
                      {c.empresa}
                    </h3>
                    {c.nit && (
                      <p className="text-xs text-muted">NIT {c.nit}</p>
                    )}
                  </div>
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

              <div className="mt-4 space-y-1.5 text-sm text-muted">
                {c.contacto && (
                  <p className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 shrink-0 text-muted-2" />
                    {c.contacto}
                  </p>
                )}
                {c.email && (
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-muted-2" />
                    <span className="truncate">{c.email}</span>
                  </p>
                )}
                {c.telefono && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-muted-2" />
                    {c.telefono}
                  </p>
                )}
                {(c.ciudad || c.direccion) && (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-2" />
                    <span className="truncate">
                      {[c.direccion, c.ciudad].filter(Boolean).join(", ")}
                    </span>
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        size="lg"
        title={editing ? "Editar cliente" : "Nuevo cliente"}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" form="cliente-form" loading={saving}>
              {editing ? "Guardar cambios" : "Crear cliente"}
            </Button>
          </>
        }
      >
        <form id="cliente-form" onSubmit={submit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-danger">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="empresa" required>
                Empresa
              </Label>
              <Input
                id="empresa"
                value={form.empresa}
                onChange={(e) => set("empresa", e.target.value)}
                placeholder="Constructora ABC S.A.S"
                required
                autoFocus
              />
            </div>
            <div>
              <Label htmlFor="nit">NIT</Label>
              <Input
                id="nit"
                value={form.nit}
                onChange={(e) => set("nit", e.target.value)}
                placeholder="900.123.456-7"
              />
            </div>
            <div>
              <Label htmlFor="contacto">Persona de contacto</Label>
              <Input
                id="contacto"
                value={form.contacto}
                onChange={(e) => set("contacto", e.target.value)}
                placeholder="Juan Pérez"
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="contacto@empresa.com"
              />
            </div>
            <div>
              <Label htmlFor="telefono">Teléfono</Label>
              <Input
                id="telefono"
                value={form.telefono}
                onChange={(e) => set("telefono", e.target.value)}
                placeholder="+57 300 000 0000"
              />
            </div>
            <div>
              <Label htmlFor="direccion">Dirección</Label>
              <Input
                id="direccion"
                value={form.direccion}
                onChange={(e) => set("direccion", e.target.value)}
                placeholder="Calle 1 # 2-3"
              />
            </div>
            <div>
              <Label htmlFor="ciudad">Ciudad</Label>
              <Input
                id="ciudad"
                value={form.ciudad}
                onChange={(e) => set("ciudad", e.target.value)}
                placeholder="Bogotá"
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Eliminar cliente"
        message={`¿Eliminar "${toDelete?.empresa}"? No se puede si tiene cotizaciones asociadas.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
