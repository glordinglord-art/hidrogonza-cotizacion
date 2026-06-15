"use client";

import { Menu } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function Topbar({
  onMenu,
  title,
  subtitle,
  actions,
}: {
  onMenu: () => void;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="glass sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-border px-4 sm:px-6 lg:px-8">
      <button
        onClick={onMenu}
        className="focus-ring rounded-lg p-2 text-muted hover:bg-surface-2 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        {title && (
          <h1 className="truncate text-lg font-bold text-foreground">{title}</h1>
        )}
        {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-2.5">
        {actions}
        <ThemeToggle />
      </div>
    </header>
  );
}
