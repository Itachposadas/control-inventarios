// src/config/campos.js
// Campos de formularios que el superusuario configura (Configuración del sistema ›
// Campos de formularios). Mismas claves y predeterminados que backend/campos.py.
//   obligatorio: se pide y no se puede dejar vacío
//   opcional:    se pide, pero puede quedar vacío
//   oculto:      ya no aparece en el formulario (lo ya guardado se conserva)
export const MODOS_CAMPO = [
  { value: "obligatorio", label: "Obligatorio" },
  { value: "opcional", label: "Opcional" },
  { value: "oculto", label: "Oculto" },
];

export const FORMULARIOS = [
  {
    clave: "vehiculo",
    nombre: "Alta y edición de vehículos",
    descripcion: "Lo llena administración al registrar o editar una unidad.",
    fijos: ["No. de inventario", "Área", "Estado"],
    campos: [
      { clave: "numero_economico", nombre: "No. económico", predeterminado: "opcional" },
      { clave: "placas", nombre: "Placas", predeterminado: "opcional" },
      { clave: "unidad", nombre: "Tipo de unidad", predeterminado: "opcional" },
      { clave: "marca", nombre: "Marca", predeterminado: "opcional" },
      { clave: "modelo", nombre: "Año (modelo)", predeterminado: "opcional" },
      { clave: "color", nombre: "Color", predeterminado: "opcional" },
      { clave: "descripcion", nombre: "Descripción", predeterminado: "opcional" },
      { clave: "serie", nombre: "No. de serie", predeterminado: "opcional" },
      { clave: "no_motor", nombre: "No. de motor", predeterminado: "opcional" },
      { clave: "np", nombre: "No. progresivo", predeterminado: "opcional" },
    ],
  },
  {
    clave: "solicitud",
    nombre: "Solicitud de servicio del área",
    descripcion: "La carta que envía cada área para pedir servicio.",
    fijos: ["Vehículo", "Falla que presenta la unidad"],
    campos: [
      { clave: "solicitante_nombre", nombre: "Nombre completo de quien solicita", predeterminado: "obligatorio" },
    ],
  },
];

export const CAMPOS_PREDETERMINADOS = Object.fromEntries(
  FORMULARIOS.map((f) => [f.clave, Object.fromEntries(f.campos.map((c) => [c.clave, c.predeterminado]))])
);
