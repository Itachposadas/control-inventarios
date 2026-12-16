// src/config/roles.js

export const ROLES = {
  ADMIN: "admin",
  MECANICO: "mecanico",
  AREA: "area", // cuenta de un área: hace y consulta las solicitudes de su área
  // Configura el sistema (usuarios, logotipos, titular, modo de operación...).
  // No participa en la operación diaria.
  SUPERUSUARIO: "superusuario",
};

// Ruta inicial a la que entra cada rol al loguearse
export const HOME_BY_ROLE = {
  [ROLES.ADMIN]: "/admin",
  [ROLES.MECANICO]: "/mecanico",
  [ROLES.AREA]: "/area",
  [ROLES.SUPERUSUARIO]: "/sistema",
};

// Catálogo de vehículos (solo el admin lo tiene)
export const VEHICULOS_BASE = {
  [ROLES.ADMIN]: "/admin/vehiculos",
};

// Nombre legible del rol (para mostrar en la UI)
export const ROLE_LABEL = {
  [ROLES.ADMIN]: "Administrador",
  [ROLES.MECANICO]: "Coordinación",  // el taller (internamente el rol sigue siendo "mecanico")
  [ROLES.AREA]: "Área",
  [ROLES.SUPERUSUARIO]: "Superusuario",
};

// Color del badge por rol (para la UI)
export const ROLE_COLOR = {
  [ROLES.ADMIN]: "bg-institucional",
  [ROLES.MECANICO]: "bg-emerald-700",
  [ROLES.AREA]: "bg-sky-700",
  [ROLES.SUPERUSUARIO]: "bg-slate-800",
};