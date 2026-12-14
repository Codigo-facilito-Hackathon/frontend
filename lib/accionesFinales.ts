// Acción final de cada trámite, cuando el expediente está completo.
// HOY ES UNA SIMULACIÓN: "enviarAccionFinal" no llama a ningún servicio.
// Para hacerlo real, reemplacen su cuerpo por una llamada a la API (p. ej. POST /expedientes/{id}/cita).

export type TipoAccion = "cita" | "correo";

export interface AccionFinal {
  tipo: TipoAccion;
  boton: string;            // texto del botón
  titulo: string;           // título del modal
  descripcion: string;      // texto bajo el título del modal
  exitoTitulo: string;      // título del mensaje final
  exitoMensaje: string;     // mensaje final
  hecho: string;            // texto del botón cuando ya se hizo
}

const CITA: AccionFinal = {
  tipo: "cita",
  boton: "Elija el día y la cita disponible",
  titulo: "Programe su cita",
  descripcion: "Elija el día y la hora que mejor le queden. Le enviaremos los detalles a su correo.",
  exitoTitulo: "¡Su cita ha sido programada!",
  exitoMensaje: "Los detalles llegarán al correo ingresado.",
  hecho: "Cita programada",
};

export const ACCIONES_FINALES: Record<string, AccionFinal> = {
  valoracion_medica: CITA,
  autorizacion_servicio_medico: CITA,
  matricula_escolar: {
    tipo: "correo",
    boton: "Finalizar mi matrícula",
    titulo: "Finalice su matrícula",
    descripcion: "Escriba el correo donde quiere recibir la información de la matrícula.",
    exitoTitulo: "¡Matrícula enviada!",
    exitoMensaje: "La información de la matrícula llegará a su correo.",
    hecho: "Matrícula enviada",
  },
  solicitud_certificado_estudios: {
    tipo: "correo",
    boton: "Solicitar mi certificado",
    titulo: "Solicite su certificado",
    descripcion: "Escriba el correo donde quiere recibir el certificado.",
    exitoTitulo: "¡Solicitud recibida!",
    exitoMensaje: "Su certificado será enviado a su correo en las próximas 48 horas.",
    hecho: "Certificado solicitado",
  },
};

export interface DatosAccion {
  correo: string;
  fecha?: string; // AAAA-MM-DD (solo citas)
  hora?: string;  // "08:30" (solo citas)
}

export interface ResultadoAccion extends DatosAccion {
  confirmacion: string;
  creado: string;
}

/** SIMULACIÓN: espera un momento y devuelve un número de confirmación. */
export async function enviarAccionFinal(expedienteId: string, datos: DatosAccion): Promise<ResultadoAccion> {
  await new Promise((r) => setTimeout(r, 1200));
  const confirmacion = `DV-${expedienteId.slice(0, 4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
  return { ...datos, confirmacion, creado: new Date().toISOString() };
}

/** Horarios simulados: según el día, algunos aparecen ocupados (siempre los mismos para ese día). */
export function horariosDelDia(fecha: string): { hora: string; libre: boolean }[] {
  const semilla = fecha.split("-").reduce((a, n) => a * 31 + Number(n), 7);
  const horas = ["07:00", "07:30", "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "14:00", "14:30", "15:00", "15:30", "16:00"];
  return horas.map((hora, i) => ({ hora, libre: ((semilla >> i) + i * 7) % 3 !== 0 }));
}

/** Próximos días hábiles (lunes a sábado), a partir de mañana. */
export function proximosDias(cantidad = 12): Date[] {
  const dias: Date[] = [];
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  while (dias.length < cantidad) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) dias.push(new Date(d));
  }
  return dias;
}
