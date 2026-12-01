// src/api/publico.js
// Consultas que no piden iniciar sesión (página de inicio).
import { request } from "./client";

export const publicoApi = {
  // Etapa de una solicitud por su folio (PET-… o SOL-…). Con el código de
  // consulta de la carta también regresa el área y el vehículo.
  seguimiento: (folio, codigo = "") =>
    request(
      `/publico/seguimiento/${encodeURIComponent(folio)}${codigo ? `?codigo=${encodeURIComponent(codigo)}` : ""}`,
      { auth: false }
    ),
};
