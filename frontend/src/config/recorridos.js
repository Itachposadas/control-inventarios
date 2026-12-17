// src/config/recorridos.js
// Recorridos guiados: la primera vez que alguien entra a una pantalla, se
// oscurece el resto y se resalta cada apartado con una burbuja que explica
// para qué sirve. Se pueden repetir con el botón "Recorrido" de la barra superior.
//
// Cada paso apunta a un elemento con el atributo data-tour="...". Si el
// elemento no está en pantalla (por ejemplo, el menú lateral en celular o una
// lista vacía), ese paso se omite.
import { ROLES } from "./roles";

const t = (clave) => `[data-tour="${clave}"]`;

// ─── Para qué sirve cada opción del menú lateral ───
const MENU = {
  // Admin
  "/admin": "Resumen del parque vehicular: unidades en taller, órdenes por atender y el rezago de cada área.",
  "/admin/solicitudes-areas":
    "Las cartas que envían las áreas para pedir servicio. Aquí ves cuáles siguen pendientes, cuáles se atendieron y cuáles vencieron.",
  "/admin/ordenes-compra":
    "Las órdenes que manda parque vehicular después del diagnóstico. Aquí capturas el proveedor y los precios.",
  "/admin/vehiculos": "Catálogo de unidades: dar de alta, editar, cambiar su estado y ver su historial.",
  "/admin/historial": "Los servicios que ha tenido cada unidad, con su gasto y sus formatos para ver o descargar.",
  "/admin/foraneo": "Órdenes de reparación que se mandaron a un taller externo.",
  "/admin/usuarios": "Cuentas del sistema: crear, desactivar, desbloquear o asignar una contraseña nueva.",
  "/admin/reportes": "Reportes del periodo que elijas, listos para descargar en PDF.",
  "/admin/mi-cuenta": "Tus datos y el cambio de tu contraseña.",
  "/admin/ayuda": "Guía paso por paso de cada pantalla y preguntas frecuentes.",

  // Superusuario
  "/sistema": "Cómo está configurado el sistema y acceso a cada apartado.",
  "/sistema/usuarios": "Cuentas del sistema: crear, desactivar, desbloquear o asignar una contraseña nueva.",
  "/sistema/coordinacion":
    "Titular de la {coordinacion}: a quien van dirigidas las cartas y quien autoriza en los formatos.",
  "/sistema/logos": "Logotipos que aparecen en las pantallas y en los PDF.",
  "/sistema/modulos": "Encender o apagar partes del sistema: almacén, herramientas, taller foráneo, fotos y consulta de folio.",
  "/sistema/campos": "Qué datos se piden en cada formulario y cuáles son obligatorios.",
  "/sistema/inicio": "Qué se muestra en la página pública de inicio y con qué textos: barra, portada, pasos y pie.",
  "/sistema/colores": "Color principal (botones, menú, portada) y fondo de las pantallas, con vista previa.",
  "/sistema/aviso": "Texto del aviso de privacidad público y cómo se ve: tipo de letra, tamaños y alineación.",
  "/sistema/catalogos":
    "Listas de los formularios: accesorios del formato de ingreso, talleres foráneos, tipos de servicio y prioridades.",
  "/sistema/textos":
    "Nombres de la coordinación y del ayuntamiento, datos de contacto y pie de página del inicio.",
  "/sistema/configuracion":
    "Modo de funcionamiento: operación normal u operación interna, en la que solo administración y coordinación usan el sistema.",
  "/sistema/mi-cuenta": "Tus datos y el cambio de tu contraseña.",
  "/sistema/ayuda": "Guía de cada apartado de la configuración.",

  // Parque vehicular
  "/mecanico": "Tu panel: solicitudes que están llegando, unidades por recibir, tus vehículos en el taller y lo que sigue en cada uno.",
  "/mecanico/solicitudes-areas":
    "Lo que piden las áreas. Cuando llega la unidad, aquí la atiendes y se abre su servicio.",
  "/mecanico/registro-directo":
    "Solo en operación interna: registras la falla, el diagnóstico y la reparación de una unidad sin solicitud del área.",
  "/mecanico/reparaciones":
    "Los servicios que tienes a tu cargo: diagnóstico, ingreso a taller, orden de compra y entrega.",
  "/mecanico/evidencia": "Las tres fotos de cada reparación: llegada, durante la reparación y final.",
  "/mecanico/foraneo": "Órdenes para mandar una unidad a un taller externo cuando no se puede reparar aquí.",
  "/mecanico/almacen": "Lo que hay guardado en el taller (aceites, anticongelante…): entradas, salidas y existencias.",
  "/mecanico/herramientas": "Préstamo de herramientas: quién se llevó qué y qué falta por regresar.",
  "/mecanico/historial": "Los servicios que ha tenido cada unidad y sus formatos.",
  "/mecanico/mi-cuenta": "Tus datos y el cambio de tu contraseña.",
  "/mecanico/ayuda": "Guía paso por paso de cada pantalla y preguntas frecuentes.",

  // Área
  "/area": "Aquí pides servicio para un vehículo de tu área: eliges la unidad y escribes la falla.",
  "/area/seguimiento": "El avance de las solicitudes de tu área, desde que se envían hasta que se entrega la unidad.",
  "/area/mi-cuenta": "Los datos de la cuenta y el cambio de contraseña.",
  "/area/ayuda": "Guía paso por paso y preguntas frecuentes.",
};

