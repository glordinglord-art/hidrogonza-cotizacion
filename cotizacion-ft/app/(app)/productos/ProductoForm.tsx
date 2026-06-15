"use client";

import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { productosApi, type ProductoInput } from "@/lib/api";
import type { Categoria, Producto } from "@/lib/types";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const UNIDADES = ["unidad", "metro", "pulgada", "rollo", "caja", "kit", "par"];

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  categorias: Categoria[];
  producto?: Producto | null;
}

export function ProductoForm({
  open,
  onClose,
  onSaved,
  categorias,
  producto,
}: Props) {
  const editing = !!producto;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [form, setForm] = useState<ProductoInput>({
    codigo: "",
    nombre: "",
    descripcion: "",
    categoriaId: "",
    precioUnitario: 0,
    unidad: "unidad",
    iva: 19,
    activo: true,
  });

  useEffect(() => {
    if (!open) return;
    setError(undefined);
    if (producto) {
      setForm({
        codigo: producto.codigo,
        nombre: producto.nombre,
        descripcion: producto.descripcion ?? "",
        categoriaId: producto.categoriaId ?? "",
        precioUnitario: parseFloat(producto.precioUnitario),
        unidad: producto.unidad,
        iva: producto.iva ? parseFloat(producto.iva) : 19,
        activo: producto.activo,
      });
    } else {
      setForm({
        codigo: "",
        nombre: "",
        descripcion: "",
        categoriaId: "",
        precioUnitario: 0,
        unidad: "unidad",
        iva: 19,
        activo: true,
      });
    }
  }, [open, producto]);

  const set = <K extends keyof ProductoInput>(k: K, v: ProductoInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(undefined);
    try {
      const payload: ProductoInput = {
        ...form,
        descripcion: form.descripcion || undefined,
        categoriaId: form.categoriaId || undefined,
        precioUnitario: Number(form.precioUnitario),
        iva: form.iva === undefined ? undefined : Number(form.iva),
      };
      if (editing && producto) {
        await productosApi.update(producto.id, payload);
        toast.success("Producto actualizado");
      } else {
        await productosApi.create(payload);
        toast.success("Producto creado");
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? "Editar producto" : "Nuevo producto"}
      description="Datos del producto que aparecerán en las cotizaciones."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="producto-form" loading={saving}>
            {editing ? "Guardar cambios" : "Crear producto"}
          </Button>
        </>
      }
    >
      <form id="producto-form" onSubmit={submit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-danger">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <Label htmlFor="codigo" required>
              Código
            </Label>
            <Input
              id="codigo"
              value={form.codigo}
              onChange={(e) => set("codigo", e.target.value)}
              placeholder="PVC-1-2"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="nombre" required>
              Nombre
            </Label>
            <Input
              id="nombre"
              value={form.nombre}
              onChange={(e) => set("nombre", e.target.value)}
              placeholder="Tubo PVC 1/2 pulgada"
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="descripcion">Descripción</Label>
          <Textarea
            id="descripcion"
            value={form.descripcion}
            onChange={(e) => set("descripcion", e.target.value)}
            placeholder="Detalles, especificaciones técnicas..."
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="categoria">Categoría</Label>
            <Select
              id="categoria"
              value={form.categoriaId}
              onChange={(e) => set("categoriaId", e.target.value)}
            >
              <option value="">Sin categoría</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="unidad">Unidad de medida</Label>
            <Select
              id="unidad"
              value={form.unidad}
              onChange={(e) => set("unidad", e.target.value)}
            >
              {UNIDADES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="precio" required>
              Precio unitario (COP)
            </Label>
            <Input
              id="precio"
              type="number"
              min={0}
              step="0.01"
              value={form.precioUnitario}
              onChange={(e) => set("precioUnitario", Number(e.target.value))}
              required
            />
          </div>
          <div>
            <Label htmlFor="iva">IVA (%)</Label>
            <Input
              id="iva"
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={form.iva}
              onChange={(e) => set("iva", Number(e.target.value))}
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface-2/40 px-4 py-3">
          <input
            type="checkbox"
            checked={form.activo}
            onChange={(e) => set("activo", e.target.checked)}
            className="h-4 w-4 accent-[var(--brand)]"
          />
          <span className="text-sm text-foreground">
            Producto activo (disponible para cotizar)
          </span>
        </label>
      </form>
    </Modal>
  );
}
