"use client";

import { cn } from "@/lib/cn";
import { Droplets, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "../ui/Badge";
import { navItems } from "./nav";

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      {/* Overlay movil */}
      <div
        className={cn(
          "fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-sm lg:hidden",
          open ? "block" : "hidden",
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-border bg-surface transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between gap-3 border-b border-border px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="brand-gradient flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm">
              <Droplets className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold text-foreground">HidroGonza</p>
              <p className="text-[11px] text-muted">Cotizaciones</p>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="focus-ring rounded-lg p-1.5 text-muted hover:bg-surface-2 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            const content = (
              <>
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0 transition-colors",
                    active ? "text-white" : "text-muted group-hover:text-foreground",
                  )}
                />
                <span className="flex-1">{item.label}</span>
                {item.soon && (
                  <Badge tone={active ? "neutral" : "brand"} className="text-[10px]">
                    pronto
                  </Badge>
                )}
              </>
            );

            if (item.soon) {
              return (
                <div
                  key={item.href}
                  className="group flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-2 opacity-70"
                >
                  {content}
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "brand-gradient text-white shadow-sm"
                    : "text-muted hover:bg-surface-2 hover:text-foreground",
                )}
              >
                {content}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-border p-3">
          <div className="card flex items-center gap-3 rounded-xl p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-strong">
              HG
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium text-foreground">
                Admin
              </p>
              <p className="truncate text-xs text-muted">HidroGonza S.A.S</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
