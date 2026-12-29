// src/api/solicitudes.js
import { request, toQuery } from "./client";

export const solicitudesApi = {
  // Con `pagina` responde { items, total, pagina, paginas, por_pagina }; sin ella, la lista completa
  listar: ({ q = "", estado = "", prioridad = "", mecanico_id = "", vehiculo_id = "", pagina = "", por_pagina = "" } = {}) =>
    request(`/solicitudes${toQuery({ q, estado, prioridad, mecanico_id, vehiculo_id, pagina, por_pagina })}`),

  obtener: (id) => request(`/solicitudes/${id}`),

  // ─── Pasos del mecánico (cada uno avanza el servicio) ───
  // { fallas, acciones_a_realizar, refacciones: [{cantidad, unidad_medida, concepto}] }
  diagnostico: (id, payload) => request(`/solicitudes/${id}/diagnostico`, { method: "POST", body: payload }),
  // { hoja_no, hoja_total, checklist, observaciones_ingreso }
  ingreso: (id, payload) => request(`/solicitudes/${id}/ingreso`, { method: "POST", body: payload }),
  // { hoja_no, hoja_total } (sale con las refacciones del diagnóstico)
  enviarOrdenCompra: (id, payload) => request(`/solicitudes/${id}/orden-compra`, { method: "POST", body: payload }),
  // { acciones (trabajo realizado), observaciones } → queda entregado
  entrega: (id, payload) => request(`/solicitudes/${id}/entrega`, { method: "POST", body: payload }),

  editar: (id, payload) =>
    request(`/solicitudes/${id}`, { method: "PUT", body: payload }),

  // Solo admin: regresar al paso anterior para corregir
  cambiarEstado: (id, estado, nota = "") =>
    request(`/solicitudes/${id}/estado`, { method: "POST", body: { estado, nota } }),

  eliminar: (id) => request(`/solicitudes/${id}`, { method: "DELETE" }),

  // ─── Registro directo (operación interna, solo parque vehicular) ───
  // Todas las unidades: { areas: [...], vehiculos: [{ id, unidad, placas, noInventario, area, en_taller }] }
  directoVehiculos: ({ q = "", area = "" } = {}) => request(`/solicitudes/directo/vehiculos${toQuery({ q, area })}`),
  // { vehiculo_id, tipo, motivo_ingreso, descripcion_falla, fallas, acciones, observaciones, estado }
  directoCrear: (payload) => request("/solicitudes/directo", { method: "POST", body: payload }),
  directoEditar: (id, payload) => request(`/solicitudes/${id}/directo`, { method: "PUT", body: payload }),

  // ─── Evidencia fotográfica (tipo: "llegada" | "reparacion" | "final") ───
  // onProgreso(porcentaje): avance de la subida, de 0 a 100 (opcional)
  subirFoto: (id, tipo, archivo, onProgreso = null) => {
    const form = new FormData();
    form.append("foto", archivo, archivo.name || `${tipo}.jpg`);
    return request(`/solicitudes/${id}/fotos/${tipo}`, { method: "POST", body: form, onProgreso });
  },

  verFoto: (id, tipo) => request(`/solicitudes/${id}/fotos/${tipo}`, { blob: true }),

  quitarFoto: (id, tipo) => request(`/solicitudes/${id}/fotos/${tipo}`, { method: "DELETE" }),
};
