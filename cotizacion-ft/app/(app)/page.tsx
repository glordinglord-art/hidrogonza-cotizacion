"use client";

import { Badge } from "@/components/ui/Badge";
import {
  categoriasApi,
  clientesApi,
  formatMoney,
  productosApi,
} from "@/lib/api";
import type { Producto } from "@/lib/types";
import { cn } from "@/lib/cn";
import {
  ArrowRight,
  FileText,
  Layers,
  Package,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

interface Stats {
  productos: number;
  categorias: number;
  clientes: number;
  recientes: Producto[];
  loading: boolean;
}

export default function DashboardPage() {
  const [s, setS] = useState<Stats>({
    productos: 0,
    categorias: 0,
    clientes: 0,
    recientes: [],
    loading: true,
  });

  useEffect(() => {
    (async () => {
      try {
        const [prods, cats, clis] = await Promise.all([
          productosApi.list({ pageSize: 5 }),
          categoriasApi.list(),
          clientesApi.list(),
        ]);
        setS({
          productos: prods.total,
          categorias: cats.length,
          clientes: clis.length,
          recientes: prods.data,
          loading: false,
        });
      } catch {
        setS((p) => ({ ...p, loading: false }));
      }
    })();
  }, []);

  const stats = [
    {
      label: "Productos",
      value: s.productos,
      icon: Package,
      href: "/productos",
      tone: "from-sky-500 to-cyan-500",
    },
    {
      label: "Categorías",
      value: s.categorias,
      icon: Layers,
      href: "/categorias",
      tone: "from-violet-500 to-fuchsia-500",
    },
    {
      label: "Clientes",
      value: s.clientes,
      icon: Users,
      href: "/clientes",
      tone: "from-emerald-500 to-teal-500",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="brand-gradient relative overflow-hidden rounded-2xl p-7 text-white shadow-lg sm:p-9">
        <div className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative">
          <p className="text-sm font-medium text-white/80">Bienvenido de vuelta 👋</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            Panel de HidroGonza
          </h1>
          <p className="mt-2 max-w-lg text-sm text-white/80">
            Gestiona tu catálogo, clientes y genera cotizaciones profesionales
            en minutos.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/productos"
              className="focus-ring inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-strong shadow-sm transition hover:bg-white/90"
            >
              <Plus className="h-4 w-4" />
              Agregar producto
            </Link>
            <span className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-medium text-white/90">
              <FileText className="h-4 w-4" />
              Cotizaciones (pronto)
            </span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((st) => {
          const Icon = st.icon;
          return (
            <Link
              key={st.label}
              href={st.href}
              className="card group flex items-center justify-between p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div>
                <p className="text-sm text-muted">{st.label}</p>
                {s.loading ? (
                  <div className="skeleton mt-2 h-8 w-16 rounded" />
                ) : (
                  <p className="mt-1 text-3xl font-bold text-foreground">
                    {st.value}
                  </p>
                )}
              </div>
              <div
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm",
                  st.tone,
                )}
              >
                <Icon className="h-6 w-6" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Productos recientes */}
      <div className="card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-strong" />
            <h2 className="font-semibold text-foreground">
              Productos recientes
            </h2>
          </div>
          <Link
            href="/productos"
            className="focus-ring inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-brand-strong hover:underline"
          >
            Ver todos
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {s.loading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-3.5">
                <div className="skeleton h-9 w-9 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3.5 w-1/3 rounded" />
                  <div className="skeleton h-3 w-1/5 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : s.recientes.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted">
            Aún no hay productos.{" "}
            <Link href="/productos" className="text-brand-strong hover:underline">
              Crea el primero
            </Link>
            .
          </div>
        ) : (
          <div className="divide-y divide-border">
            {s.recientes.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2/50"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-strong">
                  <Package className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">
                    {p.nombre}
                  </p>
                  <p className="font-mono text-xs text-muted">{p.codigo}</p>
                </div>
                {p.categoria && <Badge tone="brand">{p.categoria.nombre}</Badge>}
                <p className="font-semibold text-foreground">
                  {formatMoney(p.precioUnitario)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