const BIENVENIDA = {
  [ROLES.ADMIN]: "Te mostramos para qué sirve cada apartado del sistema. Puedes saltarte el recorrido cuando quieras.",
  [ROLES.MECANICO]: "Te mostramos para qué sirve cada apartado del taller. Puedes saltarte el recorrido cuando quieras.",
  [ROLES.AREA]:
    "Desde esta cuenta tu área pide servicio para sus vehículos y consulta cómo va. Te mostramos cada apartado.",
  [ROLES.SUPERUSUARIO]:
    "Desde esta cuenta configuras el sistema: usuarios y contraseñas, titular de la coordinación, logotipos, textos, módulos, campos, catálogos y modo de operación. Te mostramos cada apartado.",
};

// Recorrido general: menú lateral y barra superior
export function recorridoGeneral(role, menu = [], secundario = []) {
  return [
    { titulo: "Bienvenido", texto: BIENVENIDA[role] || BIENVENIDA[ROLES.ADMIN] },
    {
      el: t("menu-boton"),
      titulo: "Menú",
      texto: "Aquí abres el menú con todos los apartados del sistema.",
    },
    ...[...menu, ...secundario]
      .filter((m) => MENU[m.to])
      .map((m) => ({ el: t(`menu:${m.to}`), titulo: m.label, texto: MENU[m.to] })),
    {
      el: t("buscador"),
      titulo: "Buscador",
      texto: "Escribe placas, un vehículo o un folio para abrirlo directamente.",
    },
    {
      el: t("campana"),
      titulo: "Avisos",
      texto:
        role === ROLES.AREA
          ? "Te avisa cuando tu vehículo está listo, si una solicitud está por vencer o si no procedió."
          : "Te avisa de lo que tienes pendiente. El número indica cuántos avisos hay.",
    },
    {
      el: t("usuario"),
      titulo: "Tu cuenta",
      texto: "Aquí entras a Mi cuenta y cierras sesión.",
    },
    {
      el: t("recorrido"),
      titulo: "Ver de nuevo",
      texto: "Si necesitas repasar algo, con este botón repites el recorrido de la pantalla en la que estés.",
    },
  ];
}

// ─── Recorridos de cada pantalla ───
const SOLICITUDES_TALLER = [
  {
    el: t("pestanas"),
    titulo: "Estado de las solicitudes",
    texto: "Pendientes: la unidad aún no llega. Atendidas: ya tienen servicio. Descartadas y vencidas: no procedieron.",
  },
  {
    el: t("vigencia"),
    titulo: "Vigencia",
    texto: "El área tiene 12 días para llevar la unidad. En amarillo, las que están por vencer.",
  },
  {
    el: t("filtros"),
    titulo: "Buscar y filtrar",
    texto: "Busca por folio, vehículo, placas o quien solicita, y filtra por área.",
  },
  {
    el: t("tarjeta"),
    titulo: "Una solicitud",
    texto: "La carta del área: la unidad, la falla que presenta y quien la pide.",
  },
];

