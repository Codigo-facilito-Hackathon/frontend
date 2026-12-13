import type {
  CargaS3, Categoria, ExpedienteResumen, Identificacion, TipoDocumento, TramiteResumen, ValorRespuesta, Vista,
} from "./tipos";

import { AUTH_ACTIVA, obtenerToken } from "./auth";

const BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

export const TIPOS_PERMITIDOS = ["application/pdf", "image/jpeg", "image/png", "image/tiff"];
export const MAX_BYTES = 10 * 1024 * 1024;

async function pedir<T>(ruta: string, metodo = "GET", cuerpo?: unknown): Promise<T> {
  if (!BASE) throw new Error("Falta NEXT_PUBLIC_API_URL en frontend/.env.local");
  const headers: Record<string, string> = {};
  if (cuerpo !== undefined) headers["Content-Type"] = "application/json";
  const token = await obtenerToken();
  if (token) headers["Authorization"] = token; // ID token de Cognito (lo valida API Gateway)
  const r = await fetch(BASE + ruta, {
    method: metodo,
    headers,
    body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    cache: "no-store",
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && AUTH_ACTIVA && typeof window !== "undefined") {
      window.location.href = `/login?siguiente=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      throw new Error("Su sesión expiró. Inicie sesión de nuevo.");
    }
    if (r.status === 429) throw new Error("Demasiadas solicitudes seguidas. Espere un momento e intente de nuevo.");
    throw new Error((datos as { error?: string }).error || `Error ${r.status}`);
  }
  return datos as T;
}

export const api = {
  tramites: (categoria?: string) =>
    pedir<{ categorias: Categoria[]; tramites: TramiteResumen[] }>(`/tramites${categoria ? `?categoria=${categoria}` : ""}`),
  tiposDocumento: () => pedir<{ tipos: TipoDocumento[] }>("/tipos-documento"),
  identificar: (texto: string, categoria?: string) =>
    pedir<Identificacion>("/tramites/identificar", "POST", { texto, categoria }),

  crearExpediente: (tramiteId: string, descripcion: string, respuestas: Record<string, ValorRespuesta>) =>
    pedir<Vista>("/expedientes", "POST", { tramiteId, descripcion, respuestas }),
  listarExpedientes: (categoria?: string | null) =>
    pedir<{ expedientes: ExpedienteResumen[] }>(`/expedientes${categoria ? `?categoria=${categoria}` : ""}`),
  obtener: (id: string) => pedir<Vista>(`/expedientes/${id}`),
  actualizarRespuestas: (id: string, respuestas: Record<string, ValorRespuesta>) =>
    pedir<Vista>(`/expedientes/${id}`, "PUT", { respuestas }),
  evaluar: (id: string) => pedir<Vista>(`/expedientes/${id}/evaluar`, "POST"),

  crearDocumento: (id: string, nombreArchivo: string, tipoContenido: string) =>
    pedir<{ docId: string; carga: CargaS3 }>(`/expedientes/${id}/documentos`, "POST", { nombreArchivo, tipoContenido }),
  corregirDocumento: (id: string, docId: string, cambios: { tipo_documento?: string; campos?: Record<string, string | null> }) =>
    pedir<Vista>(`/expedientes/${id}/documentos/${docId}`, "PUT", cambios),
  eliminarDocumento: (id: string, docId: string) => pedir<Vista>(`/expedientes/${id}/documentos/${docId}`, "DELETE"),
  verArchivo: (id: string, docId: string) => pedir<{ url: string }>(`/expedientes/${id}/documentos/${docId}/archivo`),
};

/** Sube un archivo directo a S3 con la URL prefirmada, informando el progreso (0–100). */
export function subirArchivo(carga: CargaS3, archivo: File, alAvanzar: (porcentaje: number) => void): Promise<void> {
  return new Promise((resolver, rechazar) => {
    const form = new FormData();
    Object.entries(carga.fields).forEach(([k, v]) => form.append(k, v));
    form.append("file", archivo); // el archivo siempre al final
    const xhr = new XMLHttpRequest();
    xhr.open("POST", carga.url);
    xhr.upload.onprogress = (e) => e.lengthComputable && alAvanzar(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolver() : rechazar(new Error(`S3 respondió ${xhr.status}`)));
    xhr.onerror = () => rechazar(new Error("No se pudo subir el archivo (¿CORS del bucket?)"));
    xhr.send(form);
  });
}

export function validarArchivo(archivo: File): string | null {
  if (!TIPOS_PERMITIDOS.includes(archivo.type)) return "Formato no admitido: use PDF, JPG, PNG o TIFF";
  if (archivo.size > MAX_BYTES) return "El archivo supera los 10 MB";
  if (archivo.size === 0) return "El archivo está vacío";
  return null;
}
