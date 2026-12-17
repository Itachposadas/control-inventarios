// src/config/pantallas.js
// Cada pantalla diferida y cómo se descarga. App.jsx las carga con lazy() y el
// menú las precarga al pasar el cursor o enfocar una opción: al hacer clic la
// pantalla ya está descargada y abre al instante (el navegador guarda el import).
export const PANTALLAS = {
  AvisoPrivacidad: () => import("../pages/AvisoPrivacidad"),
  AdminDashboard: () => import("../pages/dashboards/AdminDashboard"),
  MecanicoDashboard: () => import("../pages/dashboards/MecanicoDashboard"),
  VehiculosList: () => import("../pages/admin/vehiculos/VehiculosList"),
  VehiculoDetail: () => import("../pages/admin/vehiculos/VehiculoDetail"),
  UsuariosList: () => import("../pages/admin/usuarios/UsuariosList"),
  UsuarioDetail: () => import("../pages/admin/usuarios/UsuarioDetail"),
  SolicitudesList: () => import("../pages/solicitudes/SolicitudesList"),
  FormatoIngreso: () => import("../pages/solicitudes/FormatoIngreso"),
  SolicitudDetail: () => import("../pages/solicitudes/SolicitudDetail"),
  EvidenciaFotografica: () => import("../pages/solicitudes/EvidenciaFotografica"),
  OrdenesForaneas: () => import("../pages/foraneas/OrdenesForaneas"),
  OrdenForanea: () => import("../pages/foraneas/OrdenForanea"),
  PeticionesAreas: () => import("../pages/peticiones/PeticionesAreas"),
  OrdenesCompra: () => import("../pages/ordenes/OrdenesCompra"),
  HistorialServicios: () => import("../pages/historial/HistorialServicios"),
  PrestamoHerramientas: () => import("../pages/herramientas/PrestamoHerramientas"),
  Almacen: () => import("../pages/almacen/Almacen"),
  SistemaPanel: () => import("../pages/dashboards/SistemaPanel"),
  Coordinacion: () => import("../pages/admin/coordinacion/Coordinacion"),
  Logotipos: () => import("../pages/admin/logos/Logotipos"),
  Textos: () => import("../pages/admin/textos/Textos"),
  Modulos: () => import("../pages/admin/modulos/Modulos"),
  Campos: () => import("../pages/admin/campos/Campos"),
  Catalogos: () => import("../pages/admin/catalogos/Catalogos"),
  AvisoEditor: () => import("../pages/admin/aviso/AvisoEditor"),
  Configuracion: () => import("../pages/admin/configuracion/Configuracion"),
  RegistroDirecto: () => import("../pages/solicitudes/RegistroDirecto"),
  Reportes: () => import("../pages/reportes/Reportes"),
  NuevaSolicitud: () => import("../pages/area/NuevaSolicitud"),
  Seguimiento: () => import("../pages/area/Seguimiento"),
  MiCuenta: () => import("../pages/cuenta/MiCuenta"),
  CambiarPassword: () => import("../pages/cuenta/CambiarPassword"),
  Ayuda: () => import("../pages/ayuda/Ayuda"),
  EnConstruccion: () => import("../pages/admin/EnConstruccion"),
};

// Opción del menú → pantalla que abre
const POR_RUTA = {
  "/admin": "AdminDashboard",
  "/admin/solicitudes-areas": "PeticionesAreas",
  "/admin/ordenes-compra": "OrdenesCompra",
  "/admin/vehiculos": "VehiculosList",
  "/admin/historial": "HistorialServicios",
  "/admin/foraneo": "OrdenesForaneas",
  "/admin/usuarios": "UsuariosList",
  "/admin/reportes": "Reportes",
  "/admin/mi-cuenta": "MiCuenta",
  "/admin/ayuda": "Ayuda",
  "/mecanico": "MecanicoDashboard",
  "/mecanico/solicitudes-areas": "PeticionesAreas",
  "/mecanico/registro-directo": "RegistroDirecto",
  "/mecanico/reparaciones": "SolicitudesList",
  "/mecanico/evidencia": "EvidenciaFotografica",
  "/mecanico/foraneo": "OrdenesForaneas",
  "/mecanico/almacen": "Almacen",
  "/mecanico/herramientas": "PrestamoHerramientas",
  "/mecanico/historial": "HistorialServicios",
  "/mecanico/mi-cuenta": "MiCuenta",
  "/mecanico/ayuda": "Ayuda",
  "/sistema": "SistemaPanel",
  "/sistema/usuarios": "UsuariosList",
  "/sistema/coordinacion": "Coordinacion",
  "/sistema/logos": "Logotipos",
  "/sistema/textos": "Textos",
  "/sistema/modulos": "Modulos",
  "/sistema/campos": "Campos",
  "/sistema/catalogos": "Catalogos",
  "/sistema/aviso": "AvisoEditor",
  "/sistema/configuracion": "Configuracion",
  "/sistema/mi-cuenta": "MiCuenta",
  "/sistema/ayuda": "Ayuda",
  "/area": "NuevaSolicitud",
  "/area/seguimiento": "Seguimiento",
  "/area/mi-cuenta": "MiCuenta",
  "/area/ayuda": "Ayuda",
};

// Descarga la pantalla de una ruta del menú. Si falla (sin red), no pasa nada:
// se vuelve a intentar al abrirla.
export function precargar(ruta) {
  const cargar = PANTALLAS[POR_RUTA[ruta]];
  if (cargar) cargar().catch(() => {});
}