const SOLICITUDES_ADMIN = [
  ...SOLICITUDES_TALLER,
  {
    el: t("acciones"),
    titulo: "La carta",
    texto: "Con “Ver carta” la abres en otra pestaña y con “Descargar PDF” la guardas en tu equipo.",
  },
];

const SOLICITUDES_MECANICO = [
  ...SOLICITUDES_TALLER,
  {
    el: t("acciones"),
    titulo: "Atender",
    texto:
      "Cuando llegue la unidad, pulsa “Atender” y se abre su servicio. Si no procede, “Descartar” con el motivo. " +
      "También puedes ver o descargar la carta.",
  },
];

const NUEVA_SOLICITUD = [
  {
    el: t("pasos"),
    titulo: "Dos pasos",
    texto: "Primero eliges el vehículo y después escribes la carta con la falla que presenta.",
  },
  {
    el: t("buscar-vehiculo"),
    titulo: "Buscar vehículo",
    texto: "Escribe las placas, la marca o el número de inventario para encontrar la unidad.",
  },
  {
    el: t("lista-vehiculos"),
    titulo: "Vehículos de tu área",
    texto:
      "Pulsa el vehículo que necesita servicio. Si dice “Solicitud pendiente” o “En servicio”, ya tiene una en curso.",
  },
];

const SEGUIMIENTO = [
  {
    el: t("buscar"),
    titulo: "Buscar",
    texto: "Escribe el folio, el vehículo o las placas para encontrar una solicitud.",
  },
  {
    el: t("filtro"),
    titulo: "Filtrar",
    texto: "Muestra todas, solo las que siguen en curso o las que ya concluyeron.",
  },
  {
    el: t("tarjeta"),
    titulo: "Avance",
    texto:
      "Cada solicitud muestra su estado y la línea de etapas: Enviada, Recibida en taller, Diagnóstico, Reparación y Entregada.",
  },
  {
    el: t("carta"),
    titulo: "Carta de solicitud",
    texto: "Con “Ver” abres la carta que envió tu área (desde ahí la imprimes) y con “Descargar PDF” la guardas.",
  },
];

const PANEL_SISTEMA = [
  {
    el: t("estado"),
    titulo: "Cómo está el sistema",
    texto: "El modo de operación actual y el titular vigente de la coordinación.",
  },
  {
    el: t("apartados"),
    titulo: "Apartados",
    texto: "Pulsa uno para cambiar esa parte de la configuración.",
  },
];

const PANEL_ADMIN = [
  {
    el: t("cifras"),
    titulo: "Estado del taller",
    texto: "Las cifras principales del momento. Pulsa una cifra para ir a su detalle.",
  },
  {
    el: t("atencion"),
    titulo: "Requiere atención",
    texto: "Órdenes de compra por atender y solicitudes por vencer. Pulsa una para abrirla.",
  },
  {
    el: t("rezago"),
    titulo: "Rezago de las áreas",
    texto: "Qué áreas dejaron vencer solicitudes en los últimos 30 días. Con 2 o más aparecen como “Reincidente”.",
  },
  {
    el: t("preventivo"),
    titulo: "Mantenimiento preventivo",
    texto: "Unidades que ya deben volver a revisión: 6 meses después de su último servicio.",
  },
  { el: t("actividad"), titulo: "Actividad reciente", texto: "Los últimos movimientos registrados en el sistema." },
  {
    el: t("parque"),
    titulo: "Parque vehicular",
    texto: "Cuántas unidades hay y de qué años. Pulsa “Ver gráficas” para verlas por año de modelo y por área.",
  },
];

