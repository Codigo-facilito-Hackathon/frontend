"use client";

// Datos que se recuerdan en ESTE navegador (el ciudadano no inicia sesión).
// localStorage puede no estar disponible (modo privado, etc.): todo va en try/catch.

const CLAVE_EXPEDIENTES = "docuvia.misExpedientes";
const CLAVE_CATEGORIA = "docuvia.categoriaRevisor";
const MAX_RECORDADOS = 10;

export interface ExpedienteRecordado {
  id: string;
  tramite: string;
  categoria: string;
  fecha: string;
}

function leer<T>(clave: string, porDefecto: T): T {
  try {
    const v = window.localStorage.getItem(clave);
    return v ? (JSON.parse(v) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}

function escribir(clave: string, valor: unknown) {
  try {
    if (valor === null) window.localStorage.removeItem(clave);
    else window.localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    /* sin almacenamiento: se ignora */
  }
}

export function misExpedientes(): ExpedienteRecordado[] {
  return leer<ExpedienteRecordado[]>(CLAVE_EXPEDIENTES, []);
}

export function recordarExpediente(e: Omit<ExpedienteRecordado, "fecha">) {
  const otros = misExpedientes().filter((x) => x.id !== e.id);
  escribir(CLAVE_EXPEDIENTES, [{ ...e, fecha: new Date().toISOString() }, ...otros].slice(0, MAX_RECORDADOS));
}

export function olvidarExpediente(id: string) {
  escribir(CLAVE_EXPEDIENTES, misExpedientes().filter((x) => x.id !== id));
}

export function categoriaGuardada(): string | null {
  return leer<string | null>(CLAVE_CATEGORIA, null);
}

export function guardarCategoria(categoria: string | null) {
  escribir(CLAVE_CATEGORIA, categoria);
}
