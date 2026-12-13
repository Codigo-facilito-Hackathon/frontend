"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle, ArrowLeft, CheckCircle2, ExternalLink, Eye, FileText, Loader2, Pencil, RefreshCw, Save, Sparkles, XCircle,
} from "lucide-react";
import { BarraProgreso, Checklist } from "@/components/Checklist";
import { InsigniaExpediente } from "@/components/Insignias";
import { api } from "@/lib/api";
import { ESTADO_DOCUMENTO } from "@/lib/estilos";
import { cx, fechaCorta, nombreCampo, textoRespuesta } from "@/lib/formato";
import { useExpediente } from "@/lib/useExpediente";
import type { Documento, TipoDocumento, Vista } from "@/lib/tipos";

const COLOR_CONFIANZA = { alta: "text-emerald-600", media: "text-amber-600", baja: "text-rose-600" } as const;

function TarjetaDocumento({
  expedienteId, documento, tipos, requisito, alGuardar,
}: {
  expedienteId: string;
  documento: Documento;
  tipos: TipoDocumento[];
  requisito?: string;
  alGuardar: (v: Vista) => void;
}) {
  const res = documento.resultado;
  const [valores, setValores] = useState<Record<string, string>>({});
  const [tipo, setTipo] = useState(res?.tipo_documento ?? "");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setValores({});
    setTipo(res?.tipo_documento ?? "");
  }, [res]);

  const info = ESTADO_DOCUMENTO[documento.estado];
  const cambioTipo = !!res && tipo !== res.tipo_documento;
  const camposEditados = Object.entries(valores).filter(([n, v]) => (res?.campos.find((c) => c.nombre === n)?.valor ?? "") !== v);
  const hayCambios = cambioTipo || camposEditados.length > 0;
  // Si cambia el tipo, se muestran los campos del nuevo tipo
  const campos = cambioTipo
    ? (tipos.find((t) => t.id === tipo)?.campos ?? []).map((c) => ({
        nombre: c.nombre, obligatorio: c.obligatorio, valor: res?.campos.find((x) => x.nombre === c.nombre)?.valor ?? null,
        evidencia: null, confianza: null, revisar: false, motivos_revision: [] as string[], corregido: false, presente: false,
      }))
    : res?.campos ?? [];

  async function verOriginal() {
    const ventana = window.open("about:blank", "_blank");
    try {
      const { url } = await api.verArchivo(expedienteId, documento.docId);
      if (ventana) ventana.location.href = url;
    } catch (e) {
      ventana?.close();
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function guardar() {
    setGuardando(true);
    setError(null);
    try {
      const campos = Object.fromEntries(camposEditados.map(([n, v]) => [n, v.trim() || null]));
      const vista = await api.corregirDocumento(expedienteId, documento.docId, {
        ...(cambioTipo ? { tipo_documento: tipo } : {}),
        ...(Object.keys(campos).length ? { campos } : {}),
      });
      alGuardar(vista);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="tarjeta animate-aparecer overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:px-6">
        <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", res?.requiere_revision ? "bg-amber-50 text-amber-600" : "bg-indigo-50 text-indigo-600")}>
          <FileText className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{documento.nombreArchivo}</p>
          <p className="text-xs text-slate-500">
            {res ? (
              <>
                Confianza de clasificación:{" "}
                <b className={COLOR_CONFIANZA[res.confianza_tipo]}>{res.confianza_tipo}</b>
                {requisito && <> · Cubre: <b className="text-slate-700">{requisito}</b></>}
              </>
            ) : (
              info.texto
            )}
          </p>
        </div>
        {res && (
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="campo max-w-[260px] py-2 text-xs font-semibold">
            {tipos.length === 0 && <option value={res.tipo_documento}>{res.nombre_documento}</option>}
            {tipos.map((t) => (
              <option key={t.id} value={t.id}>{t.nombre}</option>
            ))}
          </select>
        )}
        <button type="button" onClick={verOriginal} className="boton-secundario px-3 py-2 text-xs">
          <Eye className="h-4 w-4" /> Ver original
        </button>
      </div>

      {documento.estado === "ERROR" && <p className="p-6 text-sm text-rose-600">{documento.error || "No se pudo procesar"}</p>}
      {info.enProceso && (
        <p className="flex items-center gap-2 p-6 text-sm text-sky-700">
          <Loader2 className="h-4 w-4 animate-spin" /> {info.texto}
        </p>
      )}

      {res && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <th className="px-6 py-3">Campo</th>
                  <th className="px-3 py-3">Valor extraído</th>
                  <th className="hidden px-3 py-3 lg:table-cell">Evidencia en el documento</th>
                  <th className="px-6 py-3 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campos.map((c) => {
                  const valor = valores[c.nombre] ?? c.valor ?? "";
                  const editado = valores[c.nombre] !== undefined && valores[c.nombre] !== (c.valor ?? "");
                  return (
                    <tr key={c.nombre} className={cx(c.revisar && "bg-amber-50/40", !c.presente && c.obligatorio && !cambioTipo && "bg-rose-50/40")}>
                      <td className="px-6 py-2.5 align-top">
                        <p className="font-medium text-slate-800">{nombreCampo(c.nombre)}</p>
                        {c.obligatorio && <p className="text-[11px] text-slate-400">obligatorio</p>}
                      </td>
                      <td className="px-3 py-2 align-top">
                        <div className="relative">
                          <input
                            value={valor}
                            onChange={(e) => setValores({ ...valores, [c.nombre]: e.target.value })}
                            placeholder="No encontrado"
                            className={cx("campo py-1.5 pr-8", editado && "border-indigo-400 bg-indigo-50/50")}
                          />
                          {editado && <Pencil className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-indigo-500" />}
                        </div>
                        {c.revisar && (
                          <p className="mt-1 text-[11px] text-amber-700">{c.motivos_revision.join(" · ")}</p>
                        )}
                      </td>
                      <td className="hidden max-w-[220px] px-3 py-2.5 align-top text-xs italic text-slate-500 lg:table-cell">
                        {c.evidencia ? `“${c.evidencia}”` : "—"}
                      </td>
                      <td className="px-6 py-2.5 text-right align-top">
                        {c.corregido ? (
                          <span className="insignia bg-indigo-50 text-indigo-700 ring-indigo-600/20">Corregido</span>
                        ) : !c.presente ? (
                          <span className={cx("insignia", c.obligatorio ? "bg-rose-50 text-rose-700 ring-rose-600/20" : "bg-slate-50 text-slate-500 ring-slate-400/20")}>
                            {c.obligatorio ? "Falta" : "No aparece"}
                          </span>
                        ) : c.revisar ? (
                          <span className="insignia bg-amber-50 text-amber-800 ring-amber-600/25">Revisar</span>
                        ) : (
                          <span className={cx("text-xs font-bold", c.confianza ? COLOR_CONFIANZA[c.confianza] : "text-slate-400")}>
                            {c.confianza ? `Confianza ${c.confianza}` : "—"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {res.validaciones.length > 0 && !cambioTipo && (
            <div className="flex flex-wrap gap-2 border-t border-slate-100 px-6 py-3">
              {res.validaciones.map((v) => (
                <span
                  key={v.nombre}
                  title={v.detalle}
                  className={cx(
                    "insignia font-medium",
                    v.estado === "cumple" ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                      : v.estado === "no_cumple" ? "bg-rose-50 text-rose-700 ring-rose-600/20"
                      : "bg-slate-50 text-slate-600 ring-slate-400/20",
                  )}
                >
                  {v.estado === "cumple" ? <CheckCircle2 className="h-3.5 w-3.5" /> : v.estado === "no_cumple" ? <XCircle className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                  {nombreCampo(v.nombre)}
                </span>
              ))}
            </div>
          )}

          {(hayCambios || error) && (
            <div className="flex items-center justify-between gap-3 border-t border-indigo-100 bg-indigo-50/60 px-6 py-3">
              <p className="text-xs text-indigo-800">
                {error ? <span className="text-rose-600">{error}</span> : `${camposEditados.length} campo(s) editado(s)${cambioTipo ? " · tipo de documento cambiado" : ""}`}
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => { setValores({}); setTipo(res.tipo_documento); setError(null); }} className="boton-secundario px-3 py-2 text-xs">
                  Descartar
                </button>
                <button type="button" onClick={guardar} disabled={guardando || !hayCambios} className="boton-primario px-4 py-2 text-xs">
                  {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Guardar corrección
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function DetalleRevisor() {
  const id = useSearchParams().get("id") ?? undefined;
  const { vista, setVista, error } = useExpediente(id);
  const [tipos, setTipos] = useState<TipoDocumento[]>([]);
  const [evaluando, setEvaluando] = useState(false);

  useEffect(() => {
    api.tiposDocumento().then((r) => setTipos(r.tipos)).catch(() => undefined);
  }, []);

  async function reevaluar() {
    if (!id) return;
    setEvaluando(true);
    try {
      setVista(await api.evaluar(id));
    } finally {
      setEvaluando(false);
    }
  }

  if (error && !vista) return <p className="tarjeta mx-auto mt-10 max-w-lg p-8 text-center text-slate-600">{error}</p>;
  if (!vista) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="esqueleto h-96 lg:col-span-8" />
        <div className="esqueleto h-96 lg:col-span-4" />
      </div>
    );
  }

  const { expediente, tramite, documentos, evaluacion } = vista;
  const cubre = new Map<string, string>();
  evaluacion.requisitos.forEach((r) => r.documento && cubre.set(r.documento.docId, r.nombre));

  return (
    <div className="space-y-6">
      <div className="animate-aparecer">
        <Link href="/revisor" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> Todos los expedientes
        </Link>
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs text-slate-400">{expediente.expedienteId}</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">{tramite.nombre}</h1>
            <p className="mt-1 text-sm text-slate-500">
              Creado {fechaCorta(expediente.creado)}
              {expediente.descripcion && <> · “{expediente.descripcion}”</>}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <InsigniaExpediente estado={evaluacion.estado} etiqueta={evaluacion.etiqueta} grande />
            <Link href={`/expediente?id=${expediente.expedienteId}`} className="boton-secundario">
              <ExternalLink className="h-4 w-4" /> Vista del ciudadano
            </Link>
            <button type="button" onClick={reevaluar} disabled={evaluando} className="boton-primario">
              <RefreshCw className={cx("h-4 w-4", evaluando && "animate-spin")} /> Re-evaluar
            </button>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            Documentos ({documentos.length}) · datos extraídos por la IA
          </h2>
          {documentos.length === 0 && <p className="tarjeta p-8 text-center text-sm text-slate-500">La persona todavía no ha subido documentos.</p>}
          {documentos.map((d) => (
            <TarjetaDocumento
              key={d.docId}
              expedienteId={expediente.expedienteId}
              documento={d}
              tipos={tipos}
              requisito={cubre.get(d.docId)}
              alGuardar={setVista}
            />
          ))}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <div className="tarjeta p-5">
            <h3 className="mb-4 font-bold text-slate-900">Requisitos del trámite</h3>
            <BarraProgreso evaluacion={evaluacion} />
            <div className="my-4 h-px bg-slate-100" />
            <Checklist evaluacion={evaluacion} />
          </div>

          <div className="tarjeta p-5">
            <h3 className="mb-3 font-bold text-slate-900">Respuestas de la persona</h3>
            <dl className="space-y-2 text-sm">
              {tramite.preguntas.map((p) => (
                <div key={p.id} className="flex justify-between gap-4">
                  <dt className="text-slate-500">{p.texto.replace(/^¿|\?$/g, "")}</dt>
                  <dd className="shrink-0 text-right font-semibold text-slate-800">{textoRespuesta(p, expediente.respuestas[p.id])}</dd>
                </div>
              ))}
            </dl>
          </div>

          {expediente.ultimaEvaluacion?.recomendacion && (
            <div className="tarjeta bg-gradient-to-br from-indigo-50/80 to-sky-50/80 p-5">
              <p className="mb-2 flex items-center gap-2 text-sm font-bold text-indigo-900">
                <Sparkles className="h-4 w-4" /> Recomendación enviada
              </p>
              <p className="text-sm leading-relaxed text-slate-700">{expediente.ultimaEvaluacion.recomendacion}</p>
              <p className="mt-2 text-xs text-slate-400">{fechaCorta(expediente.ultimaEvaluacion.fecha)}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

// Sitio estático (Amplify): el id viaja como /revisor/detalle?id=...
export default function Pagina() {
  return (
    <Suspense fallback={null}>
      <DetalleRevisor />
    </Suspense>
  );
}
