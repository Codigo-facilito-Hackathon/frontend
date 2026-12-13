"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, CheckCircle2, ClipboardList, FileSearch, Loader2, MessageSquareText, RotateCcw, Sparkles, UploadCloud,
} from "lucide-react";
import { api } from "@/lib/api";
import { COLOR_CATEGORIA, iconoCategoria } from "@/lib/estilos";
import { cx, textoRespuesta } from "@/lib/formato";
import type { Identificacion, TramiteResumen } from "@/lib/tipos";

const EJEMPLOS = [
  "Quiero matricular a mi hijo de 8 años en un colegio nuevo",
  "Necesito una orden médica para que me hagan unos exámenes",
  "Tengo una orden para una resonancia y la EPS me la tiene que autorizar",
  "Necesito un certificado de notas de la universidad",
];

const PASOS = [
  { icono: MessageSquareText, titulo: "Cuéntenos qué necesita", texto: "En sus palabras, como se lo diría a una persona." },
  { icono: UploadCloud, titulo: "Suba sus documentos", texto: "Todos juntos: Docuvia reconoce cada uno." },
  { icono: ClipboardList, titulo: "Sepa qué le falta", texto: "Qué tiene, qué le falta y qué debe corregir." },
];

export default function Inicio() {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [creando, setCreando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Identificacion | null>(null);
  const [catalogo, setCatalogo] = useState<TramiteResumen[]>([]);
  const [verCatalogo, setVerCatalogo] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    api.tramites().then((r) => setCatalogo(r.tramites)).catch(() => undefined);
  }, []);

  async function identificar() {
    if (!texto.trim() || cargando) return;
    setCargando(true);
    setError(null);
    setResultado(null);
    setVerCatalogo(false);
    try {
      const r = await api.identificar(texto.trim());
      setResultado(r);
      if (!r.tramite_id) setVerCatalogo(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCargando(false);
    }
  }

  async function comenzar(tramiteId: string) {
    setCreando(tramiteId);
    setError(null);
    try {
      const respuestas = resultado?.tramite_id === tramiteId ? resultado.respuestas : {};
      const vista = await api.crearExpediente(tramiteId, texto.trim(), respuestas);
      router.push(`/expediente/${vista.expediente.expedienteId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setCreando(null);
    }
  }

  function reiniciar() {
    setResultado(null);
    setVerCatalogo(false);
    setTexto("");
    setTimeout(() => area.current?.focus(), 50);
  }

  const tramite = resultado?.tramite;
  const necesitara = resultado?.evaluacion?.requisitos.filter((r) => r.estado !== "no_aplica") ?? [];

  return (
    <div className="mx-auto max-w-4xl">
      {/* Hero */}
      <section className="animate-aparecer pt-6 text-center sm:pt-12">
        <span className="insignia bg-white/80 text-indigo-700 ring-indigo-200 shadow-sm">
          <Sparkles className="h-3.5 w-3.5" /> Asistente de trámites con IA
        </span>
        <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-6xl">
          ¿Qué trámite necesita <span className="texto-degradado whitespace-nowrap">hacer hoy?</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          Cuéntenos en sus palabras. Docuvia le dice qué documentos presentar, cuáles ya tiene, cuáles le faltan y qué
          debe corregir.
        </p>
      </section>

      {/* Caja de texto */}
      {!resultado?.tramite_id && (
        <section className="animate-aparecer mt-10 [animation-delay:120ms]">
          <div className="tarjeta p-2 transition focus-within:ring-4 focus-within:ring-indigo-100">
            <textarea
              ref={area}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  identificar();
                }
              }}
              rows={3}
              placeholder="Ej.: Quiero matricular a mi hijo de 8 años; viene de otro colegio."
              className="w-full resize-none rounded-2xl bg-transparent px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-lg"
            />
            <div className="flex items-center justify-between gap-3 px-2 pb-1">
              <p className="hidden text-xs text-slate-400 sm:block">Enter para continuar · Shift + Enter para nueva línea</p>
              <button type="button" onClick={identificar} disabled={!texto.trim() || cargando} className="boton-primario ml-auto">
                {cargando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {cargando ? "Analizando su solicitud…" : "Continuar"}
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {EJEMPLOS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => {
                  setTexto(e);
                  area.current?.focus();
                }}
                className="rounded-full border border-slate-200 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:text-indigo-700 hover:shadow-sm"
              >
                {e}
              </button>
            ))}
          </div>
        </section>
      )}

      {error && (
        <p className="animate-aparecer mx-auto mt-6 max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>
      )}

      {/* Trámite identificado */}
      {tramite && resultado && (
        <section className="animate-aparecer mt-10">
          <div className="tarjeta overflow-hidden">
            <div className={cx("h-1.5 bg-gradient-to-r", COLOR_CATEGORIA[tramite.categoria] ?? "from-indigo-500 to-sky-500")} />
            <div className="p-6 sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                {(() => {
                  const Icono = iconoCategoria(tramite.categoria);
                  return (
                    <span className={cx("grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg", COLOR_CATEGORIA[tramite.categoria] ?? "from-indigo-500 to-sky-500")}>
                      <Icono className="h-7 w-7" />
                    </span>
                  );
                })()}
                <div className="flex-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Identificamos su trámite</p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">{tramite.nombre}</h2>
                  {resultado.explicacion && <p className="mt-2 text-slate-600">{resultado.explicacion}</p>}
                  {Object.keys(resultado.respuestas).length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {Object.entries(resultado.respuestas).map(([k, v]) => {
                        const p = tramite.preguntas.find((x) => x.id === k);
                        return (
                          <span key={k} className="insignia bg-slate-50 text-slate-600 ring-slate-200">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                            {p?.texto.replace(/^¿|\?$/g, "")}: <b>{textoRespuesta(p, v)}</b>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-7 rounded-2xl bg-slate-50/80 p-5">
                <p className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                  <FileSearch className="h-4 w-4 text-indigo-600" /> Esto es lo que probablemente va a necesitar
                </p>
                <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {necesitara.map((r) => (
                    <li key={r.id} className="flex items-start gap-2 text-sm">
                      <span className={cx("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", r.nivel === "obligatorio" && r.aplica ? "bg-indigo-500" : "bg-slate-300")} />
                      <span className="text-slate-700">
                        {r.nombre}
                        {(r.estado === "por_confirmar" || r.nivel === "recomendado") && (
                          <span className="ml-1 text-xs text-slate-400">({r.estado === "por_confirmar" ? "según su caso" : "opcional"})</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-2">
                  <button type="button" onClick={() => setVerCatalogo(!verCatalogo)} className="boton-secundario">
                    No es este trámite
                  </button>
                  <button type="button" onClick={reiniciar} className="boton-secundario" title="Empezar de nuevo">
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
                <button type="button" onClick={() => comenzar(tramite.id)} disabled={!!creando} className="boton-primario">
                  {creando === tramite.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Comenzar mi trámite <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {resultado && !resultado.tramite_id && (
        <p className="animate-aparecer mx-auto mt-8 max-w-2xl text-center text-slate-600">
          {resultado.explicacion || "No encontramos un trámite que corresponda."} Elija uno de los disponibles:
        </p>
      )}

      {/* Catálogo */}
      {(verCatalogo || !resultado) && catalogo.length > 0 && (
        <section className={cx("animate-aparecer", resultado ? "mt-8" : "mt-16")}>
          {!resultado && <p className="mb-4 text-center text-sm font-semibold text-slate-400">O elija directamente su trámite</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {catalogo.map((t, i) => {
              const Icono = iconoCategoria(t.categoria);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => comenzar(t.id)}
                  disabled={!!creando}
                  style={{ animationDelay: `${i * 60}ms` }}
                  className="tarjeta animate-aparecer group flex items-start gap-4 p-5 text-left transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-500/10 disabled:opacity-60"
                >
                  <span className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md", COLOR_CATEGORIA[t.categoria] ?? "from-indigo-500 to-sky-500")}>
                    {creando === t.id ? <Loader2 className="h-5 w-5 animate-spin" /> : <Icono className="h-5 w-5" />}
                  </span>
                  <span className="flex-1">
                    <span className="flex items-center justify-between font-bold text-slate-900">
                      {t.nombre}
                      <ArrowRight className="h-4 w-4 -translate-x-1 text-slate-300 opacity-0 transition group-hover:translate-x-0 group-hover:text-indigo-500 group-hover:opacity-100" />
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-slate-500">{t.descripcion}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Cómo funciona */}
      {!resultado && (
        <section className="animate-aparecer mt-16 grid gap-4 [animation-delay:240ms] sm:grid-cols-3">
          {PASOS.map(({ icono: Icono, titulo, texto: t }, i) => (
            <div key={titulo} className="relative rounded-3xl border border-slate-100 bg-white/60 p-5">
              <span className="absolute right-5 top-4 text-4xl font-black text-slate-100">{i + 1}</span>
              <Icono className="h-6 w-6 text-indigo-600" />
              <p className="mt-3 font-bold text-slate-900">{titulo}</p>
              <p className="mt-1 text-sm text-slate-500">{t}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
