"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { ESTADO_DOCUMENTO } from "./estilos";
import type { Vista } from "./tipos";

const INTERVALO_MS = 2500;

/** Carga un expediente y lo consulta cada 2,5 s mientras haya documentos en proceso. */
export function useExpediente(id: string | undefined) {
  const [vista, setVista] = useState<Vista | null>(null);
  const [error, setError] = useState<string | null>(null);
  const montado = useRef(true);

  const cargar = useCallback(async () => {
    if (!id) return null;
    try {
      const v = await api.obtener(id);
      if (montado.current) {
        setVista(v);
        setError(null);
      }
      return v;
    } catch (e) {
      if (montado.current) setError(e instanceof Error ? e.message : String(e));
      return null;
    }
  }, [id]);

  useEffect(() => {
    montado.current = true;
    cargar();
    return () => {
      montado.current = false;
    };
  }, [cargar]);

  const enProceso = !!vista?.documentos.some((d) => ESTADO_DOCUMENTO[d.estado]?.enProceso);

  useEffect(() => {
    if (!enProceso) return;
    const t = setInterval(cargar, INTERVALO_MS);
    return () => clearInterval(t);
  }, [enProceso, cargar]);

  return { vista, setVista, error, cargar, enProceso };
}
