// src/pages/dashboards/MecanicoDashboard.jsx
// Inicio de parque vehicular: panel de control del día.
//  - Cifras: solicitudes nuevas, unidades que se esperan, vehículos en el taller.
//  - Solicitudes que están llegando (la más reciente primero), con Atender y Ver carta.
//  - Accesos rápidos, mis vehículos en el taller (qué sigue en cada uno),
//    rezago de las áreas y mantenimiento preventivo.
// Todo se actualiza solo (useDatos) con lo que hacen las áreas y los demás usuarios.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDatos } from "../../hooks/useDatos";
import DashboardLayout from "../../layouts/DashboardLayout";
import { MECANICO_MENU, MECANICO_SECONDARY_MENU } from "../../config/menus";
import { EstadoBadge } from "../../components/solicitudes/Badges";
import { solicitudesApi } from "../../api/solicitudes";
import { peticionesApi } from "../../api/peticiones";
import { pasoSiguiente, EN_TALLER } from "../../config/solicitudes";
import { HORAS_NUEVA, esNueva, haceCuanto, plazoDe, textoVence } from "../../config/espera";
import { useAuth } from "../../context/AuthContext";
import { useModoInterno } from "../../hooks/useModoInterno";
import { descargarSolicitudPdf } from "../../utils/pdfs";
import {
  Inbox, Camera, ArrowRight, Hammer, CarFront, ChevronRight, CheckCircle2, Wrench, Package, ClipboardCheck,
  Building2, UserRound, ClipboardPen,
} from "lucide-react";
import { Alerta, Boton, BotonVer } from "../../components/ui";
import { Cifras, Cifra } from "../../components/dashboard/Cifras";
import AvisosPreventivo from "../../components/dashboard/AvisosPreventivo";
import RezagoAreas from "../../components/dashboard/RezagoAreas";
import Recibir from "../peticiones/VentanasSolicitud";
import { nombreVehiculo } from "../../utils/vehiculo";
import Esqueleto from "../../components/ui/Esqueleto";
import { useModulos } from "../../utils/modulos";

const BANDEJA = "/mecanico/solicitudes-areas";

// soloModoNormal: se ocultan en operación interna; soloModoInterno: solo se ven en ella
const ACCESOS = [
  { to: BANDEJA, icon: <Inbox size={20} />, titulo: "Solicitudes", texto: "Atender lo que piden las áreas", soloModoNormal: true },
  {
    to: "/mecanico/registro-directo", icon: <ClipboardPen size={20} />, titulo: "Registro directo",
    texto: "Registrar una unidad sin solicitud", soloModoInterno: true,
  },
  { to: "/mecanico/reparaciones", icon: <Wrench size={20} />, titulo: "Mis reparaciones", texto: "Seguir cada servicio" },
  { to: "/mecanico/evidencia", icon: <Camera size={20} />, titulo: "Tomar fotos", texto: "Llegada, reparación y final", soloModoNormal: true, modulo: "evidencia" },
  { to: "/mecanico/herramientas", icon: <Hammer size={20} />, titulo: "Préstamo de herramientas", texto: "Anotar o recibir", modulo: "herramientas" },
  { to: "/mecanico/almacen", icon: <Package size={20} />, titulo: "Almacén", texto: "Existencias y movimientos", modulo: "almacen" },
];

// "martes 15 de diciembre"
const hoy = () => new Date().toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });

