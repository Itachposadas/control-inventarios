// src/utils/transicion.js
// Espera mínima de la pantalla de transición (al ingresar y al cerrar sesión),
// para que la animación se alcance a ver y no sea un parpadeo.
export const DURACION_TRANSICION = 1200;
export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
