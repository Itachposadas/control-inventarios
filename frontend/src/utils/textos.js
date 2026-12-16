// src/utils/textos.js
// Textos institucionales vigentes (los cambia el superusuario). Se guardan en
// localStorage para que al abrir el sistema no aparezca un instante el texto anterior.
//   const t = useTextos();      t.coordinacion        // en componentes
//   textos().municipio                                // fuera de React (PDF)
//   conTextos("Acude a la {coordinacion}")            // textos fijos con marcadores
import { useSyncExternalStore } from "react";
import { API_URL } from "../api/client";
import { TEXTOS_ORIGINALES } from "../config/textos";

const CLAVE_CACHE = "textos";
const suscriptores = new Set();
let estado = { ...TEXTOS_ORIGINALES };
publicar(leerCache());

function leerCache() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_CACHE)) || {};
  } catch {
    return {};
  }
}

function publicar(valores) {
  estado = { ...TEXTOS_ORIGINALES, ...(valores || {}) };
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(valores || {}));
  } catch {
    // sin localStorage se usan sin caché
  }
  // Título de la pestaña del navegador
  if (typeof document !== "undefined") {
    document.title = `${estado.nombre_sistema} · ${estado.municipio_corto}`;
  }
  suscriptores.forEach((fn) => fn());
}

/** Pide al backend los textos vigentes (no requiere sesión). */
export async function cargarTextos() {
  try {
    const r = await fetch(`${API_URL}/textos`);
    if (r.ok) publicar((await r.json()).textos);
  } catch {
    // sin conexión se quedan los de la caché o los originales
  }
}

/** Después de guardarlos en la pantalla del superusuario. */
export const actualizarTextos = (valores) => publicar(valores);

export const textos = () => estado;

/** Sustituye {clave} por el texto vigente. */
export const conTextos = (cadena) =>
  typeof cadena === "string" ? cadena.replace(/\{(\w+)\}/g, (m, k) => (k in estado ? estado[k] : m)) : cadena;

function suscribir(fn) {
  suscriptores.add(fn);
  return () => suscriptores.delete(fn);
}

export function useTextos() {
  return useSyncExternalStore(suscribir, () => estado);
}
