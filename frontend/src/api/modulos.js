// src/api/modulos.js
// Módulos del sistema (Configuración del sistema › Módulos)
import { request } from "./client";

export const modulosApi = {
  detalle: () => request("/modulos/detalle"),
  guardar: (valores) => request("/modulos", { method: "PUT", body: valores }),
};
