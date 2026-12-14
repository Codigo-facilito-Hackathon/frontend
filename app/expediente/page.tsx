"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Copy, FolderOpen, MessageCircleQuestion } from "lucide-react";
import { AccionFinal } from "@/components/AccionFinal";
import { Checklist, BarraProgreso } from "@/components/Checklist";
import { CargaDocumentos } from "@/components/CargaDocumentos";
import { InsigniaExpediente } from "@/components/Insignias";
import { Preguntas } from "@/components/Preguntas";
import { Recomendacion } from "@/components/Recomendacion";
import { Seccion } from "@/components/Seccion";
import { api } from "@/lib/api";
import { COLOR_CATEGORIA, iconoCategoria } from "@/lib/estilos";
import { cx } from "@/lib/formato";
import { recordarExpediente } from "@/lib/local";
import { useExpediente } from "@/lib/useExpediente";
import type { ValorRespuesta, Vista } from "@/lib/tipos";

/** Huella del expediente: si cambia, la recomendación guardada ya no corresponde. */
function huella(v: Vista) {
  return JSON.stringify([
    v.expediente.respuestas,
    v.documentos.map((d) => [d.docId, d.estado, d.actualizado]),
  ]);
}

function PaginaExpediente() {
  const id = useSearchParams().get("id") ?? undefined;
  const { vista, setVista, error, cargar } = useExpediente(id);

  // El ciudadano no tiene cuenta: se recuerda el expediente en este navegador para retomarlo
  const idCargado = vista?.expediente.expedienteId;
  const nombreTramite = vista?.tramite.nombre;
  const categoriaTramite = vista?.tramite.categoria;
  useEffect(() => {
    if (idCargado && nombreTramite && categoriaTramite)
      recordarExpediente({ id: idCargado, tramite: nombreTramite, categoria: categoriaTramite });
  }, [idCargado, nombreTramite, categoriaTramite]);
  const [evaluando, setEvaluando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const huellaEvaluada = useRef<string | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const evaluar = useCallback(async () => {
    if (!id) return;
    setEvaluando(true);
    try {
      const v = await api.evaluar(id);
      huellaEvaluada.current = huella(v);
      setVista(v);
    } catch (e) {
      setErrorAccion(e instanceof Error ? e.message : String(e));
    } finally {
      setEvaluando(false);
    }
  }, [id, setVista]);

  // Pide una recomendación nueva cuando el expediente cambia y ya no hay nada en proceso (con espera de 1,5 s)
  useEffect(() => {
    if (!vista || vista.evaluacion.estado === "procesando") return;
    const actual = huella(vista);
    if (huellaEvaluada.current === null) {
      // Primera carga: si la recomendación guardada es posterior a todos los cambios, se reutiliza
      const ultima = vista.expediente.ultimaEvaluacion?.fecha ?? "";
      const cambios = [vista.expediente.creado, ...vista.documentos.map((d) => d.actualizado ?? "")];
      if (ultima && cambios.every((c) => c <= ultima)) {
        huellaEvaluada.current = actual;
        return;
      }
    }
    if (actual === huellaEvaluada.current) return;
    if (vista.documentos.length === 0 && Object.keys(vista.expediente.respuestas).length === 0) return;
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(evaluar, 1500);
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, [vista, evaluar]);

  async function responder(pregunta: string, valor: ValorRespuesta) {
    if (!vista || !id) return;
    // Actualización optimista
    setVista({ ...vista, expediente: { ...vista.expediente, respuestas: { ...vista.expediente.respuestas, [pregunta]: valor } } });
    try {
      setVista(await api.actualizarRespuestas(id, { [pregunta]: valor }));
    } catch (e) {
      setErrorAccion(e instanceof Error ? e.message : String(e));
      cargar();
    }
  }

  const pendientes = useMemo(
    () => vista?.evaluacion.requisitos.flatMap((r) => r.preguntas_pendientes ?? []) ?? [],
    [vista],
  );

  if (error && !vista) {
    return (
      <div className="tarjeta mx-auto mt-10 max-w-lg p-8 text-center">
        <p className="font-semibold text-slate-900">No pudimos abrir este expediente</p>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Link href="/" className="boton-primario mt-6">Iniciar un trámite</Link>
      </div>
    );
  }

  if (!vista) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="esqueleto h-24" />
          <div className="esqueleto h-72" />
        </div>
        <div className="esqueleto h-[480px] lg:col-span-5" />
      </div>
    );
  }

  const { expediente, tramite, documentos, evaluacion } = vista;
  const Icono = iconoCategoria(tramite.categoria);
  const sinResponder = tramite.preguntas.filter((p) => expediente.respuestas[p.id] === undefined).length;
  const recomendacion = expediente.ultimaEvaluacion?.recomendacion;
  const desactualizada = huellaEvaluada.current !== null && huellaEvaluada.current !== huella(vista);

  return (
    <div className="space-y-6">
      {/* Encabezado del expediente */}
      <div className="animate-aparecer">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> Nuevo trámite
        </Link>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className={cx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg", COLOR_CATEGORIA[tramite.categoria] ?? "from-indigo-500 to-sky-500")}>
              <Icono className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{tramite.nombre}</h1>
              {expediente.descripcion && <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">“{expediente.descripcion}”</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <InsigniaExpediente estado={evaluacion.estado} etiqueta={evaluacion.etiqueta} grande />
            <button
              type="button"
              className="boton-secundario px-3 py-2"
              title="Copiar enlace para continuar después"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                setCopiado(true);
                setTimeout(() => setCopiado(false), 1800);
              }}
            >
              {copiado ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span className="hidden sm:inline">{copiado ? "Copiado" : "Guardar enlace"}</span>
            </button>
          </div>
        </div>
      </div>

      {errorAccion && (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {errorAccion}{" "}
          <button className="font-semibold underline" onClick={() => setErrorAccion(null)}>Cerrar</button>
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {tramite.preguntas.length > 0 && (
            <Seccion
              numero={1}
              titulo="Unas preguntas sobre su caso"
              subtitulo={sinResponder > 0 ? "Así sabremos exactamente qué documentos aplican para usted." : "¡Listo! Puede cambiar sus respuestas cuando quiera."}
            >
              <Preguntas preguntas={tramite.preguntas} respuestas={expediente.respuestas} pendientes={pendientes} alCambiar={responder} />
            </Seccion>
          )}
          <Seccion numero={tramite.preguntas.length > 0 ? 2 : 1} titulo="Sus documentos" subtitulo="Súbalos todos juntos; los revisamos en segundos.">
            <CargaDocumentos expedienteId={expediente.expedienteId} documentos={documentos} evaluacion={evaluacion} alCambiar={cargar} />
          </Seccion>
        </div>

        <aside className="tarjeta animate-aparecer p-5 [animation-delay:100ms] sm:p-7 lg:sticky lg:top-24 lg:col-span-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
              <FolderOpen className="h-5 w-5 text-indigo-600" /> Su expediente
            </h2>
            <InsigniaExpediente estado={evaluacion.estado} etiqueta={evaluacion.etiqueta} />
          </div>
          <BarraProgreso evaluacion={evaluacion} />
          <div className="mt-4">
            <AccionFinal expedienteId={expediente.expedienteId} tramiteId={tramite.id} evaluacion={evaluacion} />
          </div>
          <div className="my-5 h-px bg-slate-100" />
          <Checklist evaluacion={evaluacion} />
          {pendientes.length > 0 && (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-violet-50 p-2.5 text-xs font-medium text-violet-700">
              <MessageCircleQuestion className="h-4 w-4 shrink-0" />
              Responda las preguntas marcadas para confirmar los requisitos “por confirmar”.
            </p>
          )}
          <div className="my-5 h-px bg-slate-100" />
          <Recomendacion
            evaluacion={evaluacion}
            recomendacion={recomendacion}
            actualizando={evaluando}
            desactualizada={desactualizada}
            alActualizar={evaluar}
          />
        </aside>
      </div>
    </div>
  );
}

// Sitio estático (Amplify): el id viaja como /expediente?id=...
export default function Pagina() {
  return (
    <Suspense fallback={null}>
      <PaginaExpediente />
    </Suspense>
  );
}
