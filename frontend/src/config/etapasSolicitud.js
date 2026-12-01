// src/config/etapasSolicitud.js
// Etapas de una solicitud tal como las ve quien la pidió (la cuenta del área o
// la consulta pública por folio): de la solicitud a la entrega, sin los pasos
// internos del taller.
import { plazoDe } from "./espera";

// Etapas que ve el área, de la solicitud a la entrega
export const ETAPAS = ["Enviada", "Recibida en taller", "Diagnóstico", "Reparación", "Entregada"];
// El área no ve los pasos internos (formato de ingreso, orden de compra): cuentan como reparación
const INDICE_SERVICIO = { diagnostico: 2, ingreso: 3, compra: 3, reparacion: 3, entregada: 4 };

// Etapa actual (índice de ETAPAS) o null si la solicitud no procedió o venció
export function etapaDe(p) {
  if (p.estado === "descartada" || p.estado === "vencida") return null;
  if (p.estado === "pendiente") return p.recibida_at ? 1 : 0;  // parque vehicular ya la recibió
  return p.servicio ? INDICE_SERVICIO[p.servicio.estado] ?? 1 : 1;
}

export function situacion(p) {
  const i = etapaDe(p);
  if (p.estado === "vencida") return { texto: "Vencida", tono: "rojo" };
  if (i === null) return { texto: "No procedió", tono: "rojo" };
  if (i === 0) {
    return plazoDe(p.fecha).valor === "por_vencer"
      ? { texto: "Por vencer", tono: "ambar" }
      : { texto: "Esperando la unidad", tono: "azul" };
  }
  if (i === 4) return { texto: "Entregada", tono: "verde" };
  if (p.servicio?.listo) return { texto: "Lista para entregar", tono: "verde" };
  return { texto: "En servicio", tono: "azul" };
}
