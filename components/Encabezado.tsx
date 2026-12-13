"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ClipboardCheck, Home, LogIn, LogOut, Sparkles } from "lucide-react";
import { normalizar, useSesion } from "@/components/ProveedorSesion";
import { AUTH_ACTIVA } from "@/lib/auth";
import { iconoCategoria } from "@/lib/estilos";
import { cx } from "@/lib/formato";

const ENLACES = [
  { href: "/", texto: "Inicio", icono: Home, activo: (p: string) => p === "/" || p.startsWith("/expediente") },
  { href: "/revisor", texto: "Panel del revisor", icono: ClipboardCheck, activo: (p: string) => p.startsWith("/revisor") },
];
const NOMBRE_CATEGORIA: Record<string, string> = { educacion: "Educación", salud: "Salud" };

function iniciales(nombre: string) {
  const partes = nombre.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((partes[0]?.[0] ?? "") + (partes[1]?.[0] ?? "")).toUpperCase() || "?";
}

function MenuUsuario() {
  const { usuario, salir } = useSesion();
  const [abierto, setAbierto] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cerrar = (e: MouseEvent) => caja.current && !caja.current.contains(e.target as Node) && setAbierto(false);
    document.addEventListener("mousedown", cerrar);
    return () => document.removeEventListener("mousedown", cerrar);
  }, []);

  if (!usuario) return null;
  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        className="flex items-center gap-2 rounded-2xl p-1 pr-2 transition hover:bg-slate-100"
        aria-label="Menú de usuario"
      >
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-600 text-xs font-bold text-white">
          {iniciales(usuario.nombre || usuario.email)}
        </span>
        <ChevronDown className={cx("h-4 w-4 text-slate-400 transition", abierto && "rotate-180")} />
      </button>
      {abierto && (
        <div className="animate-aparecer absolute right-0 top-12 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10">
          <div className="px-3 py-2">
            <p className="truncate font-semibold text-slate-900">{usuario.nombre}</p>
            <p className="truncate text-xs text-slate-500">{usuario.email}</p>
            <span
              className={cx(
                "insignia mt-2",
                usuario.revisor ? "bg-indigo-50 text-indigo-700 ring-indigo-600/20" : "bg-slate-50 text-slate-600 ring-slate-400/20",
              )}
            >
              {usuario.revisor ? "Revisor" : "Sin acceso de revisor"}
            </span>
          </div>
          <div className="my-1 h-px bg-slate-100" />
          <button
            type="button"
            onClick={async () => {
              setSaliendo(true);
              await salir();
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" /> {saliendo ? "Cerrando sesión…" : "Cerrar sesión"}
          </button>
        </div>
      )}
    </div>
  );
}

export function Encabezado() {
  const ruta = normalizar(usePathname());
  const { usuario, categoria } = useSesion();
  const enLogin = ruta === "/login";
  const revisor = !!usuario?.revisor && (AUTH_ACTIVA || !!categoria); // en modo local, "revisor" tras elegir categoría
  const IconoCategoria = iconoCategoria(categoria);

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

        {!enLogin && revisor && (
          <div className="flex items-center gap-2">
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
            {categoria && (
              <Link
                href="/login?siguiente=/revisor"
                title="Cambiar categoría"
                className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 md:flex"
              >
                <IconoCategoria className="h-3.5 w-3.5" />
                {NOMBRE_CATEGORIA[categoria] ?? categoria}
                <span className="text-slate-400">· cambiar</span>
              </Link>
            )}
            {AUTH_ACTIVA && <MenuUsuario />}
          </div>
        )}

        {!enLogin && !revisor && (
          <Link
            href="/revisor"
            className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <LogIn className="h-4 w-4" /> Acceso revisores
          </Link>
        )}
      </div>
    </header>
  );
}
