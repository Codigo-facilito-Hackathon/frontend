"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cx } from "@/lib/formato";

interface Props {
  abierto: boolean;
  alCerrar: () => void;
  children: React.ReactNode;
  ancho?: "sm" | "md" | "lg";
}

/**
 * Modal accesible: fondo difuminado, cierra con Esc o clic afuera, bloquea el scroll de la página.
 * Se dibuja en <body> (portal) para cubrir toda la pantalla aunque esté dentro de una tarjeta con blur.
 */
export function Modal({ abierto, alCerrar, children, ancho = "md" }: Props) {
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && alCerrar();
    document.addEventListener("keydown", alTeclear);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = overflow;
    };
  }, [abierto, alCerrar]);

  if (!abierto || !montado) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-[aparecer_.2s_ease-out_both] bg-slate-900/40 backdrop-blur-sm" onClick={alCerrar} />
      <div
        className={cx(
          "animate-aparecer relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl shadow-slate-900/20 sm:rounded-3xl",
          ancho === "sm" ? "sm:max-w-md" : ancho === "lg" ? "sm:max-w-2xl" : "sm:max-w-lg",
        )}
      >
        <button
          type="button"
          onClick={alCerrar}
          aria-label="Cerrar"
          className="absolute right-4 top-4 z-10 rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}
