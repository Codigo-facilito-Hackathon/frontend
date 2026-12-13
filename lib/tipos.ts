// Tipos que reflejan las respuestas del backend (backend/src/api.py y tramites.py)

export type EstadoRequisito = "recibido" | "pendiente" | "por_corregir" | "opcional" | "por_confirmar" | "no_aplica";
export type EstadoExpediente = "procesando" | "incompleto" | "por_corregir" | "completo";
export type EstadoDocumento = "PENDIENTE_CARGA" | "EXTRAYENDO" | "ANALIZANDO" | "ANALIZADO" | "ERROR";
export type Confianza = "alta" | "media" | "baja";
export type ValorRespuesta = string | number;

export interface Pregunta {
  id: string;
  texto: string;
  tipo: "si_no" | "opcion" | "numero" | "texto";
  opciones?: string[];
  min?: number;
  max?: number;
}

export interface Categoria {
  id: string;
  nombre: string;
  descripcion: string;
  tramites: number;
}

export interface TramiteResumen {
  id: string;
  nombre: string;
  categoria: string;
  descripcion: string;
}

export interface Tramite extends TramiteResumen {
  nota?: string | null;
  preguntas: Pregunta[];
  requisitos: { id: string; nombre: string; detalle: string; tipo: "documento" | "dato"; nivel: string }[];
}

export interface Campo {
  nombre: string;
  obligatorio: boolean;
  tipo: string;
  presente: boolean;
  valor: string | null;
  evidencia: string | null;
  confianza: Confianza | null;
  revisar: boolean;
  motivos_revision: string[];
  corregido?: boolean;
}

export interface Validacion {
  nombre: string;
  estado: "cumple" | "no_cumple" | "no_verificable" | "no_implementada";
  detalle: string;
  mensaje: string | null;
}

export interface ResultadoDocumento {
  tipo_documento: string;
  nombre_documento: string;
  categoria: string | null;
  confianza_tipo: Confianza;
  campos: Campo[];
  faltantes: string[];
  validaciones: Validacion[];
  recomendaciones: string[];
  requiere_revision: boolean;
}

export interface Documento {
  docId: string;
  nombreArchivo: string;
  estado: EstadoDocumento;
  error?: string | null;
  resultado?: ResultadoDocumento | null;
  creado?: string;
  actualizado?: string;
}

export interface Requisito {
  id: string;
  nombre: string;
  detalle: string;
  tipo: "documento" | "dato";
  nivel: "obligatorio" | "recomendado" | "no_requerido";
  aplica: boolean | null;
  estado: EstadoRequisito;
  etiqueta: string;
  documento: { docId: string; nombreArchivo: string; tipo_documento: string; nombre_documento: string } | null;
  valor: ValorRespuesta | null;
  problemas: string[];
  observaciones: string[];
  preguntas_pendientes?: string[];
}

export interface Evaluacion {
  tramite_id: string;
  tramite: string;
  estado: EstadoExpediente;
  etiqueta: string;
  requisitos: Requisito[];
  pasos_externos: { nombre: string; detalle: string; estado: string; etiqueta: string }[];
  coincidencias: { descripcion: string; estado: "cumple" | "no_cumple"; valores: { requisito: string; valor: string }[] }[];
  documentos_sin_requisito: { docId: string; nombreArchivo: string; tipo_documento: string; nombre_documento: string; mensaje: string }[];
  documentos_con_error: { docId: string; nombreArchivo: string; error: string | null }[];
  documentos_en_proceso: number;
  acciones: string[];
  siguiente_paso: string | null;
  nota: string | null;
  resumen: Partial<Record<EstadoRequisito, number>>;
  recomendacion?: string;
}

export interface UltimaEvaluacion {
  fecha: string;
  estado: EstadoExpediente;
  etiqueta: string;
  recomendacion: string;
}

export interface Expediente {
  expedienteId: string;
  tramiteId: string;
  descripcion: string;
  respuestas: Record<string, ValorRespuesta>;
  creado: string;
  actualizado: string;
  ultimaEvaluacion?: UltimaEvaluacion;
}

export interface Vista {
  expediente: Expediente;
  tramite: Tramite;
  documentos: Documento[];
  evaluacion: Evaluacion;
}

export interface Identificacion {
  tramite_id: string | null;
  confianza: Confianza | null;
  explicacion: string | null;
  respuestas: Record<string, ValorRespuesta>;
  tramite?: Tramite;
  evaluacion?: Evaluacion;
  tramites_disponibles?: TramiteResumen[];
}

export interface ExpedienteResumen {
  expedienteId: string;
  tramiteId: string;
  tramite: string | null;
  categoria: string | null;
  descripcion: string | null;
  creado: string | null;
  actualizado: string | null;
  estado: EstadoExpediente | null;
}

export interface TipoDocumento {
  id: string;
  nombre: string;
  categoria: string;
  campos: { nombre: string; obligatorio: boolean; tipo: string }[];
}

export interface CargaS3 {
  url: string;
  fields: Record<string, string>;
}
