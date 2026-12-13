"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck, Sparkles } from "lucide-react";
import { cx } from "@/lib/formato";

const ENLACES = [
  { href: "/", texto: "Iniciar trámite", icono: Sparkles, activo: (p: string) => p === "/" || p.startsWith("/expediente") },
  { href: "/revisor", texto: "Panel del revisor", icono: ClipboardCheck, activo: (p: string) => p.startsWith("/revisor") },
];

export function Encabezado() {
  const ruta = usePathname() || "/";
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 text-white shadow-lg shadow-indigo-500/30 transition group-hover:rotate-6">
            <Sparkles className="h-5 w-5" />
          </span>
          <span className="text-lg font-extrabold tracking-tight">
            Docuvia <span className="font-semibold text-slate-400">AI</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 rounded-2xl bg-slate-100/80 p-1">
          {ENLACES.map(({ href, texto, icono: Icono, activo }) => (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold transition",
                activo(ruta) ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800",
              )}
            >
              <Icono className="h-4 w-4" />
              <span className="hidden sm:inline">{texto}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
