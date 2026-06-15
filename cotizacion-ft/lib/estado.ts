import type { EstadoCotizacion } from "./types";

type Tone = "brand" | "success" | "warning" | "danger" | "neutral";

export const ESTADOS: Record<
  EstadoCotizacion,
  { label: string; tone: Tone }
> = {
  BORRADOR: { label: "Borrador", tone: "neutral" },
  ENVIADA: { label: "Enviada", tone: "brand" },
  APROBADA: { label: "Aprobada", tone: "success" },
  RECHAZADA: { label: "Rechazada", tone: "danger" },
  VENCIDA: { label: "Vencida", tone: "warning" },
};

export const ESTADO_OPCIONES: EstadoCotizacion[] = [
  "BORRADOR",
  "ENVIADA",
  "APROBADA",
  "RECHAZADA",
  "VENCIDA",
];
