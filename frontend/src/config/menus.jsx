// src/config/menus.jsx
// Menús del sidebar por rol. Se definen una sola vez aquí
// para que todas las páginas muestren exactamente lo mismo.
// modulo: la opción se oculta si el superusuario apagó ese módulo (config/modulos.js)
import {
  LayoutDashboard, Car, Users, BarChart3,
  UserCog, HelpCircle,
  Wrench, History, Camera, Truck, Hammer, Inbox, Plus, ListChecks, ShoppingCart, Package, UserCheck, Image,
  Settings, ClipboardPen, Type, ToggleRight, BookOpen, FileText, PanelsTopLeft, Palette,
} from "lucide-react";
import { ROLES } from "./roles";

// ─── Admin ───
// El admin no llena ingresos a taller: consulta las solicitudes de las áreas
// y el historial desde Vehículos
export const ADMIN_MENU = [
  { label: "Panel de control", to: "/admin", icon: <LayoutDashboard size={18} /> },
  // En operación interna las áreas no envían solicitudes: se oculta (soloModoNormal)
  { label: "Solicitudes", to: "/admin/solicitudes-areas", icon: <Inbox size={18} />, soloModoNormal: true },
  // Órdenes de compra que manda parque vehicular después del diagnóstico
  { label: "Órdenes de compra", to: "/admin/ordenes-compra", icon: <ShoppingCart size={18} /> },
  { label: "Vehículos", to: "/admin/vehiculos", icon: <Car size={18} /> },
  { label: "Historial de servicios", to: "/admin/historial", icon: <History size={18} /> },
  { label: "Taller foráneo", to: "/admin/foraneo", icon: <Truck size={18} />, modulo: "foraneo" },
  { label: "Usuarios", to: "/admin/usuarios", icon: <Users size={18} /> },
  { label: "Reportes", to: "/admin/reportes", icon: <BarChart3 size={18} /> },
];

export const ADMIN_SECONDARY_MENU = [
  { label: "Mi cuenta", to: "/admin/mi-cuenta", icon: <UserCog size={18} /> },
  { label: "Ayuda", to: "/admin/ayuda", icon: <HelpCircle size={18} /> },
];

// ─── Mecánico ───
export const MECANICO_MENU = [
  { label: "Inicio", to: "/mecanico", icon: <LayoutDashboard size={18} /> },
  // El mecánico ya no consulta el catálogo: atiende las solicitudes de las áreas
  { label: "Solicitudes", to: "/mecanico/solicitudes-areas", icon: <Inbox size={18} />, soloModoNormal: true },
  // Solo aparece en operación interna (DashboardLayout la oculta en la normal)
  { label: "Registro directo", to: "/mecanico/registro-directo", icon: <ClipboardPen size={18} />, soloModoInterno: true },
  { label: "Mis reparaciones", to: "/mecanico/reparaciones", icon: <Wrench size={18} /> },
  // El registro directo no lleva fotos: en operación interna se oculta
  { label: "Evidencia fotográfica", to: "/mecanico/evidencia", icon: <Camera size={18} />, soloModoNormal: true, modulo: "evidencia" },
  { label: "Taller foráneo", to: "/mecanico/foraneo", icon: <Truck size={18} />, modulo: "foraneo" },
  { label: "Almacén", to: "/mecanico/almacen", icon: <Package size={18} />, modulo: "almacen" },
  { label: "Préstamo de herramientas", to: "/mecanico/herramientas", icon: <Hammer size={18} />, modulo: "herramientas" },
  { label: "Historial de servicios", to: "/mecanico/historial", icon: <History size={18} /> },
];

export const MECANICO_SECONDARY_MENU = [
  { label: "Mi cuenta", to: "/mecanico/mi-cuenta", icon: <UserCog size={18} /> },
  { label: "Ayuda", to: "/mecanico/ayuda", icon: <HelpCircle size={18} /> },
];

// ─── Cuenta de un área ───
export const AREA_MENU = [
  { label: "Nueva solicitud", to: "/area", icon: <Plus size={18} /> },
  { label: "Seguimiento", to: "/area/seguimiento", icon: <ListChecks size={18} /> },
];

export const AREA_SECONDARY_MENU = [
  { label: "Mi cuenta", to: "/area/mi-cuenta", icon: <UserCog size={18} /> },
  { label: "Ayuda", to: "/area/ayuda", icon: <HelpCircle size={18} /> },
];

// ─── Superusuario: solo configuración del sistema ───
export const SISTEMA_MENU = [
  { label: "Panel del sistema", to: "/sistema", icon: <LayoutDashboard size={18} /> },
  { label: "Usuarios", to: "/sistema/usuarios", icon: <Users size={18} /> },
  // Titular de la coordinación: a quien van las solicitudes y quien autoriza en los formatos
  { label: "Titular de la coordinación", to: "/sistema/coordinacion", icon: <UserCheck size={18} /> },
  // Logos de las pantallas y de los PDF (por si cambia la imagen institucional)
  { label: "Logotipos", to: "/sistema/logos", icon: <Image size={18} /> },
  // Nombres, datos de contacto y pie de página (inicio, login, menú, PDF)
  { label: "Textos institucionales", to: "/sistema/textos", icon: <Type size={18} /> },
  // Encender o apagar partes del sistema (almacén, herramientas, taller foráneo...)
  { label: "Módulos", to: "/sistema/modulos", icon: <ToggleRight size={18} /> },
  // Qué campos se piden en los formularios y cuáles son obligatorios
  { label: "Campos de formularios", to: "/sistema/campos", icon: <ListChecks size={18} /> },
  // Checklist de accesorios, talleres foráneos, tipos de servicio y prioridades
  { label: "Catálogos", to: "/sistema/catalogos", icon: <BookOpen size={18} /> },
  { label: "Página de inicio", to: "/sistema/inicio", icon: <PanelsTopLeft size={18} /> },
  { label: "Colores", to: "/sistema/colores", icon: <Palette size={18} /> },
  { label: "Aviso de privacidad", to: "/sistema/aviso", icon: <FileText size={18} /> },
  // Modo de funcionamiento: operación normal u operación interna
  { label: "Modo de operación", to: "/sistema/configuracion", icon: <Settings size={18} /> },
];

export const SISTEMA_SECONDARY_MENU = [
  { label: "Mi cuenta", to: "/sistema/mi-cuenta", icon: <UserCog size={18} /> },
  { label: "Ayuda", to: "/sistema/ayuda", icon: <HelpCircle size={18} /> },
];

// Menús según el rol (para páginas que comparten roles: Mi cuenta, Ayuda...)
export function menusForRole(role) {
  if (role === ROLES.MECANICO) return { menu: MECANICO_MENU, secondaryMenu: MECANICO_SECONDARY_MENU };
  if (role === ROLES.AREA) return { menu: AREA_MENU, secondaryMenu: AREA_SECONDARY_MENU };
  if (role === ROLES.SUPERUSUARIO) return { menu: SISTEMA_MENU, secondaryMenu: SISTEMA_SECONDARY_MENU };
  return { menu: ADMIN_MENU, secondaryMenu: ADMIN_SECONDARY_MENU };
}
