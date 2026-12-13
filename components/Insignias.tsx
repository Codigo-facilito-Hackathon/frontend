import { ESTILO_EXPEDIENTE, ESTILO_REQUISITO, ETIQUETA_EXPEDIENTE } from "@/lib/estilos";
import { cx } from "@/lib/formato";
import type { EstadoExpediente, EstadoRequisito } from "@/lib/tipos";

export function InsigniaExpediente({ estado, etiqueta, grande }: { estado: EstadoExpediente | null; etiqueta?: string; grande?: boolean }) {
  const clave = estado ?? "sin_evaluar";
  const { icono: Icono, insignia } = ESTILO_EXPEDIENTE[clave];
  return (
    <span className={cx("insignia", insignia, grande && "px-3 py-1.5 text-sm")}>
      <Icono className={cx("h-3.5 w-3.5", clave === "procesando" && "animate-spin")} />
      {etiqueta || ETIQUETA_EXPEDIENTE[clave]}
    </span>
  );
}

export function InsigniaRequisito({ estado, etiqueta }: { estado: EstadoRequisito; etiqueta: string }) {
  return <span className={cx("insignia", ESTILO_REQUISITO[estado].insignia)}>{etiqueta}</span>;
}
