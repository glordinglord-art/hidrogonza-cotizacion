// Tipos compartidos con el backend (Nest/Prisma)

export interface Categoria {
  id: string;
  nombre: string;
  descripcion?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { productos: number };
  productos?: Producto[];
}

export interface Producto {
  id: string;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  categoriaId?: string | null;
  categoria?: Categoria | null;
  precioUnitario: string; // Decimal serializado como string
  unidad: string;
  iva?: string | null;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Cliente {
  id: string;
  empresa: string;
  nit?: string | null;
  contacto?: string | null;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  ciudad?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type EstadoCotizacion =
  | "BORRADOR"
  | "ENVIADA"
  | "APROBADA"
  | "RECHAZADA"
  | "VENCIDA";

export type TipoDescuento = "PORCENTAJE" | "FIJO";
export type AlcanceDescuento = "GLOBAL" | "CATEGORIA" | "PRODUCTOS";

export interface CotizacionItem {
  id: string;
  productoId?: string | null;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  unidad: string;
  cantidad: string;
  precioUnitario: string;
  descuentoPct: string;
  ivaPct: string;
  subtotal: string;
  orden: number;
}

export interface CotizacionDescuento {
  id: string;
  tipo: TipoDescuento;
  alcance: AlcanceDescuento;
  valor: string;
  categoriaId?: string | null;
  productoIds: string[];
  descripcion?: string | null;
}

export interface AuditLog {
  id: string;
  accion: string;
  detalle?: unknown;
  createdAt: string;
}

export interface Cotizacion {
  id: string;
  numero: string;
  clienteId: string;
  cliente?: Cliente;
  plantillaId?: string | null;
  fecha: string;
  validezDias: number;
  estado: EstadoCotizacion;
  notas?: string | null;
  subtotal: string;
  descuentoTotal: string;
  ivaTotal: string;
  total: string;
  items?: CotizacionItem[];
  descuentos?: CotizacionDescuento[];
  auditLogs?: AuditLog[];
  _count?: { items: number };
  createdAt: string;
  updatedAt: string;
}

export interface PlantillaConfig {
  colorPrimario: string;
  colorTexto: string;
  encabezado: string;
  mostrarLogo: boolean;
  logoUrl?: string;
  terminos?: string;
  piePagina?: string;
  mostrarColumnaIva: boolean;
  mostrarColumnaDescuento: boolean;
}

export interface Plantilla {
  id: string;
  nombre: string;
  esDefault: boolean;
  config: PlantillaConfig;
  createdAt: string;
  updatedAt: string;
}

export interface EmpresaConfig {
  id: string;
  nombre: string;
  nit?: string | null;
  logoUrl?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  email?: string | null;
  ciudad?: string | null;
  ivaDefault: string;
  prefijoCotizacion: string;
  consecutivo: number;
  moneda: string;
}
