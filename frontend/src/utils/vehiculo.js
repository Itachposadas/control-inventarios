// src/utils/vehiculo.js
// Cómo se nombra una unidad en pantalla: "PV-014 · Retroexcavadora 416F".
// El número económico solo no dice qué es; el tipo de unidad es lo que la gente
// reconoce. Sirve para los distintos formatos que manda el backend (catálogo,
// petición, servicio).

export function nombreVehiculo(v) {
  if (!v) return "";
  const base = v.numeroEconomico || v.nombre || v.unidad || v.noInventario || v.no_inventario || "Sin unidad";
  return v.unidad && v.unidad !== base ? `${base} · ${v.unidad}` : base;
}

// Segunda línea: marca, año (modelo) y placas, lo que haya.
export function detalleVehiculo(v, { conPlacas = true } = {}) {
  if (!v) return "";
  return [v.marca, v.modelo, conPlacas && v.placas].filter(Boolean).join(" · ");
}

// Estado de la unidad en el catálogo
export const ESTADO_VEHICULO = {
  activo:        { dot: "bg-emerald-500", text: "text-emerald-700", label: "Activo" },
  mantenimiento: { dot: "bg-amber-500",   text: "text-amber-900",   label: "En mantenimiento" },
  baja:          { dot: "bg-red-500",     text: "text-red-700",     label: "Baja" },
};

// Columnas ordenables: clave → valor con el que se compara
export const ORDEN_VEHICULOS = {
  vehiculo:  (v) => v.numeroEconomico || v.unidad || v.noInventario || "",
  marca:     (v) => `${v.marca || ""} ${v.modelo || ""}`,
  placas:    (v) => v.placas || "",
  area:      (v) => v.area || "",
  estado:    (v) => ESTADO_VEHICULO[v.estado]?.label || "",
  servicios: (v) => v.servicios || 0,
};

export function ordenarVehiculos(lista, { campo, dir }) {
  const valor = ORDEN_VEHICULOS[campo];
  if (!valor) return lista;
  const signo = dir === "desc" ? -1 : 1;
  return [...lista].sort((a, b) => {
    const x = valor(a), y = valor(b);
    const r = typeof x === "number"
      ? x - y
      : String(x).localeCompare(String(y), "es", { numeric: true, sensitivity: "base" });
    return r * signo;
  });
}

// Aviso de mantenimiento preventivo de una unidad del historial
// "Preventivo vencido hace 12 días" / "Toca en 5 días" / "Toca hoy"
export function textoPreventivo(p) {
  if (p.dias < 0) return `Preventivo vencido hace ${-p.dias} ${p.dias === -1 ? "día" : "días"}`;
  if (p.dias === 0) return "Preventivo: toca hoy";
  return `Preventivo en ${p.dias} ${p.dias === 1 ? "día" : "días"}`;
}