const PANEL_MECANICO = [
  {
    el: t("cifras"),
    titulo: "Resumen del día",
    texto: "Solicitudes nuevas, unidades por recibir, las que están por vencer y tus vehículos en el taller. Toca una cifra para ir a su lista.",
  },
  {
    el: t("llegando"),
    titulo: "Solicitudes que están llegando",
    texto: "Lo que acaban de pedir las áreas, la más reciente primero. Cuando llegue la unidad, pulsa “Atender”; con “Ver carta” revisas la solicitud. La campana también te avisa de cada solicitud nueva.",
  },
  {
    el: t("accesos"),
    titulo: "Accesos rápidos",
    texto: "Lo que más usas: solicitudes, tus reparaciones, fotos, herramientas y almacén.",
  },
  {
    el: t("rezago"),
    titulo: "Rezago de las áreas",
    texto: "Solicitudes por vencer (el área no ha traído la unidad) y las áreas que dejaron vencer solicitudes.",
  },
  {
    el: t("mis-vehiculos"),
    titulo: "Mis vehículos en el taller",
    texto: "Las unidades que tienes a tu cargo. Toca una para seguir con su reparación.",
  },
  {
    el: t("preventivo"),
    titulo: "Mantenimiento preventivo",
    texto: "Unidades que ya deben volver a revisión: 6 meses después de su último servicio.",
  },
];

const VEHICULOS = [
  { el: t("filtros"), titulo: "Buscar y filtrar", texto: "Busca por placas, inventario o nombre, y filtra por área o estado." },
  { el: t("nuevo"), titulo: "Nuevo vehículo", texto: "Da de alta una unidad en el catálogo." },
  {
    el: t("lista"),
    titulo: "Unidades",
    texto: "Pulsa una para ver su ficha y su historial; pulsa el título de una columna para ordenar. Una unidad con historial no se elimina: se cambia a “Baja”.",
  },
];

const VEHICULO = [
  { el: t("encabezado"), titulo: "La unidad", texto: "Su estado y los botones para editarla o eliminarla." },
  { el: t("ficha"), titulo: "Ficha técnica", texto: "Marca, modelo, placas, inventario y demás datos del catálogo." },
  {
    el: t("historial"),
    titulo: "Historial de servicios",
    texto: "Todos los servicios de la unidad. Pulsa “Ver servicio” para abrir uno; en cada formato, el nombre lo abre en otra pestaña y la flecha lo descarga.",
  },
];

const USUARIOS = [
  { el: t("filtros"), titulo: "Buscar y filtrar", texto: "Busca por nombre o usuario y filtra por rol o estado." },
  {
    el: t("restablecer"),
    titulo: "Restablecer contraseñas",
    texto: "Pone contraseñas temporales a todas las cuentas de áreas, administración o coordinación y descarga un PDF para entregarlas.",
  },
  { el: t("nuevo"), titulo: "Nuevo usuario", texto: "Crea la cuenta de un mecánico, de un área o de otro administrador." },
  {
    el: t("tabla"),
    titulo: "Cuentas",
    texto: "Con los botones de cada renglón ves el detalle, editas la cuenta, le cambias la contraseña o la eliminas.",
  },
];

const USUARIO = [
  { el: t("perfil"), titulo: "La cuenta", texto: "Nombre, rol y si la cuenta está activa." },
  {
    el: t("datos"),
    titulo: "Datos",
    texto: "Información de la cuenta. Desde Editar cambias sus datos o la desactivas.",
  },
  {
    el: t("cambiar-password"),
    titulo: "Cambiar contraseña",
    texto: "Si olvidó su contraseña, ponle una temporal y entrégasela; al entrar tendrá que cambiarla por una propia.",
  },
];

const ORDENES_COMPRA = [
  {
    el: t("pestanas"),
    titulo: "Por atender y atendidas",
    texto: "Las órdenes que manda parque vehicular después del diagnóstico, separadas por estado.",
  },
  {
    el: t("lista"),
    titulo: "Una orden",
    texto:
      "El vehículo, el diagnóstico y las refacciones. Pulsa “Atender” para capturar el proveedor y los precios; " +
      "el total se calcula solo.",
  },
];

