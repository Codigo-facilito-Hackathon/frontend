import type { Pregunta, ValorRespuesta } from "./tipos";

/** "numero_documento_paciente" -> "Número documento paciente" (con tildes comunes) */
const TILDES: Record<string, string> = {
  numero: "número", codigo: "código", institucion: "institución", expedicion: "expedición", emision: "emisión",
  afiliacion: "afiliación", academico: "académico", remision: "remisión",
  diagnostico: "diagnóstico", condicion: "condición", ano: "año", atencion: "atención", examen: "examen",
  lectivo: "lectivo", titulo: "título", razon: "razón", solicitud: "solicitud", regimen: "régimen", matricula: "matrícula", max: "máx.", dias: "días", eps: "EPS", nuip: "NUIP", cups: "CUPS",
};

export function nombreCampo(nombre: string): string {
  const texto = nombre.split("_").map((p) => TILDES[p] ?? p).join(" ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function textoOpcion(valor: string): string {
  if (valor === "si") return "Sí";
  if (valor === "no") return "No";
  if (valor === "no_se") return "No sé";
  return nombreCampo(valor);
}

export function textoRespuesta(pregunta: Pregunta | undefined, valor: ValorRespuesta | null | undefined): string {
  if (valor === null || valor === undefined || valor === "") return "—";
  if (pregunta?.tipo === "si_no" || pregunta?.tipo === "opcion") return textoOpcion(String(valor));
  if (pregunta?.id.includes("edad")) return `${valor} años`;
  return String(valor);
}

export function tiempoRelativo(iso?: string | null): string {
  if (!iso) return "";
  const segundos = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
  const tramos: [Intl.RelativeTimeFormatUnit, number][] = [["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unidad, s] of tramos) {
    if (Math.abs(segundos) >= s) return rtf.format(Math.round(segundos / s), unidad);
  }
  return "hace un momento";
}

export function fechaCorta(iso?: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

export function cx(...clases: (string | false | null | undefined)[]): string {
  return clases.filter(Boolean).join(" ");
}
