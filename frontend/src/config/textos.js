// src/config/textos.js
// Textos institucionales que el superusuario cambia en Configuración del sistema ›
// Textos institucionales. Aquí están los originales (se usan mientras carga o
// si no se cambiaron). Deben coincidir con backend/textos.py.
export const TEXTOS_ORIGINALES = {
  nombre_sistema: "Sistema de Control de Parque Vehicular",
  coordinacion: "Coordinación de Parque Vehicular",
  ayuntamiento: "H. Ayuntamiento de Atlacomulco",
  gobierno: "Gobierno Municipal de Atlacomulco",
  municipio: "Municipio de Atlacomulco",
  municipio_corto: "Atlacomulco",
  administracion: "Administración 2025–2027",
  lugar: "Atlacomulco de Fabela, Méx.",
  direccion: "Palacio Municipal S/n, Col. Centro",
  localidad: "Atlacomulco de Fabela, Estado de México",
  codigo_postal: "50450",
  telefono: "(712)1220333, 7122020200",
  pie_texto: "",
};

// Cómo se presentan en la pantalla del superusuario, por grupo
export const GRUPOS_TEXTOS = [
  {
    id: "nombres",
    titulo: "Nombres",
    subtitulo: "Aparecen en el inicio, el login, el menú, los formatos PDF y el aviso de privacidad",
    campos: [
      { clave: "nombre_sistema", etiqueta: "Nombre del sistema", ayuda: "Título del inicio y del aviso de privacidad." },
      { clave: "coordinacion", etiqueta: "Nombre de la coordinación", ayuda: "Menú, login, formatos y mensajes para las áreas." },
      { clave: "ayuntamiento", etiqueta: "Nombre del ayuntamiento", ayuda: "Encabezado del inicio, pie de página y aviso de privacidad." },
      { clave: "gobierno", etiqueta: "Gobierno municipal", ayuda: "Línea superior del título del inicio." },
      { clave: "municipio", etiqueta: "Municipio", ayuda: "Encabezado de los formatos PDF y de la orden de compra." },
      { clave: "municipio_corto", etiqueta: "Municipio (nombre corto)", ayuda: "Debajo del nombre de la coordinación en el menú y el login." },
      { clave: "administracion", etiqueta: "Periodo de la administración", ayuda: "Pie de página del inicio." },
    ],
  },
  {
    id: "contacto",
    titulo: "Datos de contacto",
    subtitulo: "Pie de los formatos PDF y “Datos del cliente” de las órdenes de compra",
    campos: [
      { clave: "direccion", etiqueta: "Dirección" },
      { clave: "localidad", etiqueta: "Localidad y estado" },
      { clave: "codigo_postal", etiqueta: "Código postal", max: 10 },
      { clave: "telefono", etiqueta: "Teléfonos" },
      { clave: "lugar", etiqueta: "Lugar para la fecha de las cartas", ayuda: "Se escribe antes de la fecha: “… a 16 de diciembre de 2026”." },
    ],
  },
  {
    id: "pie",
    titulo: "Pie de página del inicio",
    subtitulo: "Lo que se ve al final de la página de inicio y del aviso de privacidad",
    campos: [
      {
        clave: "pie_texto",
        etiqueta: "Texto adicional",
        ayuda: "Opcional. Por ejemplo, el horario de atención. Si lo dejas vacío no se muestra.",
        opcional: true,
        max: 300,
      },
    ],
  },
];

// Pie de los PDF armado con los datos de contacto
export const piePdf = (t) =>
  `${t.direccion}, ${t.localidad}. C. P. ${t.codigo_postal}, Tel. /Fax: ${t.telefono}`;