const HISTORIAL = [
  {
    el: t("unidades"),
    titulo: "Unidades con servicio",
    texto: "Búscalas por placas o inventario, filtra por área o por mantenimiento preventivo, y elige una.",
  },
  {
    el: t("ampliar-lista"),
    titulo: "Ampliar lista",
    texto: "Muestra las unidades en una tabla a pantalla completa. Con “Mostrar” eliges cuántas ver por página (25, 50, 100 o todas) para no ir página por página.",
  },
  {
    el: t("expediente"),
    titulo: "Expediente",
    texto: "Cada servicio de la unidad con sus fechas, diagnóstico y refacciones. En cada formato, el nombre lo abre en otra pestaña y la flecha lo descarga en PDF.",
  },
  {
    el: t("ampliar"),
    titulo: "Ampliar",
    texto: "Muestra el expediente a pantalla completa: filtra los servicios por año, estado o texto y velos en tabla; cada renglón se despliega con su detalle. Esc regresa a la lista.",
  },
];

const FORANEAS = [
  { el: t("pestanas"), titulo: "Órdenes", texto: "Las órdenes de reparación en talleres externos, separadas por estado." },
  { el: t("filtros"), titulo: "Buscar", texto: "Busca por folio, vehículo, placas o taller." },
  {
    el: t("nuevo"),
    titulo: "Nueva orden",
    texto: "Cuando una unidad no se puede reparar aquí, elige su ingreso a taller y llena la orden.",
  },
];

const FORANEA = [
  { el: t("datos"), titulo: "Datos de la unidad", texto: "Se toman solos del ingreso a taller." },
  {
    el: t("diagnostico"),
    titulo: "Diagnóstico inicial",
    texto: "La falla y por qué no se pudo reparar en el taller.",
  },
  {
    el: t("taller"),
    titulo: "Taller al que se remite",
    texto: "Escribe el nombre del taller solo en la columna que corresponda: muelles, llantas o transmisión.",
  },
];

const REPARACIONES = [
  { el: t("filtros"), titulo: "Buscar y filtrar", texto: "Busca por folio o vehículo y filtra por etapa o prioridad." },
  {
    titulo: "Tus servicios",
    texto: "Abajo están las unidades a tu cargo. Pulsa una para seguir con el paso que le toca.",
  },
];

const SERVICIO = [
  {
    el: t("encabezado"),
    titulo: "El servicio",
    texto: "La unidad, la etapa en la que va y la carta de solicitud que envió el área.",
  },
  {
    el: t("que-sigue"),
    titulo: "¿Qué sigue?",
    texto: "Te dice el siguiente paso del servicio y tiene el botón para hacerlo.",
  },
  {
    el: t("diagnostico"),
    titulo: "Los pasos",
    texto:
      "El servicio sigue este orden: diagnóstico, formato de ingreso, orden de compra, evidencia fotográfica y entrega.",
  },
  { el: t("avance"), titulo: "Avance", texto: "Qué pasos ya están hechos y cuáles faltan." },
  {
    el: t("administracion"),
    titulo: "Administración",
    texto: "El costo del servicio, el mecánico asignado y el botón para regresarlo a un paso anterior.",
  },
  { el: t("bitacora"), titulo: "Bitácora", texto: "Quién hizo cada movimiento del servicio y cuándo." },
];

const INGRESO = [
  {
    el: t("datos"),
    titulo: "Datos de la unidad",
    texto: "Se llenan solos desde el catálogo. Si alguno está mal, avisa al administrador.",
  },
  {
    el: t("checklist"),
    titulo: "Accesorios y herramientas",
    texto: "Marca SI o NO en cada concepto según como llega la unidad.",
  },
  {
    el: t("observaciones"),
    titulo: "Observaciones",
    texto: "Anota lo que falte o esté dañado y pulsa “Registrar ingreso”.",
  },
];

