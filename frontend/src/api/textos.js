// src/api/textos.js
// Textos institucionales (Configuración del sistema › Textos institucionales)
import { request } from "./client";

export const textosApi = {
  detalle: () => request("/textos/detalle"),
  guardar: (valores) => request("/textos", { method: "PUT", body: valores }),
};
