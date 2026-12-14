"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight, CalendarCheck2, CalendarDays, CheckCircle2, Clock, Lock, Loader2, Mail, PartyPopper, Send,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import {
  ACCIONES_FINALES, enviarAccionFinal, horariosDelDia, proximosDias, type ResultadoAccion,
} from "@/lib/accionesFinales";
import { cx } from "@/lib/formato";
import type { Evaluacion } from "@/lib/tipos";

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clave = (id: string) => `docuvia.accionFinal.${id}`;

function aISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function fechaLarga(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  const texto = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" }).format(new Date(a, m - 1, d, 12));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function horaLegible(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, "0")} ${h >= 12 ? "p. m." : "a. m."}`;
}

export function AccionFinal({ expedienteId, tramiteId, evaluacion }: { expedienteId: string; tramiteId: string; evaluacion: Evaluacion }) {
  const accion = ACCIONES_FINALES[tramiteId];
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState<"formulario" | "exito">("formulario");
  const [correo, setCorreo] = useState("");
  const [fecha, setFecha] = useState<string | null>(null);
  const [hora, setHora] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoAccion | null>(null);

  // Lo ya confirmado se recuerda en este navegador (simulación)
  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem(clave(expedienteId));
      if (guardado) setResultado(JSON.parse(guardado));
    } catch {
      /* sin almacenamiento */
    }
  }, [expedienteId]);

  if (!accion) return null;

  // console.log("estado o evaluacion", evaluacion);
  // ! esta es una simulacion siempre debe de ser completo:
  const completo = evaluacion.estado === "completo" || evaluacion.estado === "por_corregir";
  const esCita = accion.tipo === "cita";
  const dias = esCita ? proximosDias() : [];
  const horarios = fecha ? horariosDelDia(fecha) : [];
  const puedeEnviar = CORREO_VALIDO.test(correo.trim()) && (!esCita || (fecha && hora));

  function abrir() {
    setPaso("formulario");
    setAbierto(true);
  }

  async function confirmar() {
    if (!puedeEnviar) return;
    setEnviando(true);
    try {
      const r = await enviarAccionFinal(expedienteId, { correo: correo.trim(), fecha: fecha ?? undefined, hora: hora ?? undefined });
      setResultado(r);
      try {
        window.localStorage.setItem(clave(expedienteId), JSON.stringify(r));
      } catch {
        /* sin almacenamiento */
      }
      setPaso("exito");
    } finally {
      setEnviando(false);
    }
  }

  // ---------------------------------------------------------------- tarjeta en la página
  let tarjeta: React.ReactNode;
  if (resultado) {
    tarjeta = (
      <div className="animate-aparecer rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
        <p className="flex items-center gap-2 font-bold text-emerald-800">
          <CalendarCheck2 className="h-5 w-5" /> {accion.hecho}
        </p>
        {resultado.fecha && resultado.hora && (
          <p className="mt-1.5 text-sm text-emerald-900">
            {fechaLarga(resultado.fecha)} · {horaLegible(resultado.hora)}
          </p>
        )}
        <p className="mt-1 text-xs text-emerald-700">
          Confirmación <b>{resultado.confirmacion}</b> · enviada a {resultado.correo}
        </p>
        <button type="button" onClick={abrir} className="mt-2 text-xs font-semibold text-emerald-700 underline-offset-2 hover:underline">
          {esCita ? "Cambiar la cita" : "Enviar a otro correo"}
        </button>
      </div>
    );
  } else if (completo) {
    tarjeta = (
      <button
        type="button"
        onClick={abrir}
        className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 p-[2px] shadow-lg shadow-emerald-500/25 transition hover:shadow-emerald-500/40"
      >
        <span className="flex items-center gap-3 rounded-[14px] bg-white/0 px-4 py-3.5 text-left text-white">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/20">
            {esCita ? <CalendarDays className="h-5 w-5" /> : <Send className="h-5 w-5" />}
          </span>
          <span className="flex-1">
            <span className="block text-xs font-semibold uppercase tracking-wide text-white/80">¡Su expediente está completo!</span>
            <span className="block font-bold">{accion.boton}</span>
          </span>
          <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
        </span>
      </button>
    );
  } else {
    tarjeta = (
      <div className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-3.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400">
          <Lock className="h-4 w-4" />
        </span>
        <span className="text-sm">
          <span className="block font-semibold text-slate-500">{accion.boton}</span>
          <span className="block text-xs text-slate-400">Se habilita cuando todos los requisitos estén en verde.</span>
        </span>
      </div>
    );
  }

  // ---------------------------------------------------------------- modal
  return (
    <>
      {tarjeta}
      <Modal abierto={abierto} alCerrar={() => !enviando && setAbierto(false)} ancho={esCita ? "lg" : "sm"}>
        {paso === "formulario" ? (
          <div className="p-6 sm:p-8">
            <span className={cx("grid h-12 w-12 place-items-center rounded-2xl text-white shadow-lg", esCita ? "bg-gradient-to-br from-teal-500 to-sky-500 shadow-sky-500/25" : "bg-gradient-to-br from-indigo-500 to-violet-500 shadow-indigo-500/25")}>
              {esCita ? <CalendarDays className="h-6 w-6" /> : <Mail className="h-6 w-6" />}
            </span>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">{accion.titulo}</h2>
            <p className="mt-1 text-sm text-slate-500">{accion.descripcion}</p>

            {esCita && (
              <>
                <p className="mb-2 mt-6 text-sm font-bold text-slate-800">1. Elija el día</p>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
                  {dias.map((d) => {
                    const iso = aISO(d);
                    const activo = fecha === iso;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => {
                          setFecha(iso);
                          setHora(null);
                        }}
                        className={cx(
                          "flex w-16 shrink-0 flex-col items-center rounded-2xl border py-2.5 transition active:scale-95",
                          activo ? "border-sky-500 bg-sky-500 text-white shadow-md shadow-sky-500/30" : "border-slate-200 bg-white text-slate-700 hover:border-sky-300",
                        )}
                      >
                        <span className={cx("text-[11px] font-semibold uppercase", activo ? "text-white/80" : "text-slate-400")}>
                          {new Intl.DateTimeFormat("es-CO", { weekday: "short" }).format(d).replace(".", "")}
                        </span>
                        <span className="text-xl font-extrabold">{d.getDate()}</span>
                        <span className={cx("text-[11px]", activo ? "text-white/80" : "text-slate-400")}>
                          {new Intl.DateTimeFormat("es-CO", { month: "short" }).format(d).replace(".", "")}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="mb-2 mt-5 text-sm font-bold text-slate-800">2. Elija la hora</p>
                {!fecha ? (
                  <p className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-400">Primero elija un día para ver los horarios disponibles.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {horarios.map((h) => (
                      <button
                        key={h.hora}
                        type="button"
                        disabled={!h.libre}
                        onClick={() => setHora(h.hora)}
                        className={cx(
                          "whitespace-nowrap rounded-xl border px-1 py-2 text-sm font-semibold transition active:scale-95",
                          !h.libre && "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through",
                          h.libre && hora === h.hora && "border-sky-500 bg-sky-500 text-white shadow-md shadow-sky-500/30",
                          h.libre && hora !== h.hora && "border-slate-200 bg-white text-slate-700 hover:border-sky-300",
                        )}
                      >
                        {horaLegible(h.hora)}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            <label className="mt-6 block">
              <span className="mb-2 block text-sm font-bold text-slate-800">{esCita ? "3. Su correo" : "Su correo"}</span>
              <span className="relative block">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && confirmar()}
                  placeholder="usted@correo.com"
                  autoComplete="email"
                  className="campo py-3 pl-10"
                />
              </span>
              {correo && !CORREO_VALIDO.test(correo.trim()) && <span className="mt-1 block text-xs text-rose-600">Revise el correo.</span>}
            </label>

            {esCita && fecha && hora && (
              <p className="animate-aparecer mt-5 flex items-center gap-2 rounded-2xl bg-sky-50 p-3 text-sm text-sky-900">
                <Clock className="h-4 w-4 shrink-0" />
                <span>
                  {fechaLarga(fecha)} a las <b>{horaLegible(hora)}</b>
                </span>
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setAbierto(false)} disabled={enviando} className="boton-secundario">Cancelar</button>
              <button type="button" onClick={confirmar} disabled={!puedeEnviar || enviando} className="boton-primario">
                {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {enviando ? "Confirmando…" : "Aceptar"}
              </button>
            </div>
            {/* <p className="mt-4 text-center text-[11px] text-slate-400">Demostración: no se agenda una cita ni se envía un correo real.</p> */}
          </div>
        ) : (
          resultado && (
            <div className="p-8 text-center sm:p-10">
              <span className="relative mx-auto grid h-20 w-20 place-items-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/30" />
                <span className="relative grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-xl shadow-emerald-500/30">
                  {esCita ? <CalendarCheck2 className="h-9 w-9" /> : <PartyPopper className="h-9 w-9" />}
                </span>
              </span>
              <h2 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">{accion.exitoTitulo}</h2>
              <p className="mx-auto mt-2 max-w-sm text-slate-600">
                {accion.exitoMensaje}
                <br />
                <b className="text-slate-900">{resultado.correo}</b>
              </p>
              {resultado.fecha && resultado.hora && (
                <div className="mx-auto mt-5 flex max-w-xs items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left">
                  <CalendarDays className="h-8 w-8 shrink-0 text-sky-500" />
                  <span className="text-sm">
                    <span className="block font-bold text-slate-900">{fechaLarga(resultado.fecha)}</span>
                    <span className="text-slate-500">{horaLegible(resultado.hora)}</span>
                  </span>
                </div>
              )}
              <p className="mt-4 text-xs text-slate-400">
                Número de confirmación: <b className="font-mono text-slate-600">{resultado.confirmacion}</b>
              </p>
              <button type="button" onClick={() => setAbierto(false)} className="boton-primario mt-7 w-full sm:w-auto">
                Entendido
              </button>
            </div>
          )
        )}
      </Modal>
    </>
  );
}
