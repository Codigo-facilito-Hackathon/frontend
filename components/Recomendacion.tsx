"use client";

import { ArrowRight, Info, Lightbulb, RefreshCw, Sparkles } from "lucide-react";
import { cx } from "@/lib/formato";
import type { Evaluacion } from "@/lib/tipos";

interface Props {
  evaluacion: Evaluacion;
  recomendacion?: string | null;
  actualizando: boolean;
  desactualizada: boolean;
  alActualizar: () => void;
}

export function Recomendacion({ evaluacion, recomendacion, actualizando, desactualizada, alActualizar }: Props) {
  const completo = evaluacion.estado === "completo";
  return (
    <div className="space-y-4">
      <div
        className={cx(
          "relative overflow-hidden rounded-2xl p-4",
          completo ? "bg-gradient-to-br from-emerald-50 to-teal-50" : "bg-gradient-to-br from-indigo-50 via-violet-50 to-sky-50",
        )}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className={cx("flex items-center gap-2 text-sm font-bold", completo ? "text-emerald-800" : "text-indigo-900")}>
            <Sparkles className="h-4 w-4" /> Recomendación
          </p>
          <button
            type="button"
            onClick={alActualizar}
            disabled={actualizando || evaluacion.estado === "procesando"}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-white/70 hover:text-slate-800 disabled:opacity-40"
          >
            <RefreshCw className={cx("h-3.5 w-3.5", actualizando && "animate-spin")} />
            {actualizando ? "Redactando…" : "Actualizar"}
          </button>
        </div>
        {actualizando && !recomendacion ? (
          <div className="space-y-2">
            <div className="esqueleto h-3 w-full" />
            <div className="esqueleto h-3 w-11/12" />
            <div className="esqueleto h-3 w-2/3" />
          </div>
        ) : recomendacion ? (
          <p className={cx("text-sm leading-relaxed text-slate-800 transition-opacity", (actualizando || desactualizada) && "opacity-50")}>
            {recomendacion}
          </p>
        ) : (
          <p className="text-sm text-slate-500">
            {evaluacion.estado === "procesando"
              ? "Cuando terminemos de analizar sus documentos le diremos qué hacer."
              : "Suba sus documentos y responda las preguntas: aquí verá qué debe hacer."}
          </p>
        )}
      </div>

      {evaluacion.siguiente_paso && (
        <div className="flex gap-3 rounded-2xl border border-slate-200 p-3.5">
          <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-xl", completo ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600")}>
            {completo ? <ArrowRight className="h-4 w-4" /> : <Lightbulb className="h-4 w-4" />}
          </span>
          <div className="text-sm">
            <p className="font-bold text-slate-900">Siguiente paso</p>
            <p className="mt-0.5 text-slate-600">{evaluacion.siguiente_paso}</p>
          </div>
        </div>
      )}

      {evaluacion.nota && (
        <p className="flex gap-2 text-xs leading-relaxed text-slate-500">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" />
          {evaluacion.nota}
        </p>
      )}
    </div>
  );
}
