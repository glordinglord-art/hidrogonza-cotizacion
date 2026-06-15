import type {
  AlcanceDescuento,
  Categoria,
  Cliente,
  Cotizacion,
  EmpresaConfig,
  EstadoCotizacion,
  Paginated,
  Plantilla,
  PlantillaConfig,
  Producto,
  TipoDescuento,
} from "./types";

const BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

export const API_BASE = BASE;

export function pdfUrl(cotizacionId: string, download = false) {
  return `${BASE}/cotizaciones/${cotizacionId}/pdf${download ? "?download=1" : ""}`;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `Error ${res.status}`;
    try {
      const body = await res.json();
      message = Array.isArray(body.message)
        ? body.message.join(", ")
        : (body.message ?? message);
    } catch {
      /* sin cuerpo */
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

function qs(params: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== null) sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

// ---------------------------------------------------------------- Categorias
export const categoriasApi = {
  list: () => request<Categoria[]>("/categorias"),
  get: (id: string) => request<Categoria>(`/categorias/${id}`),
  create: (data: { nombre: string; descripcion?: string }) =>
    request<Categoria>("/categorias", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<{ nombre: string; descripcion: string }>) =>
    request<Categoria>(`/categorias/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    request<{ ok: boolean }>(`/categorias/${id}`, { method: "DELETE" }),
};

// ----------------------------------------------------------------- Productos
export interface ProductoInput {
  codigo: string;
  nombre: string;
  descripcion?: string;
  categoriaId?: string;
  precioUnitario: number;
  unidad?: string;
  iva?: number;
  activo?: boolean;
}

export const productosApi = {
  list: (params: {
    q?: string;
    categoriaId?: string;
    activo?: string;
    page?: number;
    pageSize?: number;
  }) => request<Paginated<Producto>>(`/productos${qs(params)}`),
  get: (id: string) => request<Producto>(`/productos/${id}`),
  create: (data: ProductoInput) =>
    request<Producto>("/productos", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<ProductoInput>) =>
    request<Producto>(`/productos/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    request<unknown>(`/productos/${id}`, { method: "DELETE" }),
};

// ------------------------------------------------------------------ Clientes
export interface ClienteInput {
  empresa: string;
  nit?: string;
  contacto?: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  ciudad?: string;
}

export const clientesApi = {
  list: (q?: string) => request<Cliente[]>(`/clientes${qs({ q })}`),
  get: (id: string) => request<Cliente>(`/clientes/${id}`),
  create: (data: ClienteInput) =>
    request<Cliente>("/clientes", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<ClienteInput>) =>
    request<Cliente>(`/clientes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  remove: (id: string) =>
    request<{ ok: boolean }>(`/clientes/${id}`, { method: "DELETE" }),
};

// --------------------------------------------------------------- Cotizaciones
export interface CotizacionItemInput {
  productoId?: string;
  codigo?: string;
  nombre?: string;
  descripcion?: string;
  unidad?: string;
  cantidad: number;
  precioUnitario?: number;
  descuentoPct?: number;
  ivaPct?: number;
}

export interface CotizacionDescuentoInput {
  tipo: TipoDescuento;
  alcance: AlcanceDescuento;
  valor: number;
  categoriaId?: string;
  productoIds?: string[];
  descripcion?: string;
}

export interface CotizacionInput {
  clienteId: string;
  validezDias?: number;
  estado?: EstadoCotizacion;
  notas?: string;
  items: CotizacionItemInput[];
  descuentos?: CotizacionDescuentoInput[];
}

export const cotizacionesApi = {
  list: (params: {
    q?: string;
    estado?: string;
    clienteId?: string;
    page?: number;
    pageSize?: number;
  }) => request<Paginated<Cotizacion>>(`/cotizaciones${qs(params)}`),
  get: (id: string) => request<Cotizacion>(`/cotizaciones/${id}`),
  create: (data: CotizacionInput) =>
    request<Cotizacion>("/cotizaciones", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<CotizacionInput>) =>
    request<Cotizacion>(`/cotizaciones/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  cambiarEstado: (id: string, estado: EstadoCotizacion) =>
    request<Cotizacion>(`/cotizaciones/${id}/estado`, {
      method: "PATCH",
      body: JSON.stringify({ estado }),
    }),
  remove: (id: string) =>
    request<{ ok: boolean }>(`/cotizaciones/${id}`, { method: "DELETE" }),
};

// -------------------------------------------------------------------- Empresa
export const empresaApi = {
  get: () => request<EmpresaConfig>("/empresa"),
  update: (data: Partial<Omit<EmpresaConfig, "id">>) =>
    request<EmpresaConfig>("/empresa", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

// ------------------------------------------------------------------ Plantillas
export const plantillasApi = {
  getDefault: () => request<Plantilla>("/plantillas/default"),
  updateDefault: (data: {
    nombre?: string;
    config?: Partial<PlantillaConfig>;
  }) =>
    request<Plantilla>("/plantillas/default", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

// -------------------------------------------------------------------- Format
export function formatMoney(value: string | number, moneda = "COP") {
  const n = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(isNaN(n) ? 0 : n);
}
