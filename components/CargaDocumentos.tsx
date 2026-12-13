"use client";

import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileText, Loader2, Trash2, UploadCloud } from "lucide-react";
import { api, subirArchivo, validarArchivo } from "@/lib/api";
import { ESTADO_DOCUMENTO } from "@/lib/estilos";
import { cx } from "@/lib/formato";
import type { Documento, Evaluacion } from "@/lib/tipos";

interface SubidaLocal {
  id: string;
  nombre: string;
  progreso: number;
  error?: string;
}

interface Props {
  expedienteId: string;
  documentos: Documento[];
  evaluacion: Evaluacion;
  alCambiar: () => void | Promise<unknown>;
}

const PASOS_PROCESO = ["PENDIENTE_CARGA", "EXTRAYENDO", "ANALIZANDO", "ANALIZADO"];

export function CargaDocumentos({ expedienteId, documentos, evaluacion, alCambiar }: Props) {
  const [subidas, setSubidas] = useState<SubidaLocal[]>([]);
  const [arrastrando, setArrastrando] = useState(false);
  const [eliminando, setEliminando] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);

  // ¿A qué requisito quedó asignado cada documento?
  const asignacion = new Map<string, string>();
  evaluacion.requisitos.forEach((r) => r.documento && asignacion.set(r.documento.docId, r.nombre));
  const sobrantes = new Set(evaluacion.documentos_sin_requisito.map((d) => d.docId));

  const actualizar = (id: string, cambios: Partial<SubidaLocal>) =>
    setSubidas((lista) => lista.map((s) => (s.id === id ? { ...s, ...cambios } : s)));

  async function subirUno(archivo: File) {
    const id = `${archivo.name}-${Date.now()}-${Math.random()}`;
    setSubidas((lista) => [...lista, { id, nombre: archivo.name, progreso: 0 }]);
    const invalido = validarArchivo(archivo);
    if (invalido) return actualizar(id, { error: invalido });

    let docId: string | null = null;
    try {
      const r = await api.crearDocumento(expedienteId, archivo.name, archivo.type);
      docId = r.docId;
      await subirArchivo(r.carga, archivo, (p) => actualizar(id, { progreso: p }));
      setSubidas((lista) => lista.filter((s) => s.id !== id));
      await alCambiar();
    } catch (e) {
      actualizar(id, { error: e instanceof Error ? e.message : "Error al subir" });
      if (docId) await api.eliminarDocumento(expedienteId, docId).catch(() => undefined);
    }
  }

  function recibir(archivos: FileList | null) {
    if (!archivos?.length) return;
    Array.from(archivos).forEach(subirUno);
  }

  async function eliminar(docId: string) {
    setEliminando(docId);
    try {
      await api.eliminarDocumento(expedienteId, docId);
      await alCambiar();
    } finally {
      setEliminando(null);
    }
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastrando(false);
          recibir(e.dataTransfer.files);
        }}
        className={cx(
          "group relative flex w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-3xl border-2 border-dashed px-6 py-10 text-center transition",
          arrastrando ? "scale-[1.01] border-indigo-500 bg-indigo-50" : "border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-indigo-50/40",
        )}
      >
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-indigo-600 shadow-md shadow-indigo-500/10 transition group-hover:-translate-y-1">
          <UploadCloud className="h-7 w-7" />
        </span>
        <span>
          <span className="block text-sm font-bold text-slate-800">Arrastre aquí todos sus documentos</span>
          <span className="mt-1 block text-xs text-slate-500">
            o <span className="font-semibold text-indigo-600">haga clic para elegirlos</span> · PDF, JPG, PNG o TIFF · máx. 10 MB
          </span>
        </span>
        <span className="text-xs text-slate-400">No importa el orden: Docuvia identifica cada documento por usted.</span>
        <input
          ref={entrada}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff"
          className="hidden"
          onChange={(e) => {
            recibir(e.target.files);
            e.target.value = "";
          }}
        />
      </button>

      {(subidas.length > 0 || documentos.length > 0) && (
        <ul className="space-y-2">
          {subidas.map((s) => (
            <li key={s.id} className="animate-aparecer flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
              <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", s.error ? "bg-rose-50 text-rose-600" : "bg-indigo-50 text-indigo-600")}>
                {s.error ? <AlertCircle className="h-5 w-5" /> : <Loader2 className="h-5 w-5 animate-spin" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">{s.nombre}</p>
                {s.error ? (
                  <p className="text-xs text-rose-600">{s.error}</p>
                ) : (
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${s.progreso}%` }} />
                  </div>
                )}
              </div>
              {s.error && (
                <button type="button" onClick={() => setSubidas((l) => l.filter((x) => x.id !== s.id))} className="text-xs font-semibold text-slate-400 hover:text-slate-600">
                  Quitar
                </button>
              )}
            </li>
          ))}

          {documentos.map((d) => {
            const info = ESTADO_DOCUMENTO[d.estado];
            const paso = PASOS_PROCESO.indexOf(d.estado);
            const requisito = asignacion.get(d.docId);
            return (
              <li key={d.docId} className="animate-aparecer flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
                <span
                  className={cx(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
                    d.estado === "ERROR" ? "bg-rose-50 text-rose-600" : info.enProceso ? "bg-sky-50 text-sky-600" : "bg-emerald-50 text-emerald-600",
                  )}
                >
                  {d.estado === "ERROR" ? <AlertCircle className="h-5 w-5" /> : info.enProceso ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileText className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{d.nombreArchivo}</p>
                  {info.enProceso ? (
                    <div className="mt-1 flex items-center gap-2">
                      <div className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <span key={i} className={cx("h-1.5 w-6 rounded-full transition-colors", i < paso ? "bg-sky-500" : i === paso ? "animate-pulse bg-sky-300" : "bg-slate-200")} />
                        ))}
                      </div>
                      <span className="text-xs text-sky-700">{info.texto}</span>
                    </div>
                  ) : d.estado === "ERROR" ? (
                    <p className="text-xs text-rose-600">{info.texto}. Súbalo de nuevo con mejor calidad.</p>
                  ) : (
                    <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      <span className="font-medium text-slate-700">{d.resultado?.nombre_documento}</span>
                      {requisito && <span>→ {requisito}</span>}
                      {sobrantes.has(d.docId) && <span className="text-amber-600">· no se necesita para este trámite</span>}
                    </p>
                  )}
                </div>
                {!info.enProceso && (
                  <button
                    type="button"
                    title="Quitar documento"
                    onClick={() => eliminar(d.docId)}
                    disabled={eliminando === d.docId}
                    className="rounded-lg p-2 text-slate-300 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    {eliminando === d.docId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
