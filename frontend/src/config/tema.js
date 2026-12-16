// src/config/tema.js
// Tema de la interfaz: claro, oscuro o automático (según la hora: oscuro de
// HORA_OSCURO a HORA_CLARO, es decir, de 6:00 p. m. a 7:00 a. m.).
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
const oyentes = new Set();

// Automático: oscuro desde las 18:00 y hasta las 7:00 (hora del equipo)
export const HORA_OSCURO = 18;
export const HORA_CLARO = 7;
const esDeNoche = (d = new Date()) => d.getHours() >= HORA_OSCURO || d.getHours() < HORA_CLARO;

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
  if (preferencia === "sistema") return esDeNoche() ? "oscuro" : "claro";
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

// Automático: cambia justo a las 18:00 y a las 7:00 aunque la página siga abierta
function programarCambio() {
  const ahora = new Date();
  const siguiente = new Date(ahora);
  const hora = esDeNoche(ahora) ? HORA_CLARO : HORA_OSCURO;
  siguiente.setHours(hora, 0, 0, 0);
  if (siguiente <= ahora) siguiente.setDate(siguiente.getDate() + 1);
  setTimeout(() => {
    if (preferencia === "sistema") aplicar();
    programarCambio();
  }, siguiente - ahora + 1000);
}
programarCambio();
// Si el equipo estuvo suspendido, al volver a la pestaña se revisa la hora
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && preferencia === "sistema") aplicar();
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

/** true si ahora mismo se ve en oscuro (ya considera que las páginas públicas van en claro). */
export function useModoOscuro() {
  return useSyncExternalStore(suscribir, () => document.documentElement.classList.contains("dark"));
}

/** Lee un color del tema actual como "rgb(...)" (para gráficas, que no usan clases). */
export function colorTema(variable, alfa = 1) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--${variable}`).trim();
  return v ? `rgb(${v} / ${alfa})` : undefined;
}
