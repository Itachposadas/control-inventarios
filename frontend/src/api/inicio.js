// src/api/inicio.js
// Página de inicio pública (Configuración del sistema › Página de inicio)
import { request } from "./client";

export const inicioApi = {
  detalle: () => request("/inicio/detalle"),
  guardar: (inicio) => request("/inicio", { method: "PUT", body: { inicio } }),
  original: () => request("/inicio", { method: "PUT", body: { original: true } }),
};
