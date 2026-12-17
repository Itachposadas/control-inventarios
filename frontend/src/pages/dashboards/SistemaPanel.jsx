// src/pages/dashboards/SistemaPanel.jsx
// Panel del superusuario: acceso a la configuración del sistema y un vistazo
// a cómo está (modo de operación y titular vigente). No muestra la operación
// diaria del taller: eso es de administración y coordinación.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, ChevronRight, FileText, Image, Palette, PanelsTopLeft, ListChecks, Settings, ToggleRight, Type, UserCheck, Users,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { SISTEMA_MENU, SISTEMA_SECONDARY_MENU } from "../../config/menus";
import { configuracionApi } from "../../api/configuracion";
import { coordinacionApi } from "../../api/coordinacion";

const APARTADOS = [
  {
    to: "/sistema/usuarios",
    icono: <Users size={20} />,
    titulo: "Usuarios",
    texto: "Cuentas de administración, coordinación, áreas y otros superusuarios.",
  },
  {
    to: "/sistema/coordinacion",
    icono: <UserCheck size={20} />,
    titulo: "Titular de la coordinación",
    texto: "A quién van dirigidas las solicitudes y quién autoriza en los formatos.",
  },
  {
    to: "/sistema/logos",
    icono: <Image size={20} />,
    titulo: "Logotipos",
    texto: "Imágenes de las pantallas y de los documentos PDF.",
  },
  {
    to: "/sistema/textos",
    icono: <Type size={20} />,
    titulo: "Textos institucionales",
    texto: "Nombre de la coordinación y del ayuntamiento, datos de contacto y pie de página.",
  },
  {
    to: "/sistema/modulos",
    icono: <ToggleRight size={20} />,
    titulo: "Módulos",
    texto: "Encender o apagar almacén, herramientas, taller foráneo, fotos y consulta de folio.",
  },
  {
    to: "/sistema/campos",
    icono: <ListChecks size={20} />,
    titulo: "Campos de formularios",
    texto: "Qué datos se piden al registrar vehículos y en las solicitudes, y cuáles son obligatorios.",
  },
  {
    to: "/sistema/catalogos",
    icono: <BookOpen size={20} />,
    titulo: "Catálogos",
    texto: "Accesorios del formato de ingreso, talleres foráneos, tipos de servicio y prioridades.",
  },
  {
    to: "/sistema/inicio",
    icono: <PanelsTopLeft size={20} />,
    titulo: "Página de inicio",
    texto: "Barra de navegación, portada, pasos de «Cómo funciona» y pie: mostrar, ocultar y editar textos.",
  },
  {
    to: "/sistema/colores",
    icono: <Palette size={20} />,
    titulo: "Colores",
    texto: "Color principal y fondo de todo el sistema, con vista previa.",
  },
  {
    to: "/sistema/aviso",
    icono: <FileText size={20} />,
    titulo: "Aviso de privacidad",
    texto: "Texto del aviso público, tipo de letra, tamaños y alineación.",
  },
  {
    to: "/sistema/configuracion",
    icono: <Settings size={20} />,
    titulo: "Modo de operación",
    texto: "Operación normal u operación interna (sin cuentas de área).",
  },
];

export default function SistemaPanel() {
  const navigate = useNavigate();
  const [modoInterno, setModoInterno] = useState(null);
  const [titular, setTitular] = useState(null);

  useEffect(() => {
    configuracionApi.obtener().then((d) => setModoInterno(!!d.modo_interno)).catch(() => {});
    coordinacionApi
      .titulares()
      .then((lista) => setTitular(lista[lista.length - 1] || null))
      .catch(() => {});
  }, []);

  return (
    <DashboardLayout
      menu={SISTEMA_MENU}
      secondaryMenu={SISTEMA_SECONDARY_MENU}
      title="Panel del sistema"
      subtitle="Configuración general del sistema"
    >
      <div className="max-w-5xl space-y-6">
        {/* Estado actual */}
        <div data-tour="estado" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="tarjeta p-5">
            <p className="text-xs font-semibold text-slate-500">Modo de operación</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {modoInterno === null ? "—" : modoInterno ? "Operación interna" : "Operación normal"}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {modoInterno === null
                ? "Consultando..."
                : modoInterno
                  ? "Las cuentas de área no pueden entrar."
                  : "Las áreas envían sus solicitudes."}
            </p>
          </div>
          <div className="tarjeta p-5">
            <p className="text-xs font-semibold text-slate-500">Titular de la coordinación</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 truncate">{titular?.nombre || "—"}</p>
            <p className="mt-1 text-sm text-slate-500 truncate">{titular?.cargo || "Consultando..."}</p>
          </div>
        </div>

        {/* Apartados de configuración */}
        <ul data-tour="apartados" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {APARTADOS.map((a) => (
            <li key={a.to}>
              <button
                onClick={() => navigate(a.to)}
                className="tarjeta w-full p-5 flex items-start gap-4 text-left transition
                           hover:border-institucional/40 hover:shadow-sm"
              >
                <span className="w-10 h-10 rounded-xl bg-institucional/10 text-institucional
                                 flex items-center justify-center shrink-0">
                  {a.icono}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-900">{a.titulo}</span>
                  <span className="mt-0.5 block text-sm text-slate-500 text-pretty">{a.texto}</span>
                </span>
                <ChevronRight size={18} className="text-slate-400 shrink-0 mt-1" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </DashboardLayout>
  );
}
