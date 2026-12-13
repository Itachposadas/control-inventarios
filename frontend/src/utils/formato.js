// src/utils/formato.js
// Formatos de texto y fecha que se usan en todo el sistema (una sola versión de
// cada uno, para que las fechas se vean igual en todas las pantallas).

// El backend manda las fechas en UTC sin la "Z" final: se agrega para que el
// navegador las convierta a la hora local.
export const aFecha = (iso) => new Date(iso.endsWith("Z") ? iso : `${iso}Z`);

// "13 dic 2026, 05:12 p.m."
export function fechaHora(iso, vacio = "—") {
  if (!iso) return vacio;
  return aFecha(iso).toLocaleString("es-MX", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

// Para buscar sin importar acentos ni mayúsculas: "Ñandú Público" → "ñandu publico"
export const normalizar = (t) =>
  (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
