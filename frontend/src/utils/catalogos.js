// src/utils/catalogos.js
// Catálogos vigentes (los edita el superusuario en Configuración del sistema ›
// Catálogos): checklist de accesorios, talleres foráneos, tipos de servicio y
// prioridades. Los originales están en config/solicitudes.js y deben coincidir
// con backend/catalogos.py. Se guardan en localStorage como los textos.
//   useCatalogos()                  vuelve a dibujar al cambiar (en componentes)
//   checklistDe(guardado)           conceptos a mostrar (activos + los que ya tenían respuesta)
//   tipos(), tipoLabel("preventivo"), prioridades(), prioridadLabel("alta"), talleresForaneos()
import { useSyncExternalStore } from "react";
import { API_URL } from "../api/client";
import { CHECKLIST_ITEMS, TALLERES_FORANEOS, TIPOS, PRIORIDADES } from "../config/solicitudes";

const aMapa = (lista, k = "value") => Object.fromEntries(lista.map((x) => [x[k], x.label]));

export const CATALOGOS_ORIGINALES = {
  checklist: CHECKLIST_ITEMS.map((i) => ({ key: i.key, label: i.label, activo: true })),
  talleres_foraneos: aMapa(TALLERES_FORANEOS, "key"),
  tipos_servicio: aMapa(TIPOS),
  prioridades: aMapa(PRIORIDADES),
};

const CLAVE_CACHE = "catalogos";
const suscriptores = new Set();
let estado = { ...CATALOGOS_ORIGINALES, ...leerCache() };

function leerCache() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_CACHE)) || {};
  } catch {
    return {};
  }
}

function publicar(valores) {
  estado = { ...CATALOGOS_ORIGINALES, ...(valores || {}) };
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(valores || {}));
  } catch {
    // sin localStorage se usan sin caché
  }
  suscriptores.forEach((fn) => fn());
}

/** Pide al backend los catálogos vigentes (no requiere sesión). */
export async function cargarCatalogos() {
  try {
    const r = await fetch(`${API_URL}/catalogos`);
    if (r.ok) publicar((await r.json()).catalogos);
  } catch {
    // sin conexión se queda lo de la caché o los originales
  }
}

/** Después de guardarlos en la pantalla del superusuario. */
export const actualizarCatalogos = (valores) => publicar(valores);

export const catalogos = () => estado;

function suscribir(fn) {
  suscriptores.add(fn);
  return () => suscriptores.delete(fn);
}

export function useCatalogos() {
  return useSyncExternalStore(suscribir, () => estado);
}

// ─── Checklist de accesorios y herramientas ───

/** Conceptos a mostrar, numerados: los activos y, en un servicio anterior,
 *  también los desactivados que ya tenían SI o NO (para no perder lo capturado). */
export function checklistDe(guardado = {}) {
  return estado.checklist
    .filter((i) => i.activo || typeof guardado?.[i.key] === "boolean")
    .map((i, n) => ({ ...i, n: n + 1 }));
}

/** Los conceptos en dos columnas, como el formato en papel. */
export function columnasChecklist(items) {
  const mitad = Math.ceil(items.length / 2);
  return [items.slice(0, mitad), items.slice(mitad)];
}

/** Conceptos que todavía no tienen SI ni NO */
export function conceptosSinMarcar(checklist = {}) {
  return checklistDe(checklist).filter((i) => typeof checklist[i.key] !== "boolean");
}

// ─── Listas con solo el nombre editable ───
// En el orden original (el servidor puede devolver las claves en otro orden)
const lista = (clave, k = "value") =>
  Object.keys(CATALOGOS_ORIGINALES[clave]).map((v) => ({ [k]: v, label: estado[clave]?.[v] || CATALOGOS_ORIGINALES[clave][v] }));

export const tipos = () => lista("tipos_servicio");
export const tipoLabel = (v) => estado.tipos_servicio?.[v] || v;
export const prioridades = () => lista("prioridades");
export const prioridadLabel = (v) => estado.prioridades?.[v] || v;
export const talleresForaneos = () => lista("talleres_foraneos", "key");
