"use client";

import { Amplify } from "aws-amplify";
import { fetchAuthSession } from "aws-amplify/auth";

export const POOL_ID = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || "";
export const CLIENT_ID = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || "";
/** Sin estas variables el frontend funciona en "modo local" (para servidor_local.py), sin login. */
export const AUTH_ACTIVA = !!(POOL_ID && CLIENT_ID);
export const GRUPO_REVISORES = "revisores";

let configurado = false;

export function configurarAuth() {
  if (configurado || !AUTH_ACTIVA) return;
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: POOL_ID,
        userPoolClientId: CLIENT_ID,
        loginWith: { email: true },
        signUpVerificationMethod: "code",
      },
    },
  });
  configurado = true;
}

export interface Usuario {
  sub: string;
  email: string;
  nombre: string;
  revisor: boolean;
}

const USUARIO_LOCAL: Usuario = { sub: "local", email: "modo-local@Docuvia.dev", nombre: "Modo local", revisor: true };

/** ID token vigente (Amplify lo renueva solo con el refresh token). */
export async function obtenerToken(): Promise<string | null> {
  if (!AUTH_ACTIVA) return null;
  configurarAuth();
  try {
    const sesion = await fetchAuthSession();
    return sesion.tokens?.idToken?.toString() ?? null;
  } catch {
    return null;
  }
}

export async function usuarioActual(): Promise<Usuario | null> {
  if (!AUTH_ACTIVA) return USUARIO_LOCAL;
  configurarAuth();
  try {
    const sesion = await fetchAuthSession();
    const datos = sesion.tokens?.idToken?.payload;
    if (!datos) return null;
    const grupos = (datos["cognito:groups"] as string[] | undefined) ?? [];
    return {
      sub: String(datos.sub),
      email: String(datos.email ?? ""),
      nombre: String(datos.name ?? datos.email ?? ""),
      revisor: grupos.includes(GRUPO_REVISORES),
    };
  } catch {
    return null;
  }
}

/** Traduce los errores de Cognito a mensajes claros en español. */
export function mensajeError(e: unknown): string {
  const nombre = (e as { name?: string })?.name ?? "";
  const mensaje = (e as { message?: string })?.message ?? String(e);
  if (/attempts exceeded/i.test(mensaje)) return "Demasiados intentos fallidos. Espere unos minutos e intente de nuevo.";
  const mapa: Record<string, string> = {
    NotAuthorizedException: "Correo o contraseña incorrectos.",
    UserNotFoundException: "Correo o contraseña incorrectos.",
    UsernameExistsException: "Ya existe una cuenta con este correo. Inicie sesión.",
    CodeMismatchException: "El código no es correcto. Revíselo e intente de nuevo.",
    ExpiredCodeException: "El código venció. Pida uno nuevo.",
    InvalidPasswordException: "La contraseña debe tener mínimo 8 caracteres, con letras minúsculas y números.",
    LimitExceededException: "Demasiados intentos. Espere unos minutos e intente de nuevo.",
    TooManyRequestsException: "Demasiados intentos. Espere unos minutos e intente de nuevo.",
    TooManyFailedAttemptsException: "Demasiados intentos fallidos. Espere unos minutos.",
    InvalidParameterException: "Revise los datos ingresados.",
    EmptySignInUsername: "Escriba su correo.",
    EmptySignInPassword: "Escriba su contraseña.",
    EmptySignUpUsername: "Escriba su correo.",
    EmptySignUpPassword: "Escriba una contraseña.",
    EmptyConfirmSignUpCode: "Escriba el código que le enviamos.",
    NetworkError: "No hay conexión con el servicio de inicio de sesión.",
  };
  return mapa[nombre] ?? mensaje;
}
