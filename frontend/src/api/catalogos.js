// src/api/catalogos.js
// Catálogos y listas (Configuración del sistema › Catálogos)
import { request } from "./client";

export const catalogosApi = {
  detalle: () => request("/catalogos/detalle"),
  guardar: (valores) => request("/catalogos", { method: "PUT", body: valores }),
};
