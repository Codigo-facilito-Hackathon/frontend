"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { confirmResetPassword, confirmSignIn, resetPassword, signIn } from "aws-amplify/auth";
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, ClipboardCheck, Eye, EyeOff, FileSearch, Loader2, Lock,
  LogOut, Mail, PencilLine, ShieldCheck,
} from "lucide-react";
import { useSesion } from "@/components/ProveedorSesion";
import { api } from "@/lib/api";
import { AUTH_ACTIVA, mensajeError } from "@/lib/auth";
import { COLOR_CATEGORIA, iconoCategoria } from "@/lib/estilos";
import { cx } from "@/lib/formato";
import type { Categoria } from "@/lib/tipos";

type Modo = "ingresar" | "olvido" | "restablecer" | "nueva_clave" | "categoria";

const REGLAS_CLAVE = [
  { texto: "8 caracteres o más", cumple: (c: string) => c.length >= 8 },
  { texto: "Una letra minúscula", cumple: (c: string) => /[a-záéíóúñ]/.test(c) },
  { texto: "Un número", cumple: (c: string) => /\d/.test(c) },
];

// ---------------------------------------------------------------- piezas del formulario
function Campo({
  icono: Icono, etiqueta, ...props
}: { icono: typeof Mail; etiqueta: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [ver, setVer] = useState(false);
  const esClave = props.type === "password";
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{etiqueta}</span>
      <span className="relative block">
        <Icono className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input {...props} type={esClave && ver ? "text" : props.type} className="campo py-3 pl-10 pr-10" />
        {esClave && (
          <button
            type="button"
            onClick={() => setVer(!ver)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
            aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </span>
    </label>
  );
}

function ReglasClave({ clave }: { clave: string }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
      {REGLAS_CLAVE.map((r) => {
        const ok = r.cumple(clave);
        return (
          <li key={r.texto} className={cx("flex items-center gap-1 text-xs transition", ok ? "text-emerald-600" : "text-slate-400")}>
            {ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span className="h-3.5 w-3.5 rounded-full border border-slate-300" />}
            {r.texto}
          </li>
        );
      })}
    </ul>
  );
}

function CodigoVerificacion({ valor, alCambiar }: { valor: string; alCambiar: (v: string) => void }) {
  const cajas = useRef<(HTMLInputElement | null)[]>([]);
  const digitos = valor.padEnd(6, " ").slice(0, 6).split("");
  function escribir(i: number, texto: string) {
    const limpio = texto.replace(/\D/g, "");
    if (!limpio) return;
    alCambiar((valor.slice(0, i) + limpio + valor.slice(i + limpio.length)).slice(0, 6));
    cajas.current[Math.min(i + limpio.length, 5)]?.focus();
  }
  return (
    <div
      className="flex justify-between gap-2"
      onPaste={(e) => {
        e.preventDefault();
        alCambiar(e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6));
        cajas.current[5]?.focus();
      }}
    >
      {digitos.map((d, i) => (
        <input
          key={i}
          ref={(el) => { cajas.current[i] = el; }}
          value={d.trim()}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Dígito ${i + 1}`}
          onChange={(e) => escribir(i, e.target.value.slice(-1))}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              alCambiar(valor.slice(0, i) + valor.slice(i + 1));
              if (!d.trim()) cajas.current[Math.max(i - 1, 0)]?.focus();
            }
          }}
          className={cx(
            "h-14 w-full rounded-2xl border bg-white text-center text-2xl font-bold text-slate-900 transition focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100",
            d.trim() ? "border-indigo-300" : "border-slate-200",
          )}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- panel decorativo
function PanelMarca() {
  const filas = [
    { nombre: "Cédula del paciente", estado: "Recibido", ok: true },
    { nombre: "Certificado de afiliación EPS", estado: "Por corregir", ok: false },
    { nombre: "Orden médica", estado: "Recibido", ok: true },
  ];
  return (
    <div className="relative hidden overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-800 p-10 text-white lg:flex lg:flex-col lg:justify-between">
      <div aria-hidden className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />
      <div aria-hidden className="absolute -bottom-24 -left-10 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />
      <div className="relative">
        <span className="insignia bg-white/10 text-white ring-white/20">
          <ClipboardCheck className="h-3.5 w-3.5" /> Panel de revisores
        </span>
        <h2 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight">
          Revise expedientes
          <br />
          en minutos.
        </h2>
        <p className="mt-4 max-w-sm text-white/75">
          La IA lee cada documento y le señala lo que falta o no coincide. Usted confirma y corrige.
        </p>
        <ul className="mt-8 space-y-3 text-sm">
          {[
            { icono: FileSearch, texto: "Datos extraídos con su evidencia en el documento" },
            { icono: PencilLine, texto: "Corrija campos y reasigne documentos mal clasificados" },
            { icono: ShieldCheck, texto: "Acceso solo para cuentas autorizadas" },
          ].map(({ icono: Icono, texto }) => (
            <li key={texto} className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/10">
                <Icono className="h-4 w-4" />
              </span>
              {texto}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mt-10 animate-flotar rounded-3xl bg-white p-5 text-slate-900 shadow-2xl shadow-black/30">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-bold">Autorización médica</p>
          <span className="insignia bg-rose-50 text-rose-700 ring-rose-600/20">Requiere correcciones</span>
        </div>
        <ul className="space-y-2.5">
          {filas.map((f) => (
            <li key={f.nombre} className="flex items-center justify-between text-sm">
              <span className={cx("flex items-center gap-2 font-medium", f.ok ? "text-emerald-700" : "text-amber-800")}>
                {f.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                {f.nombre}
              </span>
              <span className={cx("text-xs font-bold", f.ok ? "text-emerald-600" : "text-amber-600")}>{f.estado}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- paso: elegir categoría
function ElegirCategoria({ alElegir }: { alElegir: (c: string) => void }) {
  const { usuario, categoria, salir } = useSesion();
  const [categorias, setCategorias] = useState<Categoria[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.tramites().then((r) => setCategorias(r.categorias)).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const nombre = usuario?.nombre?.split(" ")[0] || usuario?.email;
  return (
    <div className="animate-aparecer">
      <p className="text-sm font-semibold text-indigo-600">Hola{nombre ? `, ${nombre}` : ""} 👋</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">¿Qué categoría va a revisar?</h1>
      <p className="mt-1.5 text-sm text-slate-500">Solo verá los expedientes de esa categoría. Puede cambiarla cuando quiera.</p>

      <div className="mt-7 space-y-3">
        {!categorias && !error && [0, 1].map((i) => <div key={i} className="esqueleto h-20" />)}
        {error && <p className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {categorias?.map((c) => {
          const Icono = iconoCategoria(c.id);
          const actual = c.id === categoria;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => alElegir(c.id)}
              className={cx(
                "group flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/10",
                actual ? "border-indigo-400 bg-indigo-50/50" : "border-slate-200 bg-white",
              )}
            >
              <span className={cx("grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md", COLOR_CATEGORIA[c.id] ?? "from-indigo-500 to-sky-500")}>
                <Icono className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-bold text-slate-900">
                  {c.nombre}
                  {actual && <span className="insignia bg-indigo-100 text-indigo-700 ring-indigo-600/20">Actual</span>}
                </span>
                <span className="mt-0.5 block text-sm text-slate-500">{c.descripcion}</span>
              </span>
              <ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
            </button>
          );
        })}
      </div>

      {AUTH_ACTIVA && (
        <button type="button" onClick={salir} className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-slate-700">
          <LogOut className="h-4 w-4" /> No soy {usuario?.email}: cerrar sesión
        </button>
      )}
      {!AUTH_ACTIVA && (
        <p className="mt-6 text-xs text-slate-400">
          Modo local sin Cognito: faltan <code>NEXT_PUBLIC_COGNITO_*</code> en <code>.env.local</code>.
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- página
function FormularioLogin() {
  const router = useRouter();
  const parametros = useSearchParams();
  const siguiente = parametros.get("siguiente") || "/revisor";
  const { usuario, cargando, refrescar, elegirCategoria } = useSesion();

  const [modo, setModo] = useState<Modo>("ingresar");
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [espera, setEspera] = useState(0);

  // Con sesión de revisor (o en modo local), el login pasa directo a elegir la categoría
  useEffect(() => {
    if (!cargando && usuario?.revisor) setModo("categoria");
  }, [cargando, usuario]);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera(espera - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  function cambiarModo(m: Modo, mensaje: string | null = null) {
    setModo(m);
    setError(null);
    setAviso(mensaje);
    setCodigo("");
  }

  async function entrar() {
    const u = await refrescar();
    if (!u) return;
    if (!u.revisor) {
      setError("Su cuenta no pertenece al grupo de revisores. Pídale acceso a un administrador.");
      return;
    }
    cambiarModo("categoria");
  }

  function elegir(c: string) {
    elegirCategoria(c);
    router.replace(siguiente.startsWith("/revisor") ? siguiente : "/revisor");
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const correo = email.trim().toLowerCase();
      if (modo === "ingresar") {
        const r = await signIn({ username: correo, password: clave });
        if (r.nextStep.signInStep === "DONE") return await entrar();
        if (r.nextStep.signInStep === "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") {
          setClave("");
          return cambiarModo("nueva_clave", "Es su primer ingreso: defina una contraseña nueva.");
        }
        setError(`Paso adicional no soportado: ${r.nextStep.signInStep}`);
      } else if (modo === "nueva_clave") {
        const r = await confirmSignIn({ challengeResponse: clave });
        if (r.nextStep.signInStep === "DONE") return await entrar();
      } else if (modo === "olvido") {
        await resetPassword({ username: correo });
        setEspera(30);
        cambiarModo("restablecer", "Si el correo está registrado, le enviamos un código para crear una contraseña nueva.");
      } else if (modo === "restablecer") {
        await confirmResetPassword({ username: correo, confirmationCode: codigo, newPassword: clave });
        setClave("");
        cambiarModo("ingresar", "Contraseña actualizada. Inicie sesión con la nueva.");
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "UserAlreadyAuthenticatedException") return await entrar();
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  }

  async function reenviar() {
    setError(null);
    try {
      await resetPassword({ username: email.trim().toLowerCase() });
      setEspera(30);
      setAviso("Le enviamos un código nuevo.");
    } catch (err) {
      setError(mensajeError(err));
    }
  }

  const claveValida = REGLAS_CLAVE.every((r) => r.cumple(clave));
  const puedeEnviar =
    (modo === "ingresar" && email && clave) ||
    (modo === "olvido" && email) ||
    (modo === "restablecer" && codigo.length === 6 && claveValida) ||
    (modo === "nueva_clave" && claveValida);

  const TITULOS: Record<Exclude<Modo, "categoria">, [string, string]> = {
    ingresar: ["Acceso para revisores", "Inicie sesión con la cuenta que le asignó el administrador."],
    olvido: ["¿Olvidó su contraseña?", "Le enviaremos un código para crear una nueva."],
    restablecer: ["Cree una contraseña nueva", `Escriba el código que enviamos a ${email || "su correo"}.`],
    nueva_clave: ["Defina su contraseña", "Reemplace la contraseña temporal que recibió por correo."],
  };
  const BOTON: Record<Exclude<Modo, "categoria">, string> = {
    ingresar: "Iniciar sesión", olvido: "Enviar código", restablecer: "Guardar contraseña", nueva_clave: "Guardar y entrar",
  };

  return (
    <div className="tarjeta animate-aparecer mx-auto grid max-w-5xl overflow-hidden lg:min-h-[620px] lg:grid-cols-2">
      <PanelMarca />

      <div className="flex flex-col justify-center p-6 sm:p-10">
        {cargando ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-indigo-500" />
        ) : modo === "categoria" ? (
          <ElegirCategoria alElegir={elegir} />
        ) : (
          <>
            {modo === "ingresar" ? (
              <Link href="/" className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">
                <ArrowLeft className="h-4 w-4" /> Volver al inicio
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => cambiarModo("ingresar")}
                className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800"
              >
                <ArrowLeft className="h-4 w-4" /> Volver a iniciar sesión
              </button>
            )}

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{TITULOS[modo][0]}</h1>
            <p className="mt-1.5 text-sm text-slate-500">{TITULOS[modo][1]}</p>

            <form onSubmit={enviar} className="mt-7 space-y-4" key={modo}>
              {aviso && (
                <p className="animate-aparecer flex gap-2 rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-800">
                  <Check className="mt-0.5 h-4 w-4 shrink-0" /> {aviso}
                </p>
              )}

              {(modo === "ingresar" || modo === "olvido") && (
                <Campo icono={Mail} etiqueta="Correo electrónico" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="revisor@entidad.gov.co" autoFocus />
              )}
              {modo === "restablecer" && <CodigoVerificacion valor={codigo} alCambiar={setCodigo} />}
              {(modo === "ingresar" || modo === "restablecer" || modo === "nueva_clave") && (
                <div>
                  <Campo
                    icono={Lock}
                    etiqueta={modo === "ingresar" ? "Contraseña" : "Contraseña nueva"}
                    type="password"
                    value={clave}
                    onChange={(e) => setClave(e.target.value)}
                    autoComplete={modo === "ingresar" ? "current-password" : "new-password"}
                    placeholder="••••••••"
                  />
                  {modo !== "ingresar" && <ReglasClave clave={clave} />}
                </div>
              )}

              {modo === "ingresar" && (
                <div className="flex justify-end">
                  <button type="button" onClick={() => cambiarModo("olvido")} className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                    ¿Olvidó su contraseña?
                  </button>
                </div>
              )}

              {error && (
                <p className="animate-aparecer flex gap-2 rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                </p>
              )}

              <button type="submit" disabled={!puedeEnviar || enviando} className="boton-primario w-full py-3.5">
                {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {BOTON[modo]}
                {!enviando && <ArrowRight className="h-4 w-4" />}
              </button>

              {modo === "restablecer" && (
                <p className="text-center text-sm text-slate-500">
                  ¿No le llegó?{" "}
                  <button type="button" disabled={espera > 0} onClick={reenviar} className="font-semibold text-indigo-600 hover:text-indigo-800 disabled:text-slate-400">
                    {espera > 0 ? `Reenviar en ${espera} s` : "Reenviar código"}
                  </button>
                  <span className="mt-1 block text-xs text-slate-400">Revise también la carpeta de spam.</span>
                </p>
              )}
            </form>

            {modo === "ingresar" && (
              <p className="mt-8 rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-500">
                ¿Quiere hacer un trámite? No necesita cuenta:{" "}
                <Link href="/" className="font-semibold text-indigo-600 hover:underline">empiece desde el inicio</Link>.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function PaginaLogin() {
  return (
    <Suspense fallback={null}>
      <FormularioLogin />
    </Suspense>
  );
}
