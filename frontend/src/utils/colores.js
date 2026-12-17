// src/utils/colores.js
// Colores del sistema que elige el superusuario (Configuración del sistema ›
// Colores). Toda la interfaz usa variables CSS (--f-institucional, --f-fondo…,
// ver tailwind.config.js): aquí se reescriben con una hoja de estilo propia,
// así el cambio se ve al instante sin recompilar. Sin cambios se usan los de
// config/colors.js. Se guardan en localStorage para no mostrar el guinda un
// instante antes de cargar.
//   useColores()            colores vigentes (vuelve a dibujar al cambiar)
//   derivar(principal)      tonos oscuro y claro calculados a partir del principal
//   contraste(a, b)         razón de contraste WCAG entre dos colores
//   variablesCss(c, oscuro) variables para aplicar un juego de colores (también la vista previa)
import { useSyncExternalStore } from "react";
import { API_URL } from "../api/client";
import { FONDO, INSTITUCIONAL, OSCURO } from "../config/colors";

export const COLORES_ORIGINALES = {
  principal: INSTITUCIONAL.DEFAULT,
  principal_oscuro: INSTITUCIONAL.dark,
  principal_claro: INSTITUCIONAL.light,
  fondo: FONDO,
};

// ─── Cálculos de color ───
const aRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const aHex = (rgb) => `#${rgb.map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
export const canales = (hex) => aRgb(hex).join(" ");
export const esHex = (v) => /^#[0-9A-Fa-f]{6}$/.test(v || "");

/** Mezcla a con b (t = 0 → a, t = 1 → b) */
export const mezclar = (a, b, t) => {
  const [x, y] = [aRgb(a), aRgb(b)];
  return aHex(x.map((c, i) => c + (y[i] - c) * t));
};

const luminancia = (hex) => {
  const [r, g, b] = aRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
export const esFondoClaro = (hex) => luminancia(hex) >= 0.75;

/** Tonos oscuro (hover) y claro (degradados) a partir del principal */
export function derivar(principal) {
  if (principal.toUpperCase() === COLORES_ORIGINALES.principal) {
    return { principal_oscuro: COLORES_ORIGINALES.principal_oscuro, principal_claro: COLORES_ORIGINALES.principal_claro };
  }
  return { principal_oscuro: mezclar(principal, "#000000", 0.22), principal_claro: mezclar(principal, "#FFFFFF", 0.18) };
}

// Aclara el principal hasta que se lea sobre una superficie oscura
function aclararHasta(principal, superficie, minimo) {
  for (let t = 0.2; t <= 0.95; t += 0.05) {
    const c = mezclar(principal, "#FFFFFF", t);
    if (contraste(c, superficie) >= minimo) return c;
  }
  return "#FFFFFF";
}

const esOriginal = (c) => c.principal.toUpperCase() === COLORES_ORIGINALES.principal;

/** En modo oscuro: el principal como texto (≥ 4.5:1) y como barra de gráfica (≥ 3:1) */
export const tintaOscura = (c) => (esOriginal(c) ? OSCURO.tintas.institucional : aclararHasta(c.principal, OSCURO.fondos.white, 4.5));
export const barraOscura = (c) => (esOriginal(c) ? "#D3567A" : aclararHasta(c.principal, OSCURO.fondos.white, 3));

/** Variables CSS de un juego de colores, para modo claro u oscuro */
export function variablesCss(c, oscuro = false) {
  const v = {};
  ["f", "t"].forEach((rol) => {
    v[`--${rol}-institucional`] = canales(c.principal);
    v[`--${rol}-institucional-dark`] = canales(c.principal_oscuro);
    v[`--${rol}-institucional-light`] = canales(c.principal_claro);
    v[`--${rol}-fondo`] = canales(c.fondo);
  });
  if (oscuro) {
    v["--t-institucional"] = canales(tintaOscura(c));
    v["--f-fondo"] = canales(OSCURO.fondos.fondo);
  }
  return v;
}

// ─── Aplicar a todo el sistema ───
const ID_HOJA = "colores-sistema";
const bloque = (sel, vars) => `${sel}{${Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(";")}}`;

function aplicar(c) {
  if (typeof document === "undefined") return;
  let hoja = document.getElementById(ID_HOJA);
  const iguales = Object.keys(COLORES_ORIGINALES).every((k) => c[k].toUpperCase() === COLORES_ORIGINALES[k].toUpperCase());
  if (iguales) {
    hoja?.remove();
  } else {
    if (!hoja) {
      hoja = document.createElement("style");
      hoja.id = ID_HOJA;
      document.head.appendChild(hoja);
    }
    // html:root y html.dark pesan más que :root y .dark de Tailwind
    hoja.textContent = bloque("html:root", variablesCss(c)) + bloque("html.dark", variablesCss(c, true));
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c.principal);
}

// ─── Almacén ───
const CLAVE_CACHE = "colores";
const suscriptores = new Set();
let estado = completar(leerCache());
aplicar(estado);

function leerCache() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_CACHE));
  } catch {
    return null;
  }
}

function completar(valores) {
  const v = { ...COLORES_ORIGINALES };
  Object.keys(v).forEach((k) => {
    if (esHex(valores?.[k])) v[k] = valores[k].toUpperCase();
  });
  return v;
}

function publicar(valores) {
  estado = completar(valores);
  aplicar(estado);
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(estado));
  } catch {
    // sin localStorage se usan sin caché
  }
  suscriptores.forEach((fn) => fn());
}

/** Pide al backend los colores vigentes (no requiere sesión). */
export async function cargarColores() {
  try {
    const r = await fetch(`${API_URL}/colores`);
    if (r.ok) publicar((await r.json()).colores);
  } catch {
    // sin conexión se quedan los de la caché o los originales
  }
}

export const actualizarColores = (valores) => publicar(valores);
export const colores = () => estado;

function suscribir(fn) {
  suscriptores.add(fn);
  return () => suscriptores.delete(fn);
}

export function useColores() {
  return useSyncExternalStore(suscribir, () => estado);
}
