// src/utils/inicio.js
// Configuración vigente de la página de inicio pública (la edita el superusuario).
// Se guarda en localStorage para dibujar la página sin esperar al servidor.
//   useInicio()             vuelve a dibujar al cambiar
//   textoInicio(t, tx)      cambia {ayuntamiento}, {coordinacion}... por los textos institucionales
import { useSyncExternalStore } from "react";
import { API_URL } from "../api/client";
import { INICIO_ORIGINAL } from "../config/inicio";

const CLAVE_CACHE = "pagina_inicio";
const suscriptores = new Set();
let estado = completar(leerCache());

function leerCache() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_CACHE));
  } catch {
    return null;
  }
}

// Partes que falten (caché de una versión anterior) se toman del original
function completar(valores) {
  const v = valores || {};
  return Object.fromEntries(
    Object.entries(INICIO_ORIGINAL).map(([parte, base]) => [parte, { ...base, ...(v[parte] || {}) }])
  );
}

function publicar(valores) {
  estado = completar(valores);
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(valores || null));
  } catch {
    // sin localStorage se usa sin caché
  }
  suscriptores.forEach((fn) => fn());
}

/** Pide al backend la configuración vigente (no requiere sesión). */
export async function cargarInicio() {
  try {
    const r = await fetch(`${API_URL}/inicio`);
    if (r.ok) publicar((await r.json()).inicio);
  } catch {
    // sin conexión se queda lo de la caché o el original
  }
}

/** Después de guardarla en la pantalla del superusuario. */
export const actualizarInicio = (valores) => publicar(valores);

function suscribir(fn) {
  suscriptores.add(fn);
  return () => suscriptores.delete(fn);
}

export function useInicio() {
  return useSyncExternalStore(suscribir, () => estado);
}

export const textoInicio = (t, tx) =>
  typeof t === "string" ? t.replace(/\{(\w+)\}/g, (m, k) => (k in tx ? tx[k] : m)) : t;