const EVIDENCIA = [
  { el: t("unidades"), titulo: "Unidades en reparación", texto: "Elige el vehículo al que le vas a tomar las fotos." },
  {
    el: t("fotos"),
    titulo: "Las tres fotos",
    texto: "Llegada, durante la reparación y final. Con las tres listas pasas al formato de entrega.",
  },
];

const ALMACEN = [
  {
    el: t("pestanas"),
    titulo: "Existencias y movimientos",
    texto: "Lo que hay guardado y el registro de entradas, salidas y ajustes.",
  },
  {
    el: t("botones"),
    titulo: "Agregar y registrar",
    texto: "“Nuevo material” agrega un producto al almacén; “Registrar entrada” suma lo que llegó.",
  },
  {
    titulo: "Usar material",
    texto: "El material que usas en una unidad se descuenta desde su servicio, en “Material del almacén”.",
  },
];

const HERRAMIENTAS = [
  {
    el: t("pestanas"),
    titulo: "Préstamos",
    texto: "Prestadas: lo que falta por regresar. Devueltas: el historial. Catálogo: registrar herramientas o quitar las que ya no están.",
  },
  { el: t("nuevo"), titulo: "Nuevo préstamo", texto: "Escribe quién se lleva las herramientas y cuántas piezas." },
  {
    el: t("lista"),
    titulo: "Préstamos activos",
    texto: "Cuando regresen, pulsa “Devolvió todo” o “Devolvió algunas” si faltan piezas.",
  },
];

const REPORTES = [
  { el: t("filtros"), titulo: "Periodo y área", texto: "Elige de qué fechas y de qué área quieres el reporte." },
  { el: t("descargar"), titulo: "Descargar", texto: "Genera el reporte en PDF o en Excel con lo que tienes filtrado." },
  { el: t("cifras"), titulo: "Resumen del periodo", texto: "Servicios, gasto y solicitudes del periodo elegido." },
  { el: t("inventario"), titulo: "Inventario", texto: "Cómo está el parque vehicular hoy, sin importar el periodo." },
];

const COORDINACION = [
  {
    el: t("titular"),
    titulo: "Titular actual",
    texto: "A esta persona van dirigidas las cartas de las áreas y aparece como quien autoriza en los formatos.",
  },
  {
    el: t("historial"),
    titulo: "Historial",
    texto: "Quién ha estado a cargo. Los documentos anteriores conservan al titular de su fecha.",
  },
];

const LOGOTIPOS = [
  {
    el: t("logos"),
    titulo: "Logotipos",
    texto: "Sube la imagen nueva de cada logotipo. Puedes volver a la original cuando quieras.",
  },
];

const TEXTOS = [
  {
    el: t("textos-nombres"),
    titulo: "Nombres",
    texto: "Cómo se llaman el sistema, la coordinación y el ayuntamiento. Se cambian en todas las pantallas y en los PDF.",
  },
  {
    el: t("textos-contacto"),
    titulo: "Datos de contacto",
    texto: "Dirección y teléfonos del pie de los formatos y de las órdenes de compra.",
  },
  {
    el: t("textos-pie"),
    titulo: "Pie de página del inicio",
    texto: "Un texto adicional para el final de la página de inicio. Abajo ves cómo queda antes de guardar.",
  },
  {
    el: t("guardar"),
    titulo: "Guardar",
    texto: "Los cambios se aplican al guardar. Con “Usar el original” regresas cualquier texto a como estaba.",
  },
];

const MODULOS_SISTEMA = [
  {
    el: t("modulos"),
    titulo: "Módulos",
    texto: "Cada interruptor enciende o apaga una parte del sistema. Al apagarla desaparece de los menús; lo ya capturado no se borra.",
  },
];

const CAMPOS_FORMULARIO = [
  {
    el: t("formulario"),
    titulo: "Campos de cada formulario",
    texto: "Elige si cada dato es obligatorio, opcional u oculto. Ocultar un campo no borra lo que ya estaba guardado.",
  },
  {
    el: t("guardar"),
    titulo: "Guardar",
    texto: "Los formularios cambian al guardar. Abajo de cada formulario ves los campos que siempre son obligatorios.",
  },
];

