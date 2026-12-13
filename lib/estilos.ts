import {
  AlertCircle, AlertTriangle, CheckCircle2, Circle, GraduationCap, HeartPulse, HelpCircle, Loader2, MinusCircle,
  FileText, type LucideIcon,
} from "lucide-react";
import type { EstadoDocumento, EstadoExpediente, EstadoRequisito } from "./tipos";

interface Estilo {
  icono: LucideIcon;
  color: string;    // texto e icono
  insignia: string; // fondo + texto + borde de la insignia
}

export const ESTILO_REQUISITO: Record<EstadoRequisito, Estilo> = {
  recibido: { icono: CheckCircle2, color: "text-emerald-600", insignia: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  pendiente: { icono: AlertCircle, color: "text-rose-600", insignia: "bg-rose-50 text-rose-700 ring-rose-600/20" },
  por_corregir: { icono: AlertTriangle, color: "text-amber-600", insignia: "bg-amber-50 text-amber-800 ring-amber-600/25" },
  opcional: { icono: Circle, color: "text-slate-400", insignia: "bg-slate-50 text-slate-600 ring-slate-500/20" },
  por_confirmar: { icono: HelpCircle, color: "text-violet-600", insignia: "bg-violet-50 text-violet-700 ring-violet-600/20" },
  no_aplica: { icono: MinusCircle, color: "text-slate-300", insignia: "bg-slate-50 text-slate-500 ring-slate-400/20" },
};

export const ESTILO_EXPEDIENTE: Record<EstadoExpediente | "sin_evaluar", Estilo> = {
  procesando: { icono: Loader2, color: "text-sky-600", insignia: "bg-sky-50 text-sky-700 ring-sky-600/20" },
  incompleto: { icono: AlertCircle, color: "text-orange-600", insignia: "bg-orange-50 text-orange-700 ring-orange-600/20" },
  por_corregir: { icono: AlertTriangle, color: "text-rose-600", insignia: "bg-rose-50 text-rose-700 ring-rose-600/20" },
  completo: { icono: CheckCircle2, color: "text-emerald-600", insignia: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  sin_evaluar: { icono: Circle, color: "text-slate-400", insignia: "bg-slate-50 text-slate-600 ring-slate-500/20" },
};

export const ETIQUETA_EXPEDIENTE: Record<EstadoExpediente | "sin_evaluar", string> = {
  procesando: "Analizando",
  incompleto: "Pendiente",
  por_corregir: "Requiere correcciones",
  completo: "Completo",
  sin_evaluar: "Sin evaluar",
};

export const ESTADO_DOCUMENTO: Record<EstadoDocumento, { texto: string; enProceso: boolean }> = {
  PENDIENTE_CARGA: { texto: "Subiendo…", enProceso: true },
  EXTRAYENDO: { texto: "Leyendo el documento…", enProceso: true },
  ANALIZANDO: { texto: "Analizando con IA…", enProceso: true },
  ANALIZADO: { texto: "Analizado", enProceso: false },
  ERROR: { texto: "No se pudo leer", enProceso: false },
};

export function iconoCategoria(categoria?: string | null): LucideIcon {
  if (categoria === "educacion") return GraduationCap;
  if (categoria === "salud") return HeartPulse;
  return FileText;
}

export const COLOR_CATEGORIA: Record<string, string> = {
  educacion: "from-indigo-500 to-violet-500",
  salud: "from-teal-500 to-sky-500",
};
