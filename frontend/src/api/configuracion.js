// src/api/configuracion.js
// Configuración del sistema: modo de funcionamiento (operación normal o interna).
import { request } from "./client";

export const configuracionApi = {
  // { modo_interno, actualizado_por, actualizado_at, historial (solo admin) }
  obtener: () => request("/configuracion"),
  // Solo admin
  cambiar: (modoInterno) => request("/configuracion", { method: "PUT", body: { modo_interno: modoInterno } }),
  // Sin sesión (página de inicio): { modo_interno }
  publico: () => request("/configuracion/publico", { auth: false }),
};