const CATALOGOS = [
  {
    el: t("checklist"),
    titulo: "Accesorios y herramientas",
    texto: "Renombra, ordena, agrega o desactiva conceptos del formato de ingreso. Los ya guardados no se borran: se desactivan.",
  },
  {
    el: t("listas"),
    titulo: "Otras listas",
    texto: "Talleres foráneos, tipos de servicio y prioridades: aquí solo se cambia el nombre que se muestra.",
  },
  {
    el: t("guardar"),
    titulo: "Guardar",
    texto: "Los cambios se aplican al guardar, en los formularios y en los PDF que se generen desde ese momento.",
  },
];

const PAGINA_INICIO = [
  {
    el: t("barra"),
    titulo: "Barra de navegación",
    texto: "Muestra u oculta la barra completa o cada enlace: Cómo funciona, Aviso de privacidad, Consultar folio e Ingresar.",
  },
  {
    el: t("portada"),
    titulo: "Portada",
    texto: "Edita el título, subtítulo y nota; oculta la etiqueta, los iconos, el logotipo de fondo o los botones.",
  },
  {
    el: t("como-funciona"),
    titulo: "Cómo funciona",
    texto: "Edita, agrega u ordena los pasos y elige el icono de cada uno. También puedes ocultar toda la sección.",
  },
  { el: t("pie"), titulo: "Pie de página", texto: "Muestra u oculta los logotipos, el enlace al aviso y la leyenda de derechos." },
  { el: t("guardar"), titulo: "Guardar", texto: "Los cambios se ven en la página pública al guardar." },
];

const COLORES = [
  {
    el: t("principal"),
    titulo: "Color principal",
    texto: "Elige uno de los colores listos o cualquier otro. Debe ser oscuro para que el texto blanco de los botones se lea.",
  },
  { el: t("fondo"), titulo: "Fondo", texto: "El color detrás de las tarjetas; debe ser claro." },
  { el: t("vista-previa"), titulo: "Vista previa", texto: "Así se verán el inicio y las pantallas, antes de guardar." },
  { el: t("guardar"), titulo: "Guardar", texto: "Al guardar se aplican en todo el sistema. “Usar los originales” regresa al guinda." },
];

const AVISO_PRIVACIDAD = [
  {
    el: t("estilo"),
    titulo: "Presentación",
    texto: "Elige el tipo de letra, el tamaño del texto y de los títulos, y si el texto va justificado.",
  },
  {
    el: t("secciones"),
    titulo: "Secciones",
    texto: "Edita el título y el texto de cada sección; ordénalas con las flechas, agrega o quita. Un renglón que empieza con “- ” se vuelve lista.",
  },
  {
    el: t("vista-previa"),
    titulo: "Vista previa",
    texto: "Así se verá el aviso en la página pública, mientras escribes.",
  },
  {
    el: t("guardar"),
    titulo: "Guardar",
    texto: "Los cambios se publican al guardar. “Usar el original” regresa el texto y la presentación de fábrica.",
  },
];

const CONFIGURACION = [
  {
    el: t("modo"),
    titulo: "Modo de funcionamiento",
    texto: "Aquí activas o desactivas la operación interna. Al activarla, las cuentas de área no pueden entrar.",
  },
  {
    el: t("cambiar"),
    titulo: "Cambiar de modo",
    texto: "Se pide confirmación. Al volver a la operación normal no se pierde ningún registro.",
  },
  { el: t("historial"), titulo: "Historial", texto: "Quién activó o desactivó la operación interna y cuándo." },
];

const REGISTRO_DIRECTO = [
  {
    el: t("unidad"),
    titulo: "Elige la unidad",
    texto: "Filtra por área o busca por placas, inventario o nombre. “Ampliar” muestra todas en una tabla con más datos.",
  },
  {
    el: t("registro"),
    titulo: "Registro de la unidad",
    texto: "Motivo de ingreso, falla, diagnóstico, reparación y observaciones. La fecha y hora se guardan solas.",
  },
  {
    el: t("estado-unidad"),
    titulo: "Estado de la unidad",
    texto: "Mientras siga en el taller puedes volver a completarlo. Al marcarla como entregada, el registro se cierra.",
  },
];

