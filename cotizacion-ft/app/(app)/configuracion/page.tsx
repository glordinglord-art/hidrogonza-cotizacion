"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Field";
import { empresaApi, plantillasApi } from "@/lib/api";
import type { EmpresaConfig, Plantilla, PlantillaConfig } from "@/lib/types";
import { Building2, ImagePlus, Palette, Save, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export default function ConfiguracionPage() {
  const [empresa, setEmpresa] = useState<EmpresaConfig | null>(null);
  const [plantilla, setPlantilla] = useState<Plantilla | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingE, setSavingE] = useState(false);
  const [savingP, setSavingP] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([empresaApi.get(), plantillasApi.getDefault()])
      .then(([e, p]) => {
        setEmpresa(e);
        setPlantilla(p);
      })
      .catch((err) =>
        toast.error(err instanceof Error ? err.message : "Error al cargar"),
      )
      .finally(() => setLoading(false));
  }, []);

  const setE = <K extends keyof EmpresaConfig>(k: K, v: EmpresaConfig[K]) =>
    setEmpresa((e) => (e ? { ...e, [k]: v } : e));
  const setP = <K extends keyof PlantillaConfig>(
    k: K,
    v: PlantillaConfig[K],
  ) =>
    setPlantilla((p) => (p ? { ...p, config: { ...p.config, [k]: v } } : p));

  const guardarEmpresa = async () => {
    if (!empresa) return;
    setSavingE(true);
    try {
      await empresaApi.update({
        nombre: empresa.nombre,
        nit: empresa.nit ?? undefined,
        direccion: empresa.direccion ?? undefined,
        telefono: empresa.telefono ?? undefined,
        email: empresa.email ?? undefined,
        ciudad: empresa.ciudad ?? undefined,
        ivaDefault: parseFloat(empresa.ivaDefault) as unknown as string,
        prefijoCotizacion: empresa.prefijoCotizacion,
        moneda: empresa.moneda,
      });
      toast.success("Datos de empresa guardados");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setSavingE(false);
    }
  };

  const guardarPlantilla = async () => {
    if (!plantilla) return;
    setSavingP(true);
    try {
      await plantillasApi.updateDefault({ config: plantilla.config });
      toast.success("Plantilla guardada");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setSavingP(false);
    }
  };

  const onLogo = (file?: File) => {
    if (!file) return;
    if (file.size > 400_000)
      return toast.error("El logo debe pesar menos de 400 KB");
    const reader = new FileReader();
    reader.onload = () => setP("logoUrl", reader.result as string);
    reader.readAsDataURL(file);
  };

  if (loading) return <div className="card h-96 animate-pulse" />;
  if (!empresa || !plantilla)
    return <p className="text-muted">No se pudo cargar la configuración.</p>;

  const cfg = plantilla.config;

  return (
    <>
      <PageHeader
        title="Configuración"
        subtitle="Datos de tu empresa y diseño del PDF de cotización"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Empresa */}
        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-brand-strong" />
            <h2 className="font-semibold text-foreground">Datos de la empresa</h2>
          </div>
          <div className="space-y-4">
            <div>
              <Label required>Nombre / Razón social</Label>
              <Input
                value={empresa.nombre}
                onChange={(e) => setE("nombre", e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>NIT</Label>
                <Input
                  value={empresa.nit ?? ""}
                  onChange={(e) => setE("nit", e.target.value)}
                />
              </div>
              <div>
                <Label>Ciudad</Label>
                <Input
                  value={empresa.ciudad ?? ""}
                  onChange={(e) => setE("ciudad", e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Dirección</Label>
              <Input
                value={empresa.direccion ?? ""}
                onChange={(e) => setE("direccion", e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Teléfono</Label>
                <Input
                  value={empresa.telefono ?? ""}
                  onChange={(e) => setE("telefono", e.target.value)}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  value={empresa.email ?? ""}
                  onChange={(e) => setE("email", e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>IVA % defecto</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={empresa.ivaDefault}
                  onChange={(e) => setE("ivaDefault", e.target.value)}
                />
              </div>
              <div>
                <Label>Prefijo</Label>
                <Input
                  value={empresa.prefijoCotizacion}
                  onChange={(e) => setE("prefijoCotizacion", e.target.value)}
                />
              </div>
              <div>
                <Label>Moneda</Label>
                <Select
                  value={empresa.moneda}
                  onChange={(e) => setE("moneda", e.target.value)}
                >
                  <option value="COP">COP</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="MXN">MXN</option>
                </Select>
              </div>
            </div>
            <p className="text-xs text-muted">
              Consecutivo actual: {empresa.prefijoCotizacion}-
              {String(empresa.consecutivo).padStart(4, "0")}
            </p>
            <Button onClick={guardarEmpresa} loading={savingE} className="w-full">
              <Save className="h-4 w-4" />
              Guardar empresa
            </Button>
          </div>
        </div>

        {/* Plantilla */}
        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Palette className="h-4 w-4 text-brand-strong" />
            <h2 className="font-semibold text-foreground">
              Plantilla del PDF
            </h2>
          </div>
          <div className="space-y-4">
            {/* Logo */}
            <div>
              <Label>Logo</Label>
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-28 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-2">
                  {cfg.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cfg.logoUrl}
                      alt="logo"
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <ImagePlus className="h-5 w-5 text-muted-2" />
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => onLogo(e.target.files?.[0])}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    <ImagePlus className="h-4 w-4" />
                    Subir
                  </Button>
                  {cfg.logoUrl && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger"
                      onClick={() => setP("logoUrl", "")}
                    >
                      <Trash2 className="h-4 w-4" />
                      Quitar
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <Label>Título del documento</Label>
              <Input
                value={cfg.encabezado}
                onChange={(e) => setP("encabezado", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Color principal</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={cfg.colorPrimario}
                    onChange={(e) => setP("colorPrimario", e.target.value)}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-surface"
                  />
                  <Input
                    value={cfg.colorPrimario}
                    onChange={(e) => setP("colorPrimario", e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Color de texto</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={cfg.colorTexto}
                    onChange={(e) => setP("colorTexto", e.target.value)}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-surface"
                  />
                  <Input
                    value={cfg.colorTexto}
                    onChange={(e) => setP("colorTexto", e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Toggle
                label="Mostrar logo"
                checked={cfg.mostrarLogo}
                onChange={(v) => setP("mostrarLogo", v)}
              />
              <Toggle
                label="Columna IVA"
                checked={cfg.mostrarColumnaIva}
                onChange={(v) => setP("mostrarColumnaIva", v)}
              />
              <Toggle
                label="Columna Desc."
                checked={cfg.mostrarColumnaDescuento}
                onChange={(v) => setP("mostrarColumnaDescuento", v)}
              />
            </div>

            <div>
              <Label>Términos y condiciones</Label>
              <Textarea
                value={cfg.terminos ?? ""}
                onChange={(e) => setP("terminos", e.target.value)}
              />
            </div>
            <div>
              <Label>Texto del pie de página</Label>
              <Input
                value={cfg.piePagina ?? ""}
                onChange={(e) => setP("piePagina", e.target.value)}
                placeholder="Por defecto usa el nombre de la empresa"
              />
            </div>

            <Button
              onClick={guardarPlantilla}
              loading={savingP}
              className="w-full"
            >
              <Save className="h-4 w-4" />
              Guardar plantilla
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface-2/40 px-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[var(--brand)]"
      />
      <span className="text-sm text-foreground">{label}</span>
    </label>
  );
}
