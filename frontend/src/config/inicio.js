// src/config/inicio.js
// PÃ¡gina de inicio pÃºblica y su barra: lo que el superusuario muestra, oculta y
// edita (ConfiguraciÃ³n del sistema â€º PÃ¡gina de inicio). Debe coincidir con
// backend/inicio.py.
import {
  Building2, CalendarDays, CarFront, CheckCircle2, ClipboardList, Clock, FileText, Info, KeyRound,
  Phone, Search, ShieldCheck, Truck, Users, Wrench,
} from "lucide-react";

// Iconos para los pasos de Â«CÃ³mo funcionaÂ»
export const ICONOS = {
  llave: { label: "Llave", Icono: KeyRound },
  lista: { label: "Lista", Icono: ClipboardList },
  auto: { label: "AutomÃ³vil", Icono: CarFront },
  buscar: { label: "Lupa", Icono: Search },
  herramienta: { label: "Herramienta", Icono: Wrench },
  documento: { label: "Documento", Icono: FileText },
  telefono: { label: "TelÃ©fono", Icono: Phone },
  reloj: { label: "Reloj", Icono: Clock },
  palomita: { label: "Palomita", Icono: CheckCircle2 },
  edificio: { label: "Edificio", Icono: Building2 },
  personas: { label: "Personas", Icono: Users },
  camion: { label: "CamiÃ³n", Icono: Truck },
  escudo: { label: "Escudo", Icono: ShieldCheck },
  calendario: { label: "Calendario", Icono: CalendarDays },
  info: { label: "InformaciÃ³n", Icono: Info },
};

export const MAX_PASOS = 8;

export const INICIO_ORIGINAL = {
  "barra": {
    "mostrar": true,
    "nombre": true,
    "como_funciona": true,
    "aviso": true,
    "consultar_folio": true,
    "ingresar": true,
    "texto_ingresar": "Ingresar al sistema"
  },
  "portada": {
    "insignia": true,
    "texto_insignia": "{gobierno}",
    "titulo": "{nombre_sistema}",
    "subtitulo": "Solicitudes de servicio, seguimiento por folio y formatos del taller municipal en un solo lugar.",
    "nota": "Acceso exclusivo para el personal autorizado del {ayuntamiento}.",
    "boton_ingresar": true,
    "texto_ingresar": "Ingresar al sistema",
    "boton_consultar": true,
    "texto_consultar": "Consultar folio",
    "iconos": true,
    "marca_agua": true
  },
  "como_funciona": {
    "mostrar": true,
    "titulo": "Del área al taller en cuatro pasos",
    "subtitulo": "Todo el proceso queda registrado, sin formatos en papel.",
    "iconos": true,
    "numeros": true,
    "pasos": [
      {
        "icono": "llave",
        "titulo": "Ingreso con la cuenta del área",
        "texto": "Cada área cuenta con un usuario propio, asignado por la {coordinacion}."
      },
      {
        "icono": "lista",
        "titulo": "Solicitud del servicio",
        "texto": "Se elige el vehículo y se describe la falla que presenta, con el nombre de quien solicita."
      },
      {
        "icono": "auto",
        "titulo": "Entrega de la unidad en el taller",
        "texto": "El taller recibe la unidad y registra el diagnóstico y su ingreso."
      },
      {
        "icono": "buscar",
        "titulo": "Seguimiento con el folio",
        "texto": "Con el folio de la solicitud se consulta en qué etapa va el servicio hasta su entrega."
      }
    ],
    "nota": true,
    "texto_nota": "¿Su área aún no cuenta con usuario? Solicítelo en la {coordinacion}.",
    "icono_nota": true
  },
  "pie": {
    "logos": true,
    "aviso": true,
    "derechos": true
  }
};
