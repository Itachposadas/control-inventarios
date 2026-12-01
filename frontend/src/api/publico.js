// src/api/publico.js
// Consultas que no piden iniciar sesión (página de inicio).
import { request } from "./client";

export const publicoApi = {
  // Etapa de una solicitud por su folio (PET-… o SOL-…)
  seguimiento: (folio) => request(`/publico/seguimiento/${encodeURIComponent(folio)}`, { auth: false }),
};
