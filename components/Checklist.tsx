"use client";

import { useState } from "react";
import { ChevronDown, Clock, FileText, Link2Off, ShieldCheck, XCircle } from "lucide-react";
import { ESTILO_REQUISITO } from "@/lib/estilos";
import { cx } from "@/lib/formato";
import type { Evaluacion, Requisito } from "@/lib/tipos";

const COLOR_NOMBRE: Record<Requisito["estado"], string> = {
  recibido: "text-emerald-700",
  pendiente: "text-rose-700",
  por_corregir: "text-amber-800",
  opcional: "text-slate-700",
  por_confirmar: "text-violet-700",
  no_aplica: "text-slate-500",
};

function Fila({ r, indice }: { r: Requisito; indice: number }) {
  const [abierta, setAbierta] = useState(r.estado === "por_corregir");
  const { icono: Icono, color } = ESTILO_REQUISITO[r.estado];
  const tieneDetalle = r.problemas.length > 0 || r.observaciones.length > 0;
  const atenuada = r.estado === "no_aplica";

  return (
    <li className="animate-aparecer" style={{ animationDelay: `${indice * 40}ms` }}>
      <button
        type="button"
        onClick={() => tieneDetalle && setAbierta(!abierta)}
        className={cx(
          "group flex w-full items-start gap-3 rounded-2xl px-3 py-2.5 text-left transition",
          tieneDetalle ? "hover:bg-slate-50" : "cursor-default",
          atenuada && "opacity-60",
        )}
      >
        <Icono className={cx("mt-0.5 h-5 w-5 shrink-0 transition-transform", color, r.estado === "recibido" && "group-hover:scale-110")} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className={cx("font-semibold leading-snug", COLOR_NOMBRE[r.estado])}>
              {r.nombre}
              {r.nivel === "recomendado" && r.estado !== "recibido" && (
                <span className="ml-2 text-xs font-medium text-slate-400">opcional</span>
              )}
            </p>
            <span className={cx("shrink-0 text-xs font-bold", color)}>{r.etiqueta}</span>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{r.detalle}</p>
          {r.documento && (
            <span className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              <FileText className="h-3 w-3 shrink-0" />
              <span className="truncate">{r.documento.nombreArchivo}</span>
            </span>
          )}
          {r.tipo === "dato" && r.valor !== null && r.valor !== "" && (
            <span className="mt-1.5 inline-flex items-center rounded-lg bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {String(r.valor)}
            </span>
          )}
        </div>
        {tieneDetalle && (
          <ChevronDown className={cx("mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform", abierta && "rotate-180")} />
        )}
      </button>
      {abierta && tieneDetalle && (
        <div className="animate-aparecer mb-2 ml-11 mr-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs">
          {r.problemas.map((p) => (
            <p key={p} className="flex gap-2 text-rose-700">
              <XCircle className="mt-px h-3.5 w-3.5 shrink-0" />
              {p}
            </p>
          ))}
          {r.observaciones.map((o) => (
            <p key={o} className="flex gap-2 text-amber-700">
              <span className="mt-px shrink-0">⚠</span>
              {o}
            </p>
          ))}
        </div>
      )}
    </li>
  );
}

export function Checklist({ evaluacion }: { evaluacion: Evaluacion }) {
  const [verNoAplica, setVerNoAplica] = useState(false);
  const visibles = evaluacion.requisitos.filter((r) => verNoAplica || r.estado !== "no_aplica" || r.documento);
  const ocultos = evaluacion.requisitos.length - evaluacion.requisitos.filter((r) => r.estado !== "no_aplica" || r.documento).length;
  const inconsistencias = evaluacion.coincidencias.filter((c) => c.estado === "no_cumple");
  const verificadas = evaluacion.coincidencias.filter((c) => c.estado === "cumple");

  return (
    <div className="space-y-3">
      <ul className="-mx-3 space-y-0.5">
        {visibles.map((r, i) => (
          <Fila key={r.id} r={r} indice={i} />
        ))}
        {evaluacion.pasos_externos.map((p) => (
          <li key={p.nombre} className="flex items-start gap-3 px-0 py-2.5 opacity-80">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
            <div className="flex-1">
              <div className="flex justify-between gap-3">
                <p className="font-semibold text-slate-600">{p.nombre}</p>
                <span className="text-xs font-bold text-slate-400">{p.etiqueta}</span>
              </div>
              <p className="text-xs text-slate-500">{p.detalle}</p>
            </div>
          </li>
        ))}
      </ul>

      {ocultos > 0 && (
        <button type="button" onClick={() => setVerNoAplica(!verNoAplica)} className="text-xs font-semibold text-slate-400 hover:text-slate-600">
          {verNoAplica ? "Ocultar" : "Ver"} {ocultos} requisito{ocultos > 1 ? "s" : ""} que no aplica{ocultos > 1 ? "n" : ""} a su caso
        </button>
      )}

      {inconsistencias.map((c) => (
        <div key={c.descripcion} className="animate-aparecer rounded-2xl border border-rose-200 bg-rose-50/70 p-3 text-sm">
          <p className="flex items-center gap-2 font-semibold text-rose-800">
            <Link2Off className="h-4 w-4" /> Los datos no coinciden entre documentos
          </p>
          <p className="mt-1 text-xs text-rose-700">{c.descripcion}:</p>
          <ul className="mt-1.5 space-y-0.5 text-xs text-rose-800">
            {c.valores.map((v) => (
              <li key={v.requisito}>
                <span className="font-semibold">{v.requisito}:</span> {v.valor}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {verificadas.length > 0 && inconsistencias.length === 0 && (
        <p className="flex items-center gap-2 text-xs font-medium text-emerald-700">
          <ShieldCheck className="h-4 w-4" /> Datos verificados entre documentos
        </p>
      )}

      {evaluacion.documentos_sin_requisito.map((d) => (
        <p key={d.docId} className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
          <span className="font-semibold">{d.nombreArchivo}</span>: {d.mensaje}
          {d.tipo_documento !== "desconocido" && ` (detectado: ${d.nombre_documento})`}
        </p>
      ))}
      {evaluacion.documentos_con_error.map((d) => (
        <p key={d.docId} className="rounded-xl bg-rose-50 p-2.5 text-xs text-rose-700">
          <span className="font-semibold">{d.nombreArchivo}</span>: no se pudo leer. Súbalo de nuevo con mejor calidad.
        </p>
      ))}
    </div>
  );
}

export function BarraProgreso({ evaluacion }: { evaluacion: Evaluacion }) {
  const requeridos = evaluacion.requisitos.filter((r) => r.aplica !== false && r.nivel === "obligatorio");
  const listos = requeridos.filter((r) => r.estado === "recibido").length;
  const total = requeridos.length || 1;
  const porcentaje = Math.round((listos / total) * 100);
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-xs">
        <span className="font-semibold text-slate-600">
          {listos} de {requeridos.length} requisitos obligatorios listos
        </span>
        <span className="font-bold text-slate-900">{porcentaje}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={cx(
            "h-full rounded-full transition-all duration-700 ease-out",
            porcentaje === 100 ? "bg-gradient-to-r from-emerald-500 to-teal-400" : "bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400",
          )}
          style={{ width: `${Math.max(porcentaje, 3)}%` }}
        />
      </div>
    </div>
  );
}
