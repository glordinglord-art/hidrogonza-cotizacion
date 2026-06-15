import {
  FileText,
  LayoutDashboard,
  Layers,
  type LucideIcon,
  Package,
  Settings,
  Users,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  soon?: boolean;
}

export const navItems: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Cotizaciones", href: "/cotizaciones", icon: FileText },
  { label: "Productos", href: "/productos", icon: Package },
  { label: "Categorías", href: "/categorias", icon: Layers },
  { label: "Clientes", href: "/clientes", icon: Users },
  { label: "Configuración", href: "/configuracion", icon: Settings },
];
