"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Cloud,
  CloudOff,
  FolderKanban,
  GraduationCap,
  Home,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";

const NAV_ITEMS = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/anexo-1", label: "Anexo 1 · Glosario", icon: BookOpen },
  { href: "/anexo-5", label: "Anexo 5 · Concertación", icon: ClipboardCheck },
  { href: "/anexo-2", label: "Anexo 2 · Evidencias", icon: FolderKanban },
  { href: "/valoracion", label: "Valoración y cierre", icon: Award },
];

export function Navbar() {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);
  const { user, loading } = useAuth();

  const cuentaActiva = pathname.startsWith("/cuenta");
  const etiquetaCuenta = loading
    ? "Verificando..."
    : user?.email
      ? user.email.length > 22
        ? user.email.slice(0, 19) + "..."
        : user.email
      : "Cuenta / Nube";

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold text-slate-900">
              Evaluación Docente 1278
            </span>
            <span className="block whitespace-nowrap text-xs text-slate-500">
              Guía 31 MEN · Anexos 1, 2 y 5 · Valoración
            </span>
          </div>
        </Link>

        {/* Navegación escritorio */}
        <nav className="hidden items-center gap-1 xl:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const activo =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  "flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors " +
                  (activo
                    ? "bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")
                }
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/cuenta"
            title={
              user?.email
                ? "Sesión activa en la nube: " + user.email
                : "Modo local · Inicia sesión para guardar en la nube"
            }
            className={
              "ml-2 flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors " +
              (cuentaActiva
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200"
                : user
                  ? "bg-emerald-50/70 text-emerald-800 ring-1 ring-inset ring-emerald-200/80 hover:bg-emerald-100/70"
                  : "border border-slate-200 text-slate-700 hover:bg-slate-100")
            }
          >
            {user ? (
              <Cloud className="h-4 w-4 text-emerald-600" />
            ) : (
              <CloudOff className="h-4 w-4 text-slate-400" />
            )}
            <span className="max-w-[160px] truncate">{etiquetaCuenta}</span>
          </Link>
        </nav>

        {/* Botón móvil */}
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 xl:hidden"
          aria-label="Abrir menú de navegación"
        >
          {abierto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Menú móvil */}
      {abierto && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 xl:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const activo =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setAbierto(false)}
                  className={
                    "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium " +
                    (activo
                      ? "bg-blue-50 text-blue-800"
                      : "text-slate-700 hover:bg-slate-100")
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}

            <Link
              href="/cuenta"
              onClick={() => setAbierto(false)}
              className={
                "mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium " +
                (cuentaActiva || user
                  ? "bg-emerald-50 text-emerald-800"
                  : "border border-slate-200 text-slate-700 hover:bg-slate-100")
              }
            >
              {user ? (
                <Cloud className="h-4 w-4 text-emerald-600" />
              ) : (
                <CloudOff className="h-4 w-4 text-slate-400" />
              )}
              <span>
                {user
                  ? "Nube activa (" + (user.email ?? "") + ")"
                  : "Cuenta / Nube (modo local)"}
              </span>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
