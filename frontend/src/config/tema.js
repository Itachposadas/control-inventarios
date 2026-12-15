// src/config/tema.js
// Tema de la interfaz: claro, oscuro o automático (sigue al sistema operativo).
// La preferencia se guarda en este navegador. El tema se aplica con la clase
// "dark" en <html>; los colores salen de las variables que genera
// tailwind.config.js (paletas de fondos y de tintas, ver src/config/colors.js).
// main.jsx importa este archivo primero, para aplicar el tema antes de dibujar.
// Las páginas públicas (inicio, inicio de sesión y aviso de privacidad) se ven
// siempre en claro: el modo oscuro es solo dentro del sistema.
import { useSyncExternalStore } from "react";

export const TEMAS = [
  { valor: "claro", label: "Claro" },
  { valor: "oscuro", label: "Oscuro" },
  { valor: "sistema", label: "Automático" },
];

const CLAVE = "tema";
// Páginas que siempre van en modo claro
const SIEMPRE_CLARAS = ["/", "/login", "/aviso-privacidad"];
const esPublica = () => SIEMPRE_CLARAS.includes(window.location.pathname.replace(/\/+$/, "") || "/");
const media = typeof window !== "undefined" && window.matchMedia
  ? window.matchMedia("(prefers-color-scheme: dark)")
  : null;
const oyentes = new Set();

function leer() {
  try {
    const v = localStorage.getItem(CLAVE);
    return TEMAS.some((t) => t.valor === v) ? v : "sistema";
  } catch {
    return "sistema";
  }
}

let preferencia = leer();

/** "claro" u "oscuro": lo que se ve ahora (resuelve "sistema"). */
export function temaActivo() {
  if (preferencia === "sistema") return media?.matches ? "oscuro" : "claro";
  return preferencia;
}

function aplicar() {
  const oscuro = !esPublica() && temaActivo() === "oscuro";
  document.documentElement.classList.toggle("dark", oscuro);
  oyentes.forEach((fn) => fn());
}

export function cambiarTema(valor) {
  preferencia = valor;
  try {
    localStorage.setItem(CLAVE, valor);
  } catch {
    // sin almacenamiento (navegación privada): se aplica solo en esta visita
  }
  aplicar();
}

// Si se cambia el tema del sistema operativo con "Automático", se sigue al momento
media?.addEventListener?.("change", () => {
  if (preferencia === "sistema") aplicar();
});
// Otra pestaña cambió la preferencia
window.addEventListener("storage", (e) => {
  if (e.key === CLAVE) {
    preferencia = leer();
    aplicar();
  }
});

aplicar();

/** Vuelve a aplicar el tema según la página actual (App.jsx lo llama al cambiar de ruta). */
export const aplicarTemaDeRuta = aplicar;

function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

/** { preferencia, activo, cambiar } — se actualiza al cambiar el tema. */
export function useTema() {
  const activo = useSyncExternalStore(suscribir, temaActivo);
  const pref = useSyncExternalStore(suscribir, () => preferencia);
  return { preferencia: pref, activo, cambiar: cambiarTema };
}

/** Lee un color del tema actual como "rgb(...)" (para gráficas, que no usan clases). */
export function colorTema(variable, alfa = 1) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--${variable}`).trim();
  return v ? `rgb(${v} / ${alfa})` : undefined;
}
