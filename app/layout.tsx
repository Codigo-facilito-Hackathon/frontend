import type { Metadata } from "next";
import "./globals.css";
import { Encabezado } from "@/components/Encabezado";
import { Protegido, ProveedorSesion } from "@/components/ProveedorSesion";

export const metadata: Metadata = {
  title: "Docuvia · Asistente de trámites",
  description: "Le decimos qué documentos presentar, cuáles ya tiene, cuáles le faltan y qué debe corregir.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen">
        {/* Fondo decorativo */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="fondo-puntos absolute inset-x-0 top-0 h-[520px]" />
          <div className="animate-flotar absolute -top-40 left-[8%] h-[420px] w-[420px] rounded-full bg-indigo-200/40 blur-3xl" />
          <div className="animate-flotar absolute -top-24 right-[6%] h-[360px] w-[360px] rounded-full bg-sky-200/40 blur-3xl [animation-delay:-4s]" />
          <div className="animate-flotar absolute top-[420px] left-[40%] h-[300px] w-[300px] rounded-full bg-violet-200/30 blur-3xl [animation-delay:-2s]" />
        </div>
        <ProveedorSesion>
          <Encabezado />
          <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
            <Protegido>{children}</Protegido>
          </main>
        </ProveedorSesion>
      </body>
    </html>
  );
}
