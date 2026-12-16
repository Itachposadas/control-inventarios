// src/utils/campos.js
// Modo vigente de cada campo configurable (obligatorio, opcional u oculto).
// Se guarda en localStorage para que el formulario no cambie al abrirse.
//   const modo = useCampos("vehiculo");   modo.placas   → "opcional"
import { useSyncExternalStore } from "react";
import { API_URL } from "../api/client";
import { CAMPOS_PREDETERMINADOS } from "../config/campos";

const CLAVE_CACHE = "campos";
const suscriptores = new Set();
let estado = combinar(leerCache());

function leerCache() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_CACHE)) || {};
  } catch {
    return {};
  }
}

function combinar(valores) {
  return Object.fromEntries(
    Object.entries(CAMPOS_PREDETERMINADOS).map(([f, campos]) => [f, { ...campos, ...(valores?.[f] || {}) }])
  );
}

function publicar(valores) {
  estado = combinar(valores);
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(valores || {}));
  } catch {
    // sin localStorage se usan sin caché
  }
  suscriptores.forEach((fn) => fn());
}

/** Pide al backend los modos vigentes (no requiere sesión). */
export async function cargarCampos() {
  try {
    const r = await fetch(`${API_URL}/campos`);
    if (r.ok) publicar((await r.json()).campos);
  } catch {
    // sin conexión se queda lo de la caché o los predeterminados
  }
}

/** Después de guardarlos en la pantalla del superusuario. */
export const actualizarCampos = (valores) => publicar(valores);

function suscribir(fn) {
  suscriptores.add(fn);
  return () => suscriptores.delete(fn);
}

export function useCampos(formulario) {
  return useSyncExternalStore(suscribir, () => estado)[formulario] || {};
}
