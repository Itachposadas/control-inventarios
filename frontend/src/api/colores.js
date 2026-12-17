// src/api/colores.js
// Colores del sistema (Configuración del sistema › Colores)
import { request } from "./client";

export const coloresApi = {
  detalle: () => request("/colores/detalle"),
  guardar: (colores) => request("/colores", { method: "PUT", body: { colores } }),
  original: () => request("/colores", { method: "PUT", body: { original: true } }),
};
