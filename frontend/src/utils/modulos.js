// src/utils/modulos.js
// Qué módulos están encendidos (los apaga el superusuario). Se guardan en
// localStorage para que el menú no muestre un instante lo que está apagado.
//   const activo = useModulos();   activo.almacen     // en componentes
//   moduloActivo("evidencia")                         // fuera de React
import { useSyncExternalStore } from "react";
import { API_URL } from "../api/client";
import { MODULOS } from "../config/modulos";

const CLAVE_CACHE = "modulos";
const TODOS = Object.fromEntries(MODULOS.map((m) => [m.clave, true]));
const suscriptores = new Set();
let estado = { ...TODOS, ...leerCache() };

function leerCache() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_CACHE)) || {};
  } catch {
    return {};
  }
}

function publicar(valores) {
  estado = { ...TODOS, ...(valores || {}) };
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(valores || {}));
  } catch {
    // sin localStorage se usan sin caché
  }
  suscriptores.forEach((fn) => fn());
}

/** Pide al backend qué módulos están encendidos (no requiere sesión). */
export async function cargarModulos() {
  try {
    const r = await fetch(`${API_URL}/modulos`);
    if (r.ok) publicar((await r.json()).modulos);
  } catch {
    // sin conexión se queda lo de la caché (o todo encendido)
  }
}

/** Después de cambiarlos en la pantalla del superusuario. */
export const actualizarModulos = (valores) => publicar(valores);

export const moduloActivo = (clave) => estado[clave] !== false;

function suscribir(fn) {
  suscriptores.add(fn);
  return () => suscriptores.delete(fn);
}

export function useModulos() {
  return useSyncExternalStore(suscribir, () => estado);
}
