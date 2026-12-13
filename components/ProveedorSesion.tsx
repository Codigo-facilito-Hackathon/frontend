"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Hub } from "aws-amplify/utils";
import { signOut } from "aws-amplify/auth";
import { Loader2, ShieldAlert } from "lucide-react";
import { AUTH_ACTIVA, configurarAuth, usuarioActual, type Usuario } from "@/lib/auth";
import { categoriaGuardada, guardarCategoria } from "@/lib/local";

configurarAuth();

/** Con trailingSlash la ruta llega como "/login/": se normaliza. */
export const normalizar = (ruta: string | null) => (ruta || "/").replace(/(.)\/$/, "$1");

/** Solo el panel del revisor exige sesión; el ciudadano usa la app sin login. */
const esRutaRevisor = (ruta: string) => ruta.startsWith("/revisor");

interface Sesion {
  usuario: Usuario | null;
  cargando: boolean;
  categoria: string | null; // categoría que eligió el revisor al entrar
  elegirCategoria: (categoria: string) => void;
  refrescar: () => Promise<Usuario | null>;
  salir: () => Promise<void>;
}

const ContextoSesion = createContext<Sesion>({
  usuario: null,
  cargando: true,
  categoria: null,
  elegirCategoria: () => undefined,
  refrescar: async () => null,
  salir: async () => undefined,
});

export const useSesion = () => useContext(ContextoSesion);

function PantallaCarga() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-500" />
    </div>
  );
}

function SinAcceso() {
  const { salir } = useSesion();
  return (
    <div className="tarjeta mx-auto mt-10 max-w-md p-8 text-center">
      <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
      <p className="mt-4 text-lg font-bold text-slate-900">Esta sección es para revisores</p>
      <p className="mt-2 text-sm text-slate-500">
        Su cuenta no pertenece al grupo de revisores. Si debería tener acceso, pídale a un administrador que lo agregue.
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <Link href="/" className="boton-secundario">Ir al inicio</Link>
        <button type="button" onClick={salir} className="boton-primario">Cerrar sesión</button>
      </div>
    </div>
  );
}

/** Mantiene la sesión de Cognito del revisor y la categoría que eligió. */
export function ProveedorSesion({ children }: { children: React.ReactNode }) {
  const ruta = normalizar(usePathname());
  const router = useRouter();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [categoria, setCategoria] = useState<string | null>(null);

  const refrescar = useCallback(async () => {
    const u = await usuarioActual();
    setUsuario(u);
    setCargando(false);
    return u;
  }, []);

  useEffect(() => {
    setCategoria(categoriaGuardada());
    refrescar();
  }, [refrescar]);

  // Reacciona a inicio/cierre de sesión y a tokens que ya no se pueden renovar
  useEffect(() => {
    if (!AUTH_ACTIVA) return;
    return Hub.listen("auth", ({ payload }) => {
      if (["signedIn", "signedOut", "tokenRefresh_failure"].includes(payload.event)) refrescar();
    });
  }, [refrescar]);

  // Panel del revisor sin sesión o sin categoría elegida -> login (que pide la categoría)
  useEffect(() => {
    if (cargando || !esRutaRevisor(ruta)) return;
    if (!usuario || (usuario.revisor && !categoria))
      router.replace(`/login?siguiente=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }, [cargando, usuario, categoria, ruta, router]);

  const elegirCategoria = useCallback((c: string) => {
    guardarCategoria(c);
    setCategoria(c);
  }, []);

  const salir = useCallback(async () => {
    if (AUTH_ACTIVA) await signOut();
    guardarCategoria(null);
    setCategoria(null);
    setUsuario(AUTH_ACTIVA ? null : await usuarioActual());
    router.replace("/");
  }, [router]);

  return (
    <ContextoSesion.Provider value={{ usuario, cargando, categoria, elegirCategoria, refrescar, salir }}>
      {children}
    </ContextoSesion.Provider>
  );
}

/** Envuelve el contenido: en el panel del revisor muestra carga o "sin acceso" mientras corresponda. */
export function Protegido({ children }: { children: React.ReactNode }) {
  const ruta = normalizar(usePathname());
  const { usuario, cargando, categoria } = useSesion();
  if (!esRutaRevisor(ruta)) return <>{children}</>;
  if (cargando || !usuario) return <PantallaCarga />;
  if (!usuario.revisor) return <SinAcceso />;
  if (!categoria) return <PantallaCarga />;
  return <>{children}</>;
}
