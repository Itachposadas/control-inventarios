import plugin from "tailwindcss/plugin";
import colores from "tailwindcss/colors.js";
import { INSTITUCIONAL, FONDO, OSCURO } from "./src/config/colors.js";

// ─── Modo claro / oscuro ───
// Cada color se define como variable CSS en dos paletas: FONDOS (bg, border,
// divide, ring) y TINTAS (text, placeholder, fill, stroke, outline). En modo
// claro valen los colores de siempre; con la clase "dark" en <html> toman los
// tonos de OSCURO (src/config/colors.js). Así no hay que escribir "dark:" en
// cada clase del sistema.
const FAMILIAS = ["slate", "red", "amber", "emerald", "blue", "sky", "purple", "yellow"];
const TONOS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const canales = (hex) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? [...h].map((c) => c + c).join("") : h, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};
const usa = (nombre) => `rgb(var(--${nombre}) / <alpha-value>)`;

function paleta(rol) {
  const p = {
    white: usa(`${rol}-white`),
    fondo: usa(`${rol}-fondo`),
    institucional: {
      DEFAULT: usa(`${rol}-institucional`),
      dark: usa(`${rol}-institucional-dark`),
      light: usa(`${rol}-institucional-light`),
    },
  };
  FAMILIAS.forEach((f) => {
    p[f] = Object.fromEntries(TONOS.map((t) => [t, usa(`${rol}-${f}-${t}`)]));
  });
  return p;
}

// Valores de las variables: claro (los de siempre) y oscuro (solo los que cambian)
function variables(rol, oscuro) {
  const claro = {
    [`--${rol}-white`]: canales("#ffffff"),
    [`--${rol}-fondo`]: canales(FONDO),
    [`--${rol}-institucional`]: canales(INSTITUCIONAL.DEFAULT),
    [`--${rol}-institucional-dark`]: canales(INSTITUCIONAL.dark),
    [`--${rol}-institucional-light`]: canales(INSTITUCIONAL.light),
  };
  FAMILIAS.forEach((f) => TONOS.forEach((t) => {
    claro[`--${rol}-${f}-${t}`] = canales(colores[f][t]);
  }));
  const dark = {};
  Object.entries(oscuro).forEach(([clave, valor]) => {
    if (typeof valor === "string") dark[`--${rol}-${clave}`] = canales(valor);
    else Object.entries(valor).forEach(([t, hex]) => { dark[`--${rol}-${clave}-${t}`] = canales(hex); });
  });
  return { claro, dark };
}

const temas = plugin(({ addBase }) => {
  const f = variables("f", OSCURO.fondos);
  const t = variables("t", OSCURO.tintas);
  addBase({
    // --f-borde: borde de los elementos con "border" sin color (gris de Tailwind)
    ":root": { ...f.claro, ...t.claro, "--f-borde": canales(colores.gray[200]) },
    ".dark": { ...f.dark, ...t.dark, "--f-borde": canales(OSCURO.fondos.slate[200]), colorScheme: "dark" },
  });
});
const FONDOS = paleta("f");
const TINTAS = paleta("t");

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  // dark: también funciona con la clase "dark" en <html> (la pone config/tema.js)
  darkMode: "class",
  // Los efectos hover: solo en dispositivos con mouse. En pantallas táctiles,
  // tocar un elemento dejaba el efecto "pegado" hasta tocar otra cosa.
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      // Los valores viven en src/config/colors.js (única fuente de la paleta).
      // Uso: bg-institucional, hover:bg-institucional-dark, text-institucional,
      //      bg-institucional/10, bg-fondo ...
      colors: {
        institucional: INSTITUCIONAL,
        fondo: FONDO,
      },
      // Paleta de fondos y paleta de tintas (ver arriba)
      backgroundColor: FONDOS,
      borderColor: { ...FONDOS, DEFAULT: usa("f-borde") },
      divideColor: { ...FONDOS, DEFAULT: usa("f-borde") },
      ringColor: FONDOS,
      ringOffsetColor: FONDOS,
      gradientColorStops: FONDOS,
      textColor: TINTAS,
      placeholderColor: TINTAS,
      fill: TINTAS,
      stroke: TINTAS,
      outlineColor: TINTAS,
      caretColor: TINTAS,
      accentColor: TINTAS,
      textDecorationColor: TINTAS,

      fontFamily: {
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },

      // Curva de salida marcada para lo que entra o responde a un toque: arranca
      // rápido (respuesta inmediata) y frena suave. Uso: ease-salida
      transitionTimingFunction: {
        salida: "cubic-bezier(0.23, 1, 0.32, 1)",
      },
      // `transition` y `transition-colors` incluyen `scale`, para que el
      // hundimiento al presionar un botón (index.css) también sea suave
      transitionProperty: {
        DEFAULT: "color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter, scale",
        colors: "color, background-color, border-color, text-decoration-color, fill, stroke, scale",
      },

      // Animaciones del sistema: cortas (≤ 0.3 s) y sutiles.
      // Con "reducir movimiento" se cambian por fundidos (ver index.css).
      // Las animaciones terminan en "transform: none": un transform que se queda
      // aplicado haría que ventanas y barras fijas (position: fixed) se
      // posicionen dentro del elemento en lugar de sobre toda la pantalla.
      keyframes: {
        // Entrada de tarjetas
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "none" },
        },
        // Entrada de cada pantalla (solo opacidad, por la misma razón)
        "page-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        // Fondos oscuros de ventanas y fotos que terminan de cargar
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        // Ventanas centradas: crecen un poco desde el centro, sin desplazarse
        modal: {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "none" },
        },
        // Mensajes (errores, avisos, confirmaciones): bajan 4 px al aparecer
        alerta: {
          "0%": { opacity: "0", transform: "translateY(-4px)" },
          "100%": { opacity: "1", transform: "none" },
        },
        // Ícono de "listo" (✓) en las confirmaciones
        check: {
          "0%": { opacity: "0", transform: "scale(0.85)" },
          "100%": { opacity: "1", transform: "none" },
        },
        // Menús desplegables (pequeño zoom desde su botón: usar con origin-*)
        pop: {
          "0%": { opacity: "0", transform: "scale(0.96) translateY(-4px)" },
          "100%": { opacity: "1", transform: "none" },
        },
        // Barras de proporción que crecen desde cero
        "grow-x": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
        // Campana cuando llega un pendiente nuevo
        ring: {
          "0%, 100%": { transform: "rotate(0)" },
          "15%": { transform: "rotate(14deg)" },
          "30%": { transform: "rotate(-12deg)" },
          "45%": { transform: "rotate(8deg)" },
          "60%": { transform: "rotate(-6deg)" },
          "75%": { transform: "rotate(3deg)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.3s cubic-bezier(0.23, 1, 0.32, 1) backwards",
        "page-in": "page-in 0.3s ease-out backwards",
        "fade-in": "fade-in 0.2s ease-out backwards",
        pop: "pop 0.18s cubic-bezier(0.23, 1, 0.32, 1) backwards",
        modal: "modal 0.22s cubic-bezier(0.23, 1, 0.32, 1) backwards",
        alerta: "alerta 0.2s cubic-bezier(0.23, 1, 0.32, 1) backwards",
        check: "check 0.32s cubic-bezier(0.23, 1, 0.32, 1) 0.08s backwards",
        "grow-x": "grow-x 0.6s cubic-bezier(0.22, 1, 0.36, 1) backwards",
        ring: "ring 0.9s ease-in-out",
      },
    },
  },
  plugins: [temas],
};