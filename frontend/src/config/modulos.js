// src/config/modulos.js
// Módulos que el superusuario puede apagar (Configuración del sistema › Módulos).
// Apagado: desaparece de los menús y accesos directos y ya no se registra nada
// en él; lo ya capturado sigue visible en el expediente. Mismas claves que
// backend/modulos.py.
export const MODULOS = [
  {
    clave: "almacen",
    nombre: "Almacén",
    descripcion: "Existencias y movimientos del almacén del taller, y el material que se toma para cada servicio.",
    apagado: "Coordinación deja de ver Almacén y ya no se registra material del almacén en los servicios.",
  },
  {
    clave: "herramientas",
    nombre: "Préstamo de herramientas",
    descripcion: "Catálogo de herramientas y registro de préstamos y devoluciones.",
    apagado: "Coordinación deja de ver Préstamo de herramientas.",
  },
  {
    clave: "foraneo",
    nombre: "Taller foráneo",
    descripcion: "Órdenes de reparación que se mandan a un taller externo (muelles, llantas, transmisión).",
    apagado: "Se oculta Taller foráneo y ya no se crean órdenes nuevas. Las ya hechas siguen en cada servicio.",
  },
  {
    clave: "evidencia",
    nombre: "Evidencia fotográfica",
    descripcion: "Fotos de llegada, reparación y final de cada servicio.",
    apagado: "Ya no se piden fotos para entregar el vehículo. Las fotos ya subidas siguen visibles.",
  },
  {
    clave: "consulta_folio",
    nombre: "Consulta pública de folio",
    descripcion: "Botón “Consultar folio” del inicio, para ver cómo va una solicitud sin iniciar sesión.",
    apagado: "Desaparece el botón “Consultar folio” del inicio.",
  },
];
