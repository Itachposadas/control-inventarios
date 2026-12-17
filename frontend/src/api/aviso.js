// src/api/aviso.js
// Aviso de privacidad (Configuración del sistema › Aviso de privacidad)
import { request } from "./client";

export const avisoApi = {
  obtener: () => request("/aviso"),
  detalle: () => request("/aviso/detalle"),
  guardar: (aviso) => request("/aviso", { method: "PUT", body: { aviso } }),
  original: () => request("/aviso", { method: "PUT", body: { original: true } }),
};
