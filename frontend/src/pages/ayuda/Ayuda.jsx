// src/pages/ayuda/Ayuda.jsx
// Guía rápida según el rol del usuario.
import { useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { menusForRole } from "../../config/menus";
import { ROLES } from "../../config/roles";
import { conTextos, useTextos } from "../../utils/textos";
import {
  ClipboardPlus, Stethoscope, CheckCircle2, History, Car, Camera, ClipboardCheck, ClipboardList,
  DollarSign, Undo2, UserCog, Users, ChevronDown, LifeBuoy, Truck, Hammer, ShoppingCart, Package, UserCheck,
  Image, Settings, Type, ToggleRight, ListChecks, BookOpen, FileText, PanelsTopLeft, Palette,
} from "lucide-react";

const GUIA_MECANICO = [
  {
    icon: <ClipboardCheck size={20} />,
    titulo: "1. Recibir la solicitud",
    pasos: [
      "Las áreas piden servicio desde su cuenta. En tu Inicio, “Solicitudes que están llegando” muestra las más recientes (las de las últimas 24 horas dicen “Nueva”) y la campana te avisa de cada una.",
      "En Solicitudes ves todas: las que están más cerca de vencer aparecen primero. Si la unidad no llega en 12 días, la solicitud se cierra sola.",
      "En Inicio, “Rezago de las áreas” muestra las solicitudes por vencer (el área no ha traído la unidad) y qué áreas dejaron vencer solicitudes en los últimos 30 días. La campana también te avisa de las que están por vencer.",
      "Cada solicitud es una carta del área con la unidad, la falla que presenta y el nombre de quien la pide. Con “Descargar PDF” la guardas en tu equipo.",
      "Cuando llegue la unidad, pulsa “Atender” y luego “Atender y abrir servicio”. Se abre el servicio de la unidad.",
      "Pulsa “Continuar con el diagnóstico”.",
    ],
    nota: "Si una solicitud no procede, pulsa “Descartar” y escribe el motivo. En cada servicio, el recuadro “¿Qué sigue?” te dice qué hacer y tiene el botón para hacerlo.",
  },
  {
    icon: <Stethoscope size={20} />,
    titulo: "2. Diagnóstico",
    pasos: [
      "Escribe el diagnóstico de fallas presentadas: tu opinión o el estado actual del vehículo.",
      "Escribe las acciones a realizar / observaciones: qué trabajo de reparación o ajuste requiere.",
      "Arriba ves la falla que reportó el área, como referencia.",
      "En “Refacciones a utilizar” agrega las piezas que hay que comprar (cantidad, unidad de medida y descripción) con “Agregar refacción”. Son las que irán en la orden de compra.",
      "Pulsa “Guardar diagnóstico y continuar”.",
    ],
    nota: "Si no se necesita comprar ninguna pieza, deja la lista vacía: no se hace orden de compra.",
  },
  {
    icon: <ClipboardList size={20} />,
    titulo: "3. Formato de ingreso a taller",
    pasos: [
      "Los datos del vehículo se llenan solos desde el catálogo (si alguno está mal, avisa al administrador).",
      "Revisa la hoja (ej. hoja 1 de 1) y marca SI o NO en los 40 conceptos de accesorios y herramientas.",
      "Escribe las observaciones (ej. “No trae faros delanteros”) y pulsa “Registrar ingreso”.",
    ],
  },
  {
    icon: <ShoppingCart size={20} />,
    titulo: "4. Orden de compra",
    pasos: [
      "En el servicio aparece la orden de compra con las refacciones del diagnóstico.",
      "Revisa la hoja (ej. hoja 1 de 1) y pulsa “Enviar a administración”. El formato ya lleva el nombre del coordinador de parque vehicular en “Autorizó”.",
      "Administración captura el proveedor y los precios. Cuando la atiende, el servicio pasa a Reparación.",
    ],
    nota: "Con “Descargar PDF” guardas el formato de la orden de compra.",
  },
  {
    icon: <Camera size={20} />,
    titulo: "5. Evidencia fotográfica",
    pasos: [
      "Ya en Reparación, entra a Evidencia fotográfica y elige el vehículo.",
      "Toma las 3 fotos: llegada, reparación (mientras cambias la pieza) y final (ya reparado).",
      "Cuando estén las 3, pulsa “Ir al formato de entrega”: te lleva directo a llenarlo.",
    ],
  },
  {
    icon: <CheckCircle2 size={20} />,
    titulo: "6. Formato de entrega",
    pasos: [
      "En el servicio, el formato de entrega ya trae los datos de la unidad y las fechas de recepción y entrega.",
      "Escribe el operador de la unidad (opcional), describe el trabajo realizado y escribe tus observaciones.",
      "Pulsa “Guardar y entregar vehículo” y confirma. El vehículo queda entregado y activo.",
    ],
    nota: "Con “Descargar PDF” guardas el formato de entrega para imprimirlo. Si hay que corregir algo, pídele al administrador que regrese el servicio.",
  },
  {
    icon: <Truck size={20} />,
    titulo: "Taller foráneo",
    pasos: [
      "Si la unidad no se puede reparar aquí, abre su servicio y pulsa “Generar orden foránea” (o ve a Taller foráneo → Nueva orden y elige el ingreso).",
      "Los datos del vehículo se toman solos del ingreso a taller.",
      "Escribe el diagnóstico inicial: la falla y por qué no se pudo reparar en el taller del área.",
      "En “Taller al que se remite” escribe el nombre del taller solo en la columna que corresponda: muelles, llantas o transmisión.",
    ],
    nota: "Puedes corregir o eliminar la orden mientras la unidad siga en el taller.",
  },
  {
    icon: <Hammer size={20} />,
    titulo: "Préstamo de herramientas",
    pasos: [
      "En Préstamo de herramientas → Catálogo están las herramientas del taller y cuántas piezas hay de cada una. Ahí puedes registrar, editar o quitar herramientas.",
      "Si una herramienta se perdió o ya no sirve, pulsa “Quitar” y anota el motivo: si ya se había prestado queda “dada de baja” (su historial se conserva) y la puedes reactivar desde “Dadas de baja”.",
      "Cuando un mecánico pida herramientas, ve a la pestaña Prestadas y pulsa “Nuevo préstamo”: escribe el nombre del mecánico y elige las herramientas y la cantidad. Si la herramienta no está en la lista, regístrala ahí mismo con “¿No está la herramienta? Regístrala”.",
      "Cuando las regrese, pulsa “Devolvió todo”. Si solo regresó algunas, pulsa “Devolvió algunas”, marca las que entregó (y cuántas piezas) y confirma: lo que falta queda como Pendiente.",
      "Cuando ya regresó todo, el préstamo pasa a la pestaña Devueltas.",
      "Para saber quién tiene una herramienta, búscala por nombre en Prestadas o en Catálogo (columna “La tiene”).",
    ],
    nota: "No se puede prestar más piezas de las disponibles; el catálogo muestra cuántas quedan.",
  },
  {
    icon: <Package size={20} />,
    titulo: "Almacén",
    pasos: [
      "En Almacén → Existencias ves lo que hay guardado (aceites, anticongelante, etc.) y cuánto queda de cada uno.",
      "Para agregar un material, pulsa “Nuevo material”: escribe el nombre, la unidad (Litro, Barril, Pieza…) y, si quieres, lo que hay hoy como existencia inicial y la cantidad con la que debe avisar que se está acabando.",
      "Cuando llegue material, pulsa “Registrar entrada” y escribe la cantidad (por ejemplo, un barril de 208 litros).",
      "Cuando uses material en una unidad, ábrela en Mis reparaciones y, en “Material del almacén”, pulsa “Usar del almacén”. Si sobró, regrésalo con el botón de devolver.",
      "Si al contar el almacén la cantidad no coincide, usa el botón de ajustar y escribe el motivo (conteo, derrame, merma).",
    ],
    nota: "Las piezas que se compran para un servicio siguen por la orden de compra; el almacén es para lo que ya está guardado en el taller.",
  },
  {
    icon: <History size={20} />,
    titulo: "Historial de servicios",
    pasos: [
      "En Historial de servicios aparecen solo las unidades que ya han tenido servicio. Búscalas por placas, inventario o vehículo, o filtra por área.",
      "Si hay muchas unidades, pulsa “Ampliar lista” para verlas en una tabla a pantalla completa y, en “Mostrar”, elige 25, 50, 100 o todas por página.",
      "Elige una unidad para ver su expediente: cada servicio con sus fechas, diagnóstico, trabajo realizado y refacciones.",
      "Pulsa el nombre de un formato (solicitud, orden de compra, entrega…) para verlo en otra pestaña, o la flecha para descargarlo en PDF. Con “Ver servicio” lo abres.",
      "Con “Ampliar” ves el expediente a pantalla completa: filtra los servicios por año, estado o texto y míralos en tabla; cada renglón se despliega con su detalle y sus formatos.",
      "Con el filtro de mantenimiento preventivo ves las unidades que ya deben volver a revisión. En tu inicio también aparecen.",
    ],
    nota: "Cada unidad debe revisarse 6 meses después de su último servicio entregado; se avisa 30 días antes.",
  },
];

const GUIA_AREA = [
  {
    icon: <ClipboardPlus size={20} />,
    titulo: "1. Hacer una solicitud",
    pasos: [
      "Al entrar ya estás en “Nueva solicitud”. Solo aparecen los vehículos de tu área.",
      "Elige el vehículo. Si dice “Solicitud pendiente” o “En servicio”, ya tiene una solicitud en curso y podrás hacer otra cuando concluya.",
      "Se arma una carta dirigida al titular de la {coordinacion} con los datos de la unidad.",
      "Describe la falla que presenta la unidad (ej. “hace ruido al frenar”).",
      "Escribe el nombre completo de quien solicita y pulsa “Enviar solicitud”. No lleva firma.",
    ],
    nota: "La fecha, la hora y el área se registran solas. Al enviar recibes un folio (ej. PET-2026-0001). En “Seguimiento” puedes descargar o imprimir la carta; con el folio también se consulta el avance desde la página de inicio.",
  },
  {
    icon: <History size={20} />,
    titulo: "2. Llevar la unidad",
    pasos: [
      "Lleva la unidad al taller y menciona el folio. Tienes 12 días a partir de que envías la solicitud.",
      "Del día 8 al 12 la solicitud aparece “Por vencer” (en amarillo) y la campana te avisa la fecha límite.",
      "Si la unidad no llega en 12 días, la solicitud se cancela sola. Si aún necesita servicio, envía una nueva.",
      "El mecánico atiende tu solicitud al recibir la unidad.",
    ],
    nota: "Solo ves los vehículos de tu área. La cuenta es de toda el área: no compartas la contraseña fuera de ella.",
  },
  {
    icon: <CheckCircle2 size={20} />,
    titulo: "3. Consultar el seguimiento",
    pasos: [
      "Entra a “Seguimiento”: aparecen las solicitudes de tu área, la más reciente primero.",
      "Escribe el folio, el vehículo o las placas para encontrarla.",
      "La línea de etapas muestra el avance: Enviada, Recibida en taller, Diagnóstico, Reparación y Entregada.",
      "Si una solicitud no procedió o se venció, se muestra el motivo.",
      "Cuando tu vehículo esté listo para recogerse, la campana de arriba te avisa y la solicitud lo marca en verde.",
    ],
    nota: "Con “En curso” y “Concluidas” filtras las solicitudes.",
  },
];

const GUIA_ADMIN = [
  {
    icon: <ShoppingCart size={20} />,
    titulo: "Atender órdenes de compra",
    pasos: [
      "Después del diagnóstico y del formato de ingreso, parque vehicular manda la orden de compra (folio OC-AAAA-NNNN). Aparece en la campana, en el Panel de control y en Órdenes de compra → “Por atender”.",
      "Revisa el vehículo, el diagnóstico y las refacciones, y pulsa “Atender”.",
      "Escribe los datos del proveedor, el precio unitario de cada refacción, el IVA y los adicionales. El importe, el subtotal y el total se calculan solos.",
      "Pulsa “Atender orden”. El servicio sigue a Reparación y su costo es el total de la orden. Con “Guardar sin atender” guardas lo capturado para terminar después.",
    ],
    nota: "Con “Descargar PDF” guardas la orden de compra con el formato del municipio.",
  },
  {
    icon: <ClipboardPlus size={20} />,
    titulo: "Consultar las solicitudes",
    pasos: [
      "En Solicitudes ves lo que piden las áreas: pendientes, atendidas, descartadas y vencidas, con quién la pidió y la falla que presenta la unidad.",
      "Cada pendiente tiene 12 días para que el área lleve la unidad: verde (vigente) los primeros 8 días y amarillo (por vencer) del 8 al 12. Después se cancela sola y pasa a “Vencidas”.",
      "En el Panel de control, “Rezago de las áreas” muestra qué áreas dejaron vencer solicitudes en los últimos 30 días; las que tienen 2 o más aparecen como “Reincidente”.",
      "Con “Ver carta” la abres en otra pestaña y con “Descargar PDF” la guardas en tu equipo; en las atendidas puedes abrir su servicio.",
    ],
    nota: "Es solo de consulta: los precios se capturan en la orden de compra.",
  },
  {
    icon: <DollarSign size={20} />,
    titulo: "Costo de un servicio",
    pasos: [
      "El costo se llena solo con el total de la orden de compra al atenderla.",
      "Si hace falta, corrígelo en el servicio, en “Administración”, y pulsa “Guardar cambios”.",
    ],
  },
  {
    icon: <Undo2 size={20} />,
    titulo: "Corregir un servicio",
    pasos: [
      "Si hay que corregir algo, abre el servicio y usa “Regresar a …” para volver al paso anterior (por ejemplo, de Entregada a Reparación, o de Reparación a Orden de compra para corregir precios).",
      "En “Administración” puedes reasignar el servicio a otro mecánico.",
    ],
  },
  {
    icon: <Car size={20} />,
    titulo: "Vehículos",
    pasos: [
      "Da de alta, edita o cambia el estado de las unidades en Vehículos.",
      "Un vehículo con historial no se puede eliminar: cámbialo a estado “Baja”.",
      "El historial de cada unidad muestra todos sus servicios; haz clic en uno para ver el detalle.",
    ],
  },
  {
    icon: <History size={20} />,
    titulo: "Historial de servicios",
    pasos: [
      "Muestra solo las unidades que han tenido servicio, con cuántos servicios llevan, el último y el gasto total.",
      "Busca por placas o inventario, filtra por área u ordena por más recientes, más servicios o mayor gasto.",
      "Con “Ampliar lista” ves las unidades en una tabla a pantalla completa; en “Mostrar” eliges 25, 50, 100 o todas por página.",
      "El filtro de mantenimiento preventivo muestra las unidades vencidas o próximas a revisión.",
      "Al elegir una unidad ves su expediente completo y puedes ver o descargar los formatos de cada servicio.",
      "Con “Ampliar” el expediente ocupa toda la pantalla: filtra por año, estado o texto, ve los servicios en tabla con el subtotal de cada año y despliega cada renglón para ver su detalle.",
    ],
    nota: "Parque vehicular también ve el historial, pero sin gastos ni costos.",
  },
  {
    icon: <Truck size={20} />,
    titulo: "Taller foráneo",
    pasos: [
      "En Taller foráneo ves todas las órdenes de reparación en talleres externos que generaron los mecánicos.",
      "Cada orden indica la fecha de remisión, el diagnóstico inicial y el taller al que se mandó la unidad.",
    ],
  },
  {
    icon: <Users size={20} />,
    titulo: "Usuarios",
    pasos: [
      "Crea las cuentas de los mecánicos en Usuarios.",
      "Si alguien deja de trabajar, desactiva su cuenta. Las cuentas con servicios registrados no se pueden eliminar para no perder el historial.",
      "Si alguien olvidó su contraseña, abre su cuenta en Usuarios y pulsa “Cambiar contraseña”. Es temporal: entrégasela y al entrar tendrá que cambiarla.",
      "Si una cuenta quedó bloqueada por intentos fallidos, ábrela en Usuarios y pulsa “Desbloquear”.",
    ],
    nota: "Las contraseñas deben tener al menos 8 caracteres, con letras y números, y no contener el nombre de usuario.",
  },
];

// Superusuario: solo configuración del sistema
const GUIA_SISTEMA = [
  {
    icon: <Users size={20} />,
    titulo: "Usuarios",
    pasos: [
      "Crea las cuentas de administración, coordinación y áreas en Usuarios.",
      "Si alguien deja de trabajar, desactiva su cuenta. Las cuentas con servicios registrados no se pueden eliminar para no perder el historial.",
      "Si alguien olvidó su contraseña (administración, coordinación o un área), abre su cuenta en Usuarios y pulsa “Cambiar contraseña”. Es temporal: entrégasela y al entrar tendrá que cambiarla.",
      "Para entregar el sistema o reiniciar los accesos de todos, pulsa “Restablecer contraseñas” en Usuarios: eliges qué cuentas (áreas, administración, coordinación), el sistema les pone una contraseña temporal y descarga un PDF con todas. Ese PDF es la única copia: guárdalo bien.",
      "Si una cuenta quedó bloqueada por intentos fallidos, ábrela en Usuarios y pulsa “Desbloquear”.",
    ],
    nota: "Las contraseñas deben tener al menos 8 caracteres, con letras y números, y no contener el nombre de usuario.",
  },
  {
    icon: <UserCheck size={20} />,
    titulo: "Titular de la coordinación",
    pasos: [
      "En Titular de la coordinación ves quién es el titular de la {coordinacion}: a esa persona van dirigidas las solicitudes y aparece como quien autoriza en los formatos.",
      "Si cambia el jefe, pulsa “Registrar nuevo titular”, escribe su nombre y desde qué fecha está a cargo.",
      "Si el nombre tiene un error de escritura, usa “Corregir nombre o cargo”. Si registraste a alguien por error, pulsa “Deshacer” en el historial.",
    ],
    nota: "Los documentos anteriores conservan al titular que estaba a cargo en su fecha.",
  },
  {
    icon: <Image size={20} />,
    titulo: "Logotipos",
    pasos: [
      "En Logotipos ves cada imagen que aparece en las pantallas y en los formatos PDF.",
      "Para cambiar una, pulsa “Cambiar imagen” y elige la imagen nueva.",
      "Si quieres regresar a la imagen original, pulsa “Restaurar original”.",
    ],
  },
  {
    icon: <Type size={20} />,
    titulo: "Textos institucionales",
    pasos: [
      "En Textos institucionales cambias el nombre del sistema, de la coordinación y del ayuntamiento, el periodo de la administración, los datos de contacto y el pie de página del inicio.",
      "Escribe el texto nuevo y pulsa “Guardar cambios”. Se aplica en el inicio, el login, el menú, el aviso de privacidad y los formatos PDF.",
      "Si te equivocas, pulsa “Usar el original” debajo del campo y guarda.",
    ],
    nota: "Los PDF que ya se descargaron no cambian; los que se generen desde ese momento usan los textos nuevos.",
  },
  {
    icon: <ToggleRight size={20} />,
    titulo: "Módulos",
    pasos: [
      "En Módulos enciendes o apagas almacén, préstamo de herramientas, taller foráneo, evidencia fotográfica y la consulta pública de folio.",
      "Al apagar uno desaparece de los menús y ya no se registra nada en él. Se pide confirmación.",
      "Si apagas la evidencia fotográfica, ya no se piden fotos para entregar un vehículo.",
    ],
    nota: "Apagar un módulo no borra nada: lo ya capturado sigue en el expediente de cada unidad y vuelve a aparecer al encenderlo.",
  },
  {
    icon: <ListChecks size={20} />,
    titulo: "Campos de formularios",
    pasos: [
      "En Campos de formularios eliges qué datos se piden al registrar o editar un vehículo y en la solicitud de servicio de las áreas.",
      "Cada campo puede ser obligatorio (no se puede dejar vacío), opcional u oculto (ya no aparece).",
      "Pulsa “Guardar cambios”. Los campos que el sistema necesita, como el No. de inventario o la falla, siempre son obligatorios.",
    ],
    nota: "Ocultar un campo no borra los datos que ya se habían guardado en él.",
  },
  {
    icon: <PanelsTopLeft size={20} />,
    titulo: "Página de inicio",
    pasos: [
      "En Página de inicio decides qué se ve en la página pública: la barra de navegación y cada uno de sus enlaces, la portada, la sección «Cómo funciona» y el pie.",
      "Cada parte tiene un interruptor para mostrarla u ocultarla, y sus textos se editan ahí mismo. Un texto vacío no se muestra.",
      "En «Cómo funciona» puedes agregar, quitar u ordenar los pasos y elegir el icono de cada uno.",
      "Pulsa “Guardar cambios”. Con “Usar la original” regresa todo a como venía.",
    ],
    nota: "Si ocultas todos los botones para ingresar, solo se podrá entrar escribiendo /login al final de la dirección del sistema.",
  },
  {
    icon: <Palette size={20} />,
    titulo: "Colores",
    pasos: [
      "En Colores eliges el color principal del sistema (botones, menú, enlaces y portada del inicio) y el fondo de las pantallas.",
      "Pulsa uno de los colores listos o escribe el código del color (#RRGGBB). El tono oscuro y el claro se calculan solos.",
      "A la derecha ves cómo queda. Pulsa “Guardar cambios” para aplicarlo a todos.",
    ],
    nota: "El sistema no deja guardar un color principal muy claro ni un fondo muy oscuro, porque los textos no se leerían.",
  },
  {
    icon: <FileText size={20} />,
    titulo: "Aviso de privacidad",
    pasos: [
      "En Aviso de privacidad editas el texto de la página pública del aviso, sección por sección.",
      "En Presentación eliges el tipo de letra, el tamaño del texto y de los títulos, y si va justificado. A la derecha ves cómo queda.",
      "Deja un renglón en blanco entre párrafos y empieza un renglón con “- ” para hacer una lista. Lo que va entre [corchetes] se resalta como pendiente.",
      "Cuando la Unidad de Transparencia apruebe el texto, quita la casilla de “Borrador” y guarda.",
    ],
    nota: "Los nombres del Ayuntamiento, de la coordinación y del sistema se pueden poner con las palabras entre llaves que indica la pantalla: así cambian solos si se editan en Textos institucionales.",
  },
  {
    icon: <BookOpen size={20} />,
    titulo: "Catálogos",
    pasos: [
      "En Catálogos editas los accesorios y herramientas del formato de ingreso: cambia su nombre, ordénalos con las flechas, agrega nuevos o desactiva los que ya no se usan.",
      "También cambias el nombre de los talleres foráneos, los tipos de servicio y las prioridades.",
      "Pulsa “Guardar cambios”. Con “Usar los originales” regresas una lista a como estaba.",
    ],
    nota: "Los conceptos no se borran, solo se desactivan: los servicios anteriores siguen mostrando lo que se marcó.",
  },
  {
    icon: <Settings size={20} />,
    titulo: "Modo de operación",
    pasos: [
      "En operación normal las áreas envían sus solicitudes y el taller sigue los pasos de siempre.",
      "En operación interna las cuentas de área no pueden entrar y coordinación registra directo cada servicio.",
      "Al cambiar de modo se pide confirmación. Volver a la operación normal no borra ni cambia ningún registro.",
    ],
  },
];

const PREGUNTAS = [
  {
    p: "¿Cómo activo el modo oscuro?",
    r: "Pulsa tu nombre (arriba a la derecha) y en “Tema” elige Claro, Oscuro o Automático. Automático usa el oscuro de 6:00 p. m. a 7:00 a. m. y el claro el resto del día. La elección se guarda en este navegador.",
  },
  {
    p: "Olvidé mi contraseña",
    r: "Pídele al administrador o al superusuario que te asigne una nueva. Al entrar, el sistema te pedirá cambiarla por una tuya.",
  },
  {
    p: "Mi cuenta quedó bloqueada",
    r: "Después de 5 contraseñas incorrectas, el acceso se bloquea 15 minutos en ese equipo (desde otro equipo puedes seguir entrando). Espera o pide al administrador que la desbloquee.",
  },
  {
    p: "Mi sesión se cerró sola",
    r: "Por seguridad, la sesión dura como máximo 12 horas, y se cierra en todos los equipos cuando alguien cambia la contraseña de la cuenta. Vuelve a iniciar sesión.",
  },
  {
    p: "Me apareció “Tu sesión está por cerrarse”",
    r: "Si no usas el sistema por un rato, la sesión se cierra para proteger la información. Pulsa “Seguir conectado” para continuar.",
  },
  {
    p: "Dice “Usuario o contraseña incorrectos” pero mi contraseña es correcta",
    r: "Revisa que no esté activado Bloq Mayús; el sistema te avisa cuando lo está.",
  },
  {
    p: "Aparece “Sin conexión con el servidor”",
    r: "El servidor del sistema está apagado o no hay red. Avisa al administrador.",
  },
  {
    p: "No me deja entregar el vehículo",
    r: "Faltan fotos de evidencia: se necesitan las de llegada, reparación y final. Entra a Evidencia fotográfica en el menú, elige el vehículo y súbelas.",
  },
  {
    p: "No aparece mi vehículo en Evidencia fotográfica",
    r: "Las fotos se toman en Reparación: primero administración debe atender la orden de compra (si el diagnóstico tiene refacciones).",
  },
  {
    p: "No puedo atender una solicitud",
    r: "Si la unidad ya está en el taller (tiene un servicio sin entregar) o está dada de baja, no se puede abrir otro servicio.",
  },
];

export default function Ayuda() {
  const { role } = useAuth();
  useTextos(); // vuelve a dibujar si cambian los textos institucionales ({coordinacion}...)
  const { menu, secondaryMenu } = menusForRole(role);
  const guia =
    role === ROLES.ADMIN ? GUIA_ADMIN
      : role === ROLES.AREA ? GUIA_AREA
        : role === ROLES.SUPERUSUARIO ? GUIA_SISTEMA : GUIA_MECANICO;

  return (
    <DashboardLayout menu={menu} secondaryMenu={secondaryMenu} title="Ayuda" subtitle="Guía rápida del sistema">
      <div className="max-w-4xl space-y-6">
        <div data-tour="guia" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {guia.map((g) => (
            <div
              key={g.titulo}
              className="tarjeta p-5"
            >
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
                  {g.icon}
                </span>
                <h2 className="text-base font-semibold text-slate-900">{g.titulo}</h2>
              </div>
              <ol className="mt-3 space-y-1.5 text-sm text-slate-600 list-disc pl-5 marker:text-slate-300">
                {g.pasos.map((p) => <li key={p}>{conTextos(p)}</li>)}
              </ol>
              {g.nota && (
                <p className="mt-3 text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">{conTextos(g.nota)}</p>
              )}
            </div>
          ))}
        </div>

        <div data-tour="preguntas" className="tarjeta">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <LifeBuoy size={18} className="text-institucional" />
            <h2 className="text-base font-semibold text-slate-900">Preguntas frecuentes</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {PREGUNTAS.map((q) => <Pregunta key={q.p} {...q} />)}
          </ul>
        </div>

        <p className="text-xs text-slate-600 flex items-center gap-1.5">
          <UserCog size={14} />
          Para cambiar tu contraseña ve a Mi cuenta.
        </p>
      </div>
    </DashboardLayout>
  );
}

function Pregunta({ p, r }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <li>
      <button
        onClick={() => setAbierta((a) => !a)}
        aria-expanded={abierta}
        className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left text-sm font-medium
                   text-slate-700 hover:bg-slate-50 transition"
      >
        {conTextos(p)}
        <ChevronDown size={16} className={`text-slate-500 shrink-0 transition ${abierta ? "rotate-180" : ""}`} />
      </button>
      {abierta && <p className="px-5 pb-4 -mt-1 text-sm text-slate-500">{conTextos(r)}</p>}
    </li>
  );
}
