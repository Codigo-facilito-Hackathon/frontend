"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cx, textoOpcion } from "@/lib/formato";
import type { Pregunta, ValorRespuesta } from "@/lib/tipos";

interface Props {
  preguntas: Pregunta[];
  respuestas: Record<string, ValorRespuesta>;
  pendientes?: string[]; // preguntas que bloquean requisitos ("por confirmar")
  alCambiar: (id: string, valor: ValorRespuesta) => void;
}

function CampoTexto({ pregunta, valor, alCambiar }: { pregunta: Pregunta; valor?: ValorRespuesta; alCambiar: Props["alCambiar"] }) {
  const [texto, setTexto] = useState(valor !== undefined ? String(valor) : "");
  useEffect(() => setTexto(valor !== undefined ? String(valor) : ""), [valor]);
  const guardar = () => {
    const limpio = texto.trim();
    if (limpio && limpio !== String(valor ?? "")) alCambiar(pregunta.id, pregunta.tipo === "numero" ? Number(limpio) : limpio);
  };
  return (
    <input
      className={cx("campo", pregunta.tipo === "numero" && "max-w-[140px]")}
      type={pregunta.tipo === "numero" ? "number" : "text"}
      inputMode={pregunta.tipo === "numero" ? "numeric" : undefined}
      min={pregunta.min}
      max={pregunta.max}
      value={texto}
      placeholder={pregunta.tipo === "numero" ? "Ej. 8" : "Escriba su respuesta"}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={guardar}
      onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
    />
  );
}

export function Preguntas({ preguntas, respuestas, pendientes = [], alCambiar }: Props) {
  return (
    <div className="space-y-5">
      {preguntas.map((p, i) => {
        const valor = respuestas[p.id];
        const respondida = valor !== undefined && valor !== "";
        const opciones = p.tipo === "si_no" ? ["si", "no"] : p.opciones ?? [];
        const bloquea = pendientes.includes(p.id);
        return (
          <div key={p.id} className="animate-aparecer" style={{ animationDelay: `${i * 50}ms` }}>
            <label className="mb-2 flex items-start gap-2.5 text-sm font-semibold text-slate-800">
              <span
                className={cx(
                  "mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold transition",
                  respondida ? "bg-emerald-500 text-white" : bloquea ? "bg-violet-100 text-violet-700 ring-2 ring-violet-300" : "bg-slate-100 text-slate-500",
                )}
              >
                {respondida ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
              </span>
              <span>
                {p.texto}
                {bloquea && <span className="ml-2 text-xs font-medium text-violet-600">define un requisito</span>}
              </span>
            </label>
            <div className="pl-7">
              {p.tipo === "si_no" || p.tipo === "opcion" ? (
                <div className="flex flex-wrap gap-2">
                  {opciones.map((o) => {
                    const activa = String(valor) === o;
                    return (
                      <button
                        key={o}
                        type="button"
                        onClick={() => !activa && alCambiar(p.id, o)}
                        className={cx(
                          "rounded-xl border px-4 py-2 text-sm font-semibold transition active:scale-95",
                          activa
                            ? "border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                            : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700",
                        )}
                      >
                        {textoOpcion(o)}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <CampoTexto pregunta={p} valor={valor} alCambiar={alCambiar} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
