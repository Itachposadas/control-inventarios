// src/config/colors.js
// ─── Paleta del sistema: ÚNICA fuente de los colores ───
// La usan Tailwind (tailwind.config.js → clases como bg-institucional, bg-fondo)
// y el código JavaScript (gráficas, PDF, tarjetas). Para cambiar un tono se
// edita solo aquí.
//
// Contraste revisado con la norma WCAG AA (texto ≥ 4.5:1, íconos ≥ 3:1).

// Guinda institucional (Gobierno). Blanco sobre guinda: 7.6:1 ✓
export const INSTITUCIONAL = {
  DEFAULT: "#9F2241",
  dark: "#7D1A33",   // hover / presionado (blanco encima: 10.2:1 ✓)
  light: "#B83A58",  // degradados y acentos suaves
};

// Fondo general de las pantallas (login y sistema usan el mismo)
export const FONDO = "#F5F7FA";

export const COLORS = {
  institucional: INSTITUCIONAL.DEFAULT,
  institucionalDark: INSTITUCIONAL.dark,
  institucionalSoft: "rgba(159, 34, 65, 0.08)",

  bg: FONDO,
  bgSoft: "#F8FAFC",
  card: "#FFFFFF",
  border: "#E2E8F0",

  textPrimary: "#1E293B",
  textSecondary: "#64748B", // slate-500: 4.8:1 sobre blanco ✓ (slate-400 no pasa)

  // Acentos de íconos e indicadores (≥ 3:1 sobre blanco)
  success: "#16A34A",  // 3.3:1
  warning: "#D97706",  // 3.2:1 (el ámbar #F59E0B anterior: 2.1:1 ✗)
  info: "#2563EB",     // 5.2:1
  error: "#DC2626",    // 4.8:1
};

// Colores de series para gráficas con varias categorías (ej. dona por área).
// Empiezan con el guinda institucional y siguen tonos de una paleta validada:
// distinguibles con daltonismo (ΔE ≥ 9) y con vista normal (ΔE ≥ 22).
// Se asignan en este orden fijo; lo que pase de 6 se agrupa en "Otras".
export const SERIES_GRAFICAS = [
  "#9F2241", // guinda
  "#2A78D6", // azul
  "#EDA100", // amarillo
  "#1BAF7A", // aqua
  "#4A3AA7", // violeta
  "#EB6834", // naranja
];
export const SERIE_OTRAS = "#94A3B8"; // gris neutro para "Otras"

// Colores por estado de solicitud (texto -700 sobre fondo -100: ≥ 4.8:1 ✓;
// el ámbar usa -900: 8.2:1, nivel AAA, porque -700 apenas llegaba a 4.5:1)
export const ESTADO_STYLES = {
  diagnostico: "bg-amber-100 text-amber-900",
  ingreso: "bg-slate-100 text-slate-700",
  compra: "bg-purple-100 text-purple-700",
  reparacion: "bg-blue-100 text-blue-700",
  entregada: "bg-emerald-100 text-emerald-700",
};

// Colores por prioridad
export const PRIORIDAD_STYLES = {
  alta: { dot: "bg-red-500", text: "text-red-700", bg: "bg-red-50" },
  media: { dot: "bg-amber-500", text: "text-amber-900", bg: "bg-amber-50" },
  baja: { dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
};

// ─── Modo oscuro ───
// Tailwind usa dos paletas: la de FONDOS (bg-, border-, divide-, ring-) y la de
// TINTAS (text-, placeholder-, fill-, stroke-, outline-). En modo claro ambas
// valen lo mismo que los colores normales de Tailwind; en modo oscuro los
// fondos se oscurecen y las tintas se aclaran, cada una con su propio tono, así
// un mismo nombre (p. ej. "red-600") sirve de fondo de botón y de texto.
// Solo se listan los tonos que cambian. Contraste revisado (WCAG AA):
// texto ≥ 4.5:1 sobre la superficie y sobre su fondo de color.
export const OSCURO = {
  fondos: {
    fondo: "#0E131B",       // fondo general de las pantallas
    white: "#161D28",       // tarjetas, menús y ventanas (la "hoja" blanca)
    slate: { 50: "#1C2431", 100: "#222B39", 200: "#2D3746", 300: "#3B4657", 400: "#566275", 500: "#6B778A" },
    red: { 50: "#2A1519", 100: "#3B1B21", 200: "#5B2631", 300: "#83303F", 400: "#D14B58" },
    amber: { 50: "#2A2112", 100: "#3A2C12", 200: "#5D4516", 300: "#7C5C19" },
    emerald: { 50: "#0F2920", 100: "#12362A", 200: "#1B4F3D" },
    blue: { 50: "#131F36", 100: "#1A2A49" },
    sky: { 100: "#0F2938" },
    purple: { 100: "#2A2045" },
    yellow: { 50: "#29260F" },
  },
  tintas: {
    // El guinda como texto se aclara a un rosa guinda legible sobre fondo oscuro
    institucional: "#EC8AA3",
    slate: { 300: "#5D697B", 400: "#8794A8", 500: "#9EABBD", 600: "#B5C0CE", 700: "#CBD4DF", 800: "#E2E8F0", 900: "#F1F5F9" },
    red: { 600: "#F87171", 700: "#FCA5A5" },
    amber: { 900: "#FCD34D" },
    emerald: { 500: "#34D399", 600: "#34D399", 700: "#6EE7B7", 800: "#A7F3D0" },
    blue: { 700: "#93C5FD", 800: "#BFDBFE" },
    sky: { 700: "#7DD3FC" },
    purple: { 700: "#C4B5FD" },
  },
};
