"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/Button";
import { cotizacionesApi } from "@/lib/api";
import type { Cotizacion } from "@/lib/types";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Builder } from "../../Builder";

export default function EditarCotizacionPage() {
  const { id } = useParams<{ id: string }>();
  const [cot, setCot] = useState<Cotizacion | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cotizacionesApi
      .get(id)
      .then(setCot)
      .catch((e) =>
        toast.error(e instanceof Error ? e.message : "Error al cargar"),
      )
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <>
      <PageHeader
        title={cot ? `Editar ${cot.numero}` : "Editar cotización"}
        actions={
          <Link href={`/cotizaciones/${id}`}>
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Volver
            </Button>
          </Link>
        }
      />
      {loading ? (
        <div className="card h-64 animate-pulse" />
      ) : cot ? (
        <Builder initial={cot} />
      ) : (
        <p className="text-muted">No se encontró la cotización.</p>
      )}
    </>
  );
}
