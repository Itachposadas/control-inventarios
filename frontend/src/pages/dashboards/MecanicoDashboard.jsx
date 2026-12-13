// src/pages/dashboards/MecanicoDashboard.jsx
// Inicio del mecánico: botones grandes para lo que más hace y, por cada
// vehículo que tiene en el taller, qué le toca hacer ahora.
import { useEffect, useState } from "react";
import { useAutoActualizar } from "../../hooks/useAutoActualizar";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { MECANICO_MENU, MECANICO_SECONDARY_MENU } from "../../config/menus";
import { EstadoBadge } from "../../components/solicitudes/Badges";
import { solicitudesApi } from "../../api/solicitudes";
import { pasoSiguiente, EN_TALLER } from "../../config/solicitudes";
import { useAuth } from "../../context/AuthContext";
import {
  Inbox, Camera, ArrowRight, Hammer, CarFront, ChevronRight, CheckCircle2,
} from "lucide-react";

import { Alerta } from "../../components/ui";
import AvisosPreventivo from "../../components/dashboard/AvisosPreventivo";
import RezagoAreas from "../../components/dashboard/RezagoAreas";
import { nombreVehiculo } from "../../utils/vehiculo";
import Esqueleto from "../../components/ui/Esqueleto";
const ACTIVAS = EN_TALLER;

const ACCIONES = [
  {
    to: "/mecanico/solicitudes-areas",
    icon: <Inbox size={28} />,
    titulo: "Solicitudes",
    texto: "Atender lo que piden las áreas",
    principal: true,
  },
  {
    to: "/mecanico/evidencia",
    icon: <Camera size={28} />,
    titulo: "Tomar fotos",
    texto: "Llegada, reparación y final",
  },
  {
    to: "/mecanico/herramientas",
    icon: <Hammer size={28} />,
    titulo: "Prestar herramientas",
    texto: "Anotar o recibir herramientas",
  },
];

export default function MecanicoDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // El backend ya devuelve solo los servicios asignados a este mecánico
    solicitudesApi
      .listar()
      .then(setItems)
      .catch((e) => setError(e.message || "No se pudieron cargar tus reparaciones"))
      .finally(() => setLoading(false));
  }, []);

  // Se actualiza solo con lo que hacen los demás usuarios
  useAutoActualizar(() => solicitudesApi.listar().then(setItems).catch(() => {}));

  const activas = items.filter((s) => ACTIVAS.includes(s.estado));
  const nombre = (user?.nombre_completo || user?.username || "").split(" ")[0];

  return (
    <DashboardLayout
      menu={MECANICO_MENU}
      secondaryMenu={MECANICO_SECONDARY_MENU}
      title={nombre ? `Hola, ${nombre}` : "Inicio"}
      subtitle="¿Qué vas a hacer?"
    >
      <div data-tour="accesos" className="stagger grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {ACCIONES.map((a) => (
          <button
            key={a.to}
            onClick={() => navigate(a.to)}
            className={`flex items-center gap-4 p-5 rounded-2xl text-left transition border-2
              ${a.principal
                ? "bg-institucional border-institucional text-white hover:bg-institucional-dark"
                : "bg-white border-slate-200 text-slate-800 hover:border-institucional/40"}`}
          >
            <span
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0
                ${a.principal ? "bg-white/15" : "bg-institucional/10 text-institucional"}`}
            >
              {a.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-semibold leading-tight">{a.titulo}</span>
              <span className={`block text-sm mt-0.5 ${a.principal ? "text-white/85" : "text-slate-500"}`}>
                {a.texto}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Lo que más le interesa a Coordinación: áreas que piden servicio y no traen la unidad */}
      <div className="mb-8">
        <RezagoAreas bandeja="/mecanico/solicitudes-areas" />
      </div>

      <h2 data-tour="mis-vehiculos" className="text-base font-semibold text-slate-900">Mis vehículos en el taller</h2>
      <p className="text-sm text-slate-600 mb-3">Toca uno para seguir con su reparación</p>

      {loading ? (
        <Esqueleto tipo="tarjetas" etiqueta="Cargando" />
      ) : error ? (
        <Alerta>{error}</Alerta>
      ) : activas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <CheckCircle2 size={40} className="mx-auto text-emerald-600" />
          <p className="mt-3 text-base font-medium text-slate-700">No tienes vehículos pendientes</p>
          <p className="mt-1 text-sm text-slate-500">Cuando llegue una unidad, atiende su solicitud en “Solicitudes”.</p>
        </div>
      ) : (
        <ul className="stagger grid grid-cols-1 lg:grid-cols-2 gap-3">
          {activas.map((s) => {
            const n = (s.fotos_tipos || []).length;
            return (
              <li key={s.id}>
                <button
                  onClick={() => navigate(`/mecanico/reparaciones/${s.id}`)}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl bg-white border border-slate-200
                             text-left hover:border-institucional/40 hover:shadow-sm transition"
                >
                  <span className="w-12 h-12 rounded-xl bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
                    <CarFront size={24} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-semibold text-slate-800 truncate">
                        {nombreVehiculo(s.vehiculo)}
                      </span>
                      <EstadoBadge estado={s.estado} />
                    </span>
                    {/* Gris oscuro con flecha: el guinda se reserva para acciones y lo activo */}
                    <span className="flex items-start gap-1.5 text-sm text-slate-700 font-medium mt-1">
                      <ArrowRight size={15} className="shrink-0 mt-0.5 text-slate-500" aria-hidden />
                      {pasoSiguiente(s).texto}
                    </span>
                    <span className="block text-xs text-slate-500 mt-0.5">
                      {[s.vehiculo?.placas, s.vehiculo?.area].filter(Boolean).join(" · ")}
                      {" · "}
                      <Camera size={11} className="inline -mt-px" /> {n} de 3 fotos
                    </span>
                  </span>
                  <ChevronRight size={20} className="text-slate-300 shrink-0" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Unidades que deben volver a revisión */}
      <div className="mt-8">
        <AvisosPreventivo historial="/mecanico/historial" />
      </div>
    </DashboardLayout>
  );
}
