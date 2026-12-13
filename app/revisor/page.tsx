"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Inbox, RefreshCw, Search } from "lucide-react";
import { InsigniaExpediente } from "@/components/Insignias";
import { useSesion } from "@/components/ProveedorSesion";
import { api } from "@/lib/api";
import { COLOR_CATEGORIA, ESTILO_EXPEDIENTE, ETIQUETA_EXPEDIENTE, iconoCategoria } from "@/lib/estilos";
import { cx, tiempoRelativo } from "@/lib/formato";
import type { EstadoExpediente, ExpedienteResumen } from "@/lib/tipos";

type Filtro = EstadoExpediente | "sin_evaluar" | "todos";
const FILTROS: Filtro[] = ["todos", "por_corregir", "incompleto", "completo", "sin_evaluar"];

export default function PanelRevisor() {
  const [expedientes, setExpedientes] = useState<ExpedienteResumen[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busqueda, setBusqueda] = useState("");

  const { categoria } = useSesion();
  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setExpedientes((await api.listarExpedientes(categoria)).expedientes);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCargando(false);
    }
  }, [categoria]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const conteo = useMemo(() => {
    const c: Record<string, number> = { todos: expedientes?.length ?? 0 };
    expedientes?.forEach((e) => {
      const k = e.estado ?? "sin_evaluar";
      c[k] = (c[k] ?? 0) + 1;
    });
    return c;
  }, [expedientes]);

  const visibles = (expedientes ?? []).filter((e) => {
    if (filtro !== "todos" && (e.estado ?? "sin_evaluar") !== filtro) return false;
    const q = busqueda.trim().toLowerCase();
    return !q || [e.tramite, e.descripcion, e.expedienteId].some((x) => x?.toLowerCase().includes(q));
  });

  return (
    <div className="space-y-8">
      <div className="animate-aparecer flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Panel del revisor</p>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-3xl font-extrabold tracking-tight text-slate-900">
            Expedientes
            {categoria && (
              <Link
                href="/login?siguiente=/revisor"
                className={cx("insignia bg-gradient-to-r px-3 py-1.5 text-sm text-white ring-0 transition hover:brightness-110", COLOR_CATEGORIA[categoria] ?? "from-indigo-500 to-sky-500")}
                title="Cambiar categoría"
              >
                {categoria === "salud" ? "Salud" : categoria === "educacion" ? "Educación" : categoria}
                <span className="font-medium text-white/70">· cambiar</span>
              </Link>
            )}
          </h1>
          <p className="mt-1 text-slate-500">Revise lo que extrajo la IA, corrija campos y confirme el estado de cada trámite.</p>
        </div>
        <button type="button" onClick={cargar} disabled={cargando} className="boton-secundario">
          <RefreshCw className={cx("h-4 w-4", cargando && "animate-spin")} /> Actualizar
        </button>
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {FILTROS.map((f, i) => {
          const estilo = f === "todos" ? null : ESTILO_EXPEDIENTE[f];
          const Icono = estilo?.icono;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFiltro(f)}
              style={{ animationDelay: `${i * 50}ms` }}
              className={cx(
                "tarjeta animate-aparecer p-4 text-left transition hover:-translate-y-0.5",
                filtro === f ? "ring-2 ring-indigo-500" : "hover:border-slate-300",
              )}
            >
              <p className={cx("flex items-center gap-1.5 text-xs font-semibold", estilo?.color ?? "text-slate-500")}>
                {Icono && <Icono className="h-3.5 w-3.5" />}
                {f === "todos" ? "Todos" : ETIQUETA_EXPEDIENTE[f]}
              </p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">{expedientes ? conteo[f] ?? 0 : "–"}</p>
            </button>
          );
        })}
      </div>

      <div className="tarjeta overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 p-4">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por trámite, descripción o ID…"
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
        </div>

        {error && <p className="p-6 text-sm text-rose-600">{error}</p>}
        {!expedientes && !error && (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="esqueleto h-16" />)}
          </div>
        )}
        {expedientes && visibles.length === 0 && (
          <div className="flex flex-col items-center gap-2 p-12 text-center text-slate-500">
            <Inbox className="h-8 w-8 text-slate-300" />
            <p className="font-semibold">No hay expedientes {filtro !== "todos" ? "con este estado" : "todavía"}</p>
            <Link href="/" className="text-sm font-semibold text-indigo-600 hover:underline">Crear uno desde el asistente</Link>
          </div>
        )}
        <ul className="divide-y divide-slate-100">
          {visibles.map((e, i) => {
            const categoria = e.categoria ?? "";
            const Icono = iconoCategoria(categoria);
            return (
              <li key={e.expedienteId} className="animate-aparecer" style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}>
                <Link href={`/revisor/detalle?id=${e.expedienteId}`} className="group flex items-center gap-4 px-4 py-3.5 transition hover:bg-slate-50/80 sm:px-6">
                  <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white", COLOR_CATEGORIA[categoria] ?? "from-slate-400 to-slate-500")}>
                    <Icono className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">{e.tramite ?? e.tramiteId}</p>
                    <p className="truncate text-sm text-slate-500">{e.descripcion || <span className="italic">Sin descripción</span>}</p>
                  </div>
                  <div className="hidden text-right text-xs text-slate-400 md:block">
                    <p>{tiempoRelativo(e.actualizado || e.creado)}</p>
                    <p className="font-mono">{e.expedienteId.slice(0, 8)}</p>
                  </div>
                  <InsigniaExpediente estado={e.estado} />
                  <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