export default function MecanicoDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [recibiendo, setRecibiendo] = useState(null);
  // Operación interna: no se atienden solicitudes de las áreas, solo registros directos
  const interno = useModoInterno() === true;
  const modulos = useModulos();
  const accesos = ACCESOS.filter(
    (a) =>
      (!a.modulo || modulos[a.modulo] !== false) &&
      (a.soloModoInterno ? interno : a.soloModoNormal ? !interno : true)
  );
  // Sin evidencia fotográfica (módulo apagado) no se esperan fotos para entregar
  const conFotos = modulos.evidencia !== false;

  // Solicitudes pendientes, la más reciente primero (la primera página basta para el panel)
  const bandeja = useDatos("mecanico:llegando", () => peticionesApi.pagina({ estado: "pendiente", pagina: 1, orden: "recientes" }), {
    mensajeError: "No se pudieron cargar las solicitudes",
  });
  // Mis servicios que siguen en el taller (sin el historial de entregados)
  const servicios = useDatos("mecanico:abiertos", () => solicitudesApi.listar({ estado: "abiertas" }), {
    mensajeError: "No se pudieron cargar tus reparaciones",
  });

  const pendientes = bandeja.datos?.items || [];
  const totalPendientes = bandeja.datos?.conteo?.todas ?? bandeja.datos?.total ?? 0;
  const porVencer = bandeja.datos?.conteo?.por_vencer ?? 0;
  const nuevas = pendientes.filter(esNueva);
  // Si toda la primera página es nueva, puede haber más
  const textoNuevas = nuevas.length === pendientes.length && pendientes.length < totalPendientes ? `${nuevas.length}+` : nuevas.length;

  const activas = (servicios.datos || []).filter((s) => EN_TALLER.includes(s.estado));
  const listas = activas.filter(
    (s) => s.estado === "reparacion" && (!conFotos || (s.fotos_tipos || []).includes("final"))
  );
  const directos = activas.filter((s) => s.modalidad === "directa");
  const nombre = (user?.nombre_completo || user?.username || "").split(" ")[0];

  const alAtender = () => {
    bandeja.recargar();
    servicios.recargar();
  };

  return (
    <DashboardLayout
      menu={MECANICO_MENU}
      secondaryMenu={MECANICO_SECONDARY_MENU}
      title={nombre ? `Hola, ${nombre}` : "Inicio"}
      subtitle={`Panel de parque vehicular · ${hoy()}`}
    >
      {/* ─── Cifras del día ─── */}
      {interno ? (
        <Cifras etiqueta="Resumen del día" className="mb-6">
          <Cifra
            etiqueta="Mis vehículos en el taller"
            valor={servicios.cargando ? "—" : activas.length}
            detalle="Registros directos y servicios que siguen abiertos"
            onClick={() => navigate("/mecanico/reparaciones")}
          />
          <Cifra
            etiqueta="Registros directos abiertos"
            valor={servicios.cargando ? "—" : directos.length}
            detalle="Unidades registradas en operación interna"
            onClick={() => navigate("/mecanico/reparaciones")}
          />
          <Cifra
            etiqueta="En revisión"
            valor={servicios.cargando ? "—" : directos.filter((s) => s.estado === "diagnostico").length}
            detalle="Registros directos sin reparación aún"
          />
          <Cifra
            etiqueta="En reparación"
            valor={servicios.cargando ? "—" : directos.filter((s) => s.estado === "reparacion").length}
            detalle="Registros directos en reparación"
          />
        </Cifras>
      ) : (
      <Cifras etiqueta="Resumen del día" className="mb-6">
        <Cifra
          etiqueta="Solicitudes nuevas"
          valor={bandeja.cargando ? "—" : textoNuevas}
          detalle={`Llegaron en las últimas ${HORAS_NUEVA} horas`}
          onClick={() => navigate(`${BANDEJA}?orden=recientes`)}
        />
        <Cifra
          etiqueta="Unidades por recibir"
          valor={bandeja.cargando ? "—" : totalPendientes}
          detalle="Solicitudes esperando que llegue la unidad"
          onClick={() => navigate(BANDEJA)}
        />
        <Cifra
          etiqueta="Por vencer"
          valor={bandeja.cargando ? "—" : porVencer}
          detalle="Al área se le acaba el plazo para traerla"
          onClick={() => navigate(`${BANDEJA}?plazo=por_vencer`)}
        />
        <Cifra
          etiqueta="Mis vehículos en el taller"
          valor={servicios.cargando ? "—" : activas.length}
          detalle={listas.length ? `${listas.length} ${listas.length === 1 ? "listo" : "listos"} para entregar` : "Ninguno listo para entregar aún"}
          onClick={() => navigate("/mecanico/reparaciones")}
        />
      </Cifras>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start mb-8">
        {/* ─── Operación interna: en lugar de las solicitudes, el registro directo ─── */}
        {interno ? (
          <section data-tour="llegando" className="tarjeta lg:col-span-2 p-6 flex flex-col sm:flex-row sm:items-center gap-5">
            <span className="w-14 h-14 rounded-2xl bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
              <ClipboardPen size={28} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-slate-900">Operación interna</h2>
              <p className="mt-1 text-sm text-slate-600">
                Las solicitudes de las áreas no se atienden mientras esté activa. Cuando llegue una unidad, regístrala
                directamente con su falla, diagnóstico y reparación.
              </p>
            </div>
            <Boton
              tamano="lg"
              onClick={() => navigate("/mecanico/registro-directo")}
              icono={<ClipboardPen size={18} />}
              className="shrink-0"
            >
              Nuevo registro directo
            </Boton>
          </section>
        ) : (
        /* ─── Solicitudes que están llegando ─── */
        <section data-tour="llegando" className="tarjeta lg:col-span-2" aria-labelledby="titulo-llegando">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="titulo-llegando" className="text-base font-semibold text-slate-900">Solicitudes que están llegando</h2>
              <p className="text-xs text-slate-500 mt-0.5">Las más recientes primero. Cuando llegue la unidad, pulsa “Atender”.</p>
            </div>
            {totalPendientes > 0 && (
              <button onClick={() => navigate(BANDEJA)} className="text-sm font-semibold text-institucional hover:underline">
                Ver todas ({totalPendientes})
              </button>
            )}
          </div>

          {bandeja.cargando ? (
            <div className="p-5"><Esqueleto tipo="tabla" etiqueta="Cargando solicitudes" /></div>
          ) : bandeja.error ? (
            <div className="p-5"><Alerta>{bandeja.error}</Alerta></div>
          ) : pendientes.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <CheckCircle2 size={34} className="mx-auto text-emerald-600" />
              <p className="mt-3 text-sm font-medium text-slate-700">No hay solicitudes esperando</p>
              <p className="mt-1 text-sm text-slate-500">Cuando un área envíe una, aparecerá aquí y te avisará la campana.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendientes.slice(0, 6).map((p) => (
                <SolicitudLlegando key={p.id} p={p} onAtender={() => setRecibiendo(p)} />
              ))}
            </ul>
          )}
        </section>
        )}

        {/* ─── Accesos rápidos ─── */}
        <nav data-tour="accesos" aria-label="Accesos rápidos" className="tarjeta p-2">
          <p className="px-3 pt-2 pb-1 text-xs font-medium text-slate-500">Accesos rápidos</p>
          <ul>
            {accesos.map((a) => (
              <li key={a.to}>
                <button
                  onClick={() => navigate(a.to)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-slate-50 transition group"
                >
                  <span className="w-10 h-10 rounded-xl bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
                    {a.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-800">{a.titulo}</span>
                    <span className="block text-xs text-slate-500">{a.texto}</span>
                  </span>
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-institucional transition-colors shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* ─── Mis vehículos en el taller ─── */}
      <h2 data-tour="mis-vehiculos" className="text-base font-semibold text-slate-900">Mis vehículos en el taller</h2>
      <p className="text-sm text-slate-600 mb-3">Toca uno para seguir con su reparación</p>

      {servicios.cargando ? (
        <Esqueleto tipo="tarjetas" etiqueta="Cargando" />
      ) : servicios.error ? (
        <Alerta>{servicios.error}</Alerta>
      ) : activas.length === 0 ? (
        <div className="tarjeta p-8 text-center">
          <CarFront size={34} className="mx-auto text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-700">No tienes vehículos en el taller</p>
          <p className="mt-1 text-sm text-slate-500">Al atender una solicitud, la unidad aparecerá aquí.</p>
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
                      <span className="text-base font-semibold text-slate-800 truncate">{nombreVehiculo(s.vehiculo)}</span>
                      <EstadoBadge estado={s.estado} modalidad={s.modalidad} />
                    </span>
                    {/* Gris oscuro con flecha: el guinda se reserva para acciones y lo activo */}
                    <span className="flex items-start gap-1.5 text-sm text-slate-700 font-medium mt-1">
                      <ArrowRight size={15} className="shrink-0 mt-0.5 text-slate-500" aria-hidden />
                      {pasoSiguiente(s).texto}
                    </span>
                    <span className="block text-xs text-slate-500 mt-0.5">
                      {[s.vehiculo?.placas, s.vehiculo?.area].filter(Boolean).join(" · ")}
                      {" · "}
                      {s.modalidad === "directa"
                        ? "Registro directo"
                        : conFotos && <><Camera size={11} className="inline -mt-px" /> {n} de 3 fotos</>}
                    </span>
                  </span>
                  <ChevronRight size={20} className="text-slate-300 shrink-0" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* ─── Rezago de las áreas y mantenimiento preventivo ─── */}
      <div className="mt-8 grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <RezagoAreas bandeja={BANDEJA} />
        <AvisosPreventivo historial="/mecanico/historial" />
      </div>

      {recibiendo && (
        <Recibir
          peticion={recibiendo}
          onClose={() => setRecibiendo(null)}
          onRecibida={alAtender}
          onContinuar={(p) => navigate(`/mecanico/reparaciones/${p.solicitud.id}`)}
        />
      )}
    </DashboardLayout>
  );
}

// Una solicitud recién llegada: quién la pide, qué unidad, la falla y el plazo
function SolicitudLlegando({ p, onAtender }) {
  const nueva = esNueva(p);
  const plazo = plazoDe(p.fecha);
  return (
    <li className={`px-5 py-4 flex flex-col sm:flex-row sm:items-start gap-3 ${nueva ? "bg-institucional/[0.03]" : ""}`}>
      <span className="relative w-10 h-10 rounded-xl bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
        <ClipboardCheck size={20} />
        {nueva && <span aria-hidden className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-institucional ring-2 ring-white" />}
      </span>

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900">
            <Building2 size={14} className="text-slate-500" aria-hidden /> {p.area || "Área"}
          </span>
          {nueva && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-institucional text-white">Nueva</span>}
          <span className="text-xs text-slate-500">{haceCuanto(p.fecha)}</span>
        </p>
        <p className="mt-1 text-sm text-slate-700">
          <span className="font-medium">{p.vehiculo?.nombre || "Unidad"}</span>
          {p.vehiculo?.placas && <span className="text-slate-500"> · {p.vehiculo.placas}</span>}
          <span className="text-slate-500"> · </span>
          <span className="font-mono text-xs text-slate-500">{p.folio}</span>
        </p>
        {p.descripcion_falla && (
          <p className="mt-1 text-sm text-slate-600 line-clamp-2">“{p.descripcion_falla}”</p>
        )}
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${plazo.texto}`}>
            <span aria-hidden className={`w-1.5 h-1.5 rounded-full ${plazo.punto}`} />
            {textoVence(p.fecha)}
          </span>
          {p.solicitante_nombre && (
            <span className="inline-flex items-center gap-1 text-slate-500">
              <UserRound size={12} aria-hidden /> {p.solicitante_nombre}
            </span>
          )}
        </p>
      </div>

      <div className="flex sm:flex-col gap-2 shrink-0">
        <Boton tamano="sm" icono={<ClipboardCheck size={14} />} onClick={onAtender}>
          Atender
        </Boton>
        <BotonVer
          texto="Ver carta"
          generar={(v) => descargarSolicitudPdf(p, v)}
          title="Abre la carta de solicitud en otra pestaña"
        />
      </div>
    </li>
  );
}
