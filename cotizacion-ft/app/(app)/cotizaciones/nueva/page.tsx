"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/Button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Builder } from "../Builder";

export default function NuevaCotizacionPage() {
  return (
    <>
      <PageHeader
        title="Nueva cotización"
        subtitle="Selecciona productos, ajusta cantidades y descuentos"
        actions={
          <Link href="/cotizaciones">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Volver
            </Button>
          </Link>
        }
      />
      <Builder />
    </>
  );
}
