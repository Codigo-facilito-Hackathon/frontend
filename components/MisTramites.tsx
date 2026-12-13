"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { InsigniaExpediente } from "@/components/Insignias";
import { api } from "@/lib/api";
import { COLOR_CATEGORIA, iconoCategoria } from "@/lib/estilos";
import { cx, tiempoRelativo } from "@/lib/formato";
import { misExpedientes, olvidarExpediente, type ExpedienteRecordado } from "@/lib/local";
import type { Evaluacion } from "@/lib/tipos";

type Fila = ExpedienteRecordado & { evaluacion?: Evaluacion };

/** Trámites iniciados en ESTE navegador (el ciudadano no tiene cuenta), para retomarlos. */
export function MisTramites() {
  const [lista, setLista] = useState<Fila[]>([]);

  useEffect(() => {
    const recordados = misExpedientes().slice(0, 4);
    setLista(recordados);
    // Estado actual de cada uno; los que ya no existen (se borran a los 7 días) se olvidan
    Promise.all(
      recordados.map((e) =>
        api.obtener(e.id).then(
          (v) => ({ ...e, evaluacion: v.evaluacion }),
          (err: Error) => {
            if (/no encontrado/i.test(err.message)) olvidarExpediente(e.id);
            return /no encontrado/i.test(err.message) ? null : e;
          },
        ),
      ),
    ).then((filas) => setLista(filas.filter((f): f is Fila => f !== null)));
  }, []);

  if (lista.length === 0) return null;
  return (
    <section className="animate-aparecer mt-12">
      <p className="mb-3 text-sm font-semibold text-slate-400">Continúe donde quedó</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {lista.map((e) => {
          const Icono = iconoCategoria(e.categoria);
          return (
            <Link
              key={e.id}
              href={`/expediente?id=${e.id}`}
              className="tarjeta group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-indigo-200"
            >
              <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white", COLOR_CATEGORIA[e.categoria] ?? "from-slate-400 to-slate-500")}>
                <Icono className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-slate-900">{e.tramite}</span>
                <span className="block text-xs text-slate-400">Iniciado {tiempoRelativo(e.fecha)}</span>
              </span>
              {e.evaluacion && <InsigniaExpediente estado={e.evaluacion.estado} etiqueta={e.evaluacion.etiqueta} />}
              <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
