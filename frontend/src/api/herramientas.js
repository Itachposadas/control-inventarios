// src/api/herramientas.js
// Préstamo de herramientas: catálogo y préstamos a mecánicos.
import { request, toQuery } from "./client";

export const herramientasApi = {
  // Catálogo
  listar: () => request("/herramientas"),

  // Herramientas dadas de baja (perdidas, rotas…)
  bajas: () => request("/herramientas?bajas=1"),

  crear: (payload) => request("/herramientas", { method: "POST", body: payload }),

  editar: (id, payload) => request(`/herramientas/${id}`, { method: "PUT", body: payload }),

  // Quita una herramienta: si nunca se prestó se borra; si tiene historial se da de baja.
  // Responde { baja: true|false }.
  eliminar: (id, motivo = "") => request(`/herramientas/${id}`, { method: "DELETE", body: { motivo } }),

  reactivar: (id) => request(`/herramientas/${id}/reactivar`, { method: "POST" }),

  // Préstamos: estado "activos" o "devueltos"
  prestamos: ({ estado = "activos" } = {}) =>
    request(`/herramientas/prestamos${toQuery({ estado })}`),

  prestar: (payload) => request("/herramientas/prestamos", { method: "POST", body: payload }),

  // items: [{ id, cantidad }] con lo que regresó; sin items se devuelve todo
  devolver: (id, items) =>
    request(`/herramientas/prestamos/${id}/devolver`, {
      method: "POST",
      body: items ? { items } : {},
    }),
};