const MI_CUENTA = [
  { el: t("informacion"), titulo: "Tus datos", texto: "Usuario, rol y correo de la cuenta." },
  {
    el: t("password"),
    titulo: "Cambiar contraseña",
    texto: "Escribe tu contraseña actual y la nueva: al menos 8 caracteres, con letras y números.",
  },
];

const AYUDA = [
  { el: t("guia"), titulo: "Guía", texto: "Cada tarjeta explica una tarea paso por paso." },
  { el: t("preguntas"), titulo: "Preguntas frecuentes", texto: "Contraseña olvidada, cuenta bloqueada y otras dudas." },
];

// Rutas con número (/admin/vehiculos/12) se buscan con expresión regular
const RECORRIDOS = [
  ["/admin", PANEL_ADMIN],
  ["/mecanico", PANEL_MECANICO],
  ["/area", NUEVA_SOLICITUD],
  ["/area/seguimiento", SEGUIMIENTO],
  ["/admin/solicitudes-areas", SOLICITUDES_ADMIN],
  ["/mecanico/solicitudes-areas", SOLICITUDES_MECANICO],
  ["/admin/ordenes-compra", ORDENES_COMPRA],
  ["/admin/vehiculos", VEHICULOS],
  [/^\/admin\/vehiculos\/\d+$/, VEHICULO],
  [/^\/(admin|sistema)\/usuarios$/, USUARIOS],
  [/^\/(admin|sistema)\/usuarios\/\d+$/, USUARIO],
  [/^\/(admin|mecanico)\/historial$/, HISTORIAL],
  [/^\/(admin|mecanico)\/foraneo$/, FORANEAS],
  [/^\/(admin|mecanico)\/foraneo\/[^/]+$/, FORANEA],
  ["/admin/reportes", REPORTES],
  ["/sistema", PANEL_SISTEMA],
  ["/sistema/coordinacion", COORDINACION],
  ["/sistema/logos", LOGOTIPOS],
  ["/sistema/textos", TEXTOS],
  ["/sistema/modulos", MODULOS_SISTEMA],
  ["/sistema/campos", CAMPOS_FORMULARIO],
  ["/sistema/catalogos", CATALOGOS],
  ["/sistema/inicio", PAGINA_INICIO],
  ["/sistema/colores", COLORES],
  ["/sistema/aviso", AVISO_PRIVACIDAD],
  ["/sistema/configuracion", CONFIGURACION],
  [/^\/mecanico\/registro-directo(\/\d+)?$/, REGISTRO_DIRECTO],
  [/^\/admin\/solicitudes\/\d+$/, SERVICIO],
  ["/mecanico/reparaciones", REPARACIONES],
  [/^\/mecanico\/reparaciones\/\d+$/, SERVICIO],
  [/^\/mecanico\/reparaciones\/\d+\/ingreso$/, INGRESO],
  ["/mecanico/evidencia", EVIDENCIA],
  ["/mecanico/almacen", ALMACEN],
  ["/mecanico/herramientas", HERRAMIENTAS],
  [/^\/(admin|mecanico|area|sistema)\/mi-cuenta$/, MI_CUENTA],
  [/^\/(admin|mecanico|area|sistema)\/ayuda$/, AYUDA],
];

export function recorridoDePantalla(ruta) {
  const hallado = RECORRIDOS.find(([r]) => (typeof r === "string" ? r === ruta : r.test(ruta)));
  return hallado ? hallado[1] : [];
}

// Para el registro de "ya lo vio": las rutas con número cuentan como una sola pantalla
export function claveDePantalla(ruta) {
  return ruta.replace(/\/\d+(?=\/|$)/g, "/:id");
}

// Pantalla de inicio de cada rol: ahí arranca el recorrido general
export const INICIO = ["/admin", "/mecanico", "/area", "/sistema"];
