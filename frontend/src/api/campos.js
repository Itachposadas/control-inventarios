// src/api/campos.js
// Campos de formularios (Configuración del sistema › Campos de formularios)
import { request } from "./client";

export const camposApi = {
  detalle: () => request("/campos/detalle"),
  guardar: (valores) => request("/campos", { method: "PUT", body: valores }),
};
