// src/config/logos.js
// Logotipos que el administrador puede cambiar en Administración › Logotipos.
// "original" es la imagen de frontend/public que se usa mientras no se suba otra.
export const LOGOS = [
  {
    clave: "ayuntamiento",
    nombre: "Logo del H. Ayuntamiento de Atlacomulco",
    original: "/logo-atlacomulco.png",
    // Versión con letras claras para el modo oscuro: también se puede cambiar
    // en Logotipos (se guarda como otro logotipo, con su propia clave)
    oscuro: {
      clave: "ayuntamiento_oscuro",
      original: "/logo-atlacomulco-oscuro.png",
      recomendacion: "PNG con fondo transparente y letras claras (blancas o grises claras), para que se lea sobre fondo oscuro.",
    },
    usos: "Menú lateral, inicio de sesión, página de inicio, formatos en pantalla y esquina derecha de los documentos PDF.",
    recomendacion: "PNG o JPG horizontal con fondo blanco o transparente.",
  },
  {
    clave: "logotipo_municipal",
    nombre: "Logotipo municipal",
    original: encodeURI("/Logotipo municipal de Atlacomulco.png"),
    usos: "Esquina izquierda de todos los documentos PDF (solicitud, diagnóstico, ingreso, orden de compra, entrega y reporte).",
    recomendacion: "PNG con fondo transparente; se imprime tal como se sube.",
  },
  {
    clave: "gobierno_estado",
    nombre: "Logo del Gobierno del Estado de México",
    original: "/gobierno-estado.png",
    usos: "Inicio de sesión y pie de la página de inicio.",
    recomendacion: "PNG o JPG horizontal con fondo blanco o transparente.",
  },
  {
    clave: "marca_agua",
    nombre: "Marca de agua",
    original: "/atlacomulco-trazo.png",
    usos: "Silueta decorativa de fondo en la página de inicio, el inicio de sesión y el cambio de contraseña.",
    recomendacion: "PNG o WEBP con fondo transparente. Solo se usa la silueta: el color lo pone el sistema.",
    silueta: true,
  },
];

// Imagen original de cada logotipo, incluidas las versiones para modo oscuro
export const ORIGINAL = Object.fromEntries(
  LOGOS.flatMap((l) => [[l.clave, l.original], ...(l.oscuro ? [[l.oscuro.clave, l.oscuro.original]] : [])])
);

// Logotipos que tienen versión para el modo oscuro: clave → clave de su versión oscura
export const VERSION_OSCURA = Object.fromEntries(LOGOS.filter((l) => l.oscuro).map((l) => [l.clave, l.oscuro.clave]));
