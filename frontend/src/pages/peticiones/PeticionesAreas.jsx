// src/pages/peticiones/PeticionesAreas.jsx
// "Solicitudes": lo que piden las áreas desde la página de inicio.
// Cada solicitud es una carta del área dirigida al Coordinador de Parque
// Vehicular: unidad, falla que presenta y nombre de quien solicita (sin firmas).
// Mecánico: cuando llega la unidad pulsa "Atender" y se abre el servicio
// (diagnóstico, formato de ingreso, orden de compra, evidencia y entrega).
// También puede descartarla con un motivo. La carta se descarga en PDF.
// Admin: solo consulta (los precios se capturan en la orden de compra).
// Cada pendiente tiene vigencia (config/espera.js): vigente, por vencer (amarillo)
// y, pasado el límite, se cancela sola y pasa a "Vencidas" con el motivo.
// La búsqueda, los filtros y la paginación los resuelve el backend (10 por página).
import { useCallback, useEffect, useState } from "react";
import { useAutoActualizar } from "../../hooks/useAutoActualizar";
import { useDebounce } from "../../hooks/useDebounce";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Boton, Alerta, Modal, Field, TextArea, Paginacion, inputClass } from "../../components/ui";
import { peticionesApi } from "../../api/peticiones";
import { useAuth } from "../../context/AuthContext";
import { menusForRole } from "../../config/menus";
import { ROLES } from "../../config/roles";
import { SOLICITUDES_BASE } from "../../config/solicitudes";
import { PLAZOS, DIAS_LIMITE, plazoDe, textoVence, fechaCorta, aFecha } from "../../config/espera";
import TablaMateriales from "../../components/peticiones/TablaMateriales";
import { descargarSolicitudPdf } from "../../utils/pdfs";
import {
  Inbox, CarFront, XCircle, Building2, Clock, FileDown, UserRound,
  CheckCircle2, ArrowRight, Search, Archive, ArrowLeft, Eye,
} from "lucide-react";
import { useCamposVacios } from "../../hooks/useCamposVacios";
import ConfirmModal from "../../components/ConfirmModal";
import { nombreVehiculo } from "../../utils/vehiculo";
import Esqueleto from "../../components/ui/Esqueleto";

const PESTANAS = [
  { valor: "pendiente", label: "Pendientes" },
  { valor: "atendida", label: "Atendidas" },
  { valor: "descartada", label: "Descartadas" },
  { valor: "vencida", label: "Vencidas" },
];

const VACIO = {
  pendiente: "No hay solicitudes pendientes",
  atendida: "Aún no se ha atendido ninguna solicitud",
  descartada: "No hay solicitudes descartadas",
  vencida: "Ninguna solicitud ha vencido",
};

function fechaHora(iso) {
  if (!iso) return "—";
  return aFecha(iso).toLocaleString("es-MX", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function PeticionesAreas() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const { menu, secondaryMenu } = menusForRole(role);
  const esMecanico = role === ROLES.MECANICO;

  const [estado, setEstado] = useState("pendiente");
  const [datos, setDatos] = useState(null); // página actual: { items, total, paginas, conteo, areas, ... }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [descartando, setDescartando] = useState(null);
  const [recibiendo, setRecibiendo] = useState(null);

  // Filtros (las pendientes llegan del backend de la más antigua a la más reciente)
  const [pagina, setPagina] = useState(1);
  const [q, setQ] = useState("");
  const [plazo, setPlazo] = useState("");
  const [area, setArea] = useState("");
  const [orden, setOrden] = useState("antiguas");
  // Vencidas: false = las que siguen en la bandeja; true = las que ya se limpiaron
  const [verArchivadas, setVerArchivadas] = useState(false);
  const [limpiando, setLimpiando] = useState(false); // ventana de confirmación abierta
  const [archivando, setArchivando] = useState(false);
  const [aviso, setAviso] = useState("");

  const buscar = useDebounce(q.trim()); // lo escrito, cuando se deja de escribir
  // Una búsqueda nueva empieza en la página 1
  useEffect(() => {
    setPagina(1);
  }, [buscar]);

  const cargar = useCallback(() => {
    setLoading(true);
    setError("");
    peticionesApi
      .pagina({ estado, pagina, q: buscar, area, plazo, orden, archivadas: verArchivadas ? 1 : "" })
      .then(setDatos)
      .catch((e) => setError(e.message || "No se pudieron cargar las solicitudes"))
      .finally(() => setLoading(false));
  }, [estado, pagina, buscar, area, plazo, orden, verArchivadas]);

  useEffect(cargar, [cargar]);

  // Las solicitudes nuevas de las áreas aparecen sin recargar la página
  useAutoActualizar(() =>
    peticionesApi
      .pagina({ estado, pagina, q: buscar, area, plazo, orden, archivadas: verArchivadas ? 1 : "" })
      .then(setDatos)
      .catch(() => {})
  );

  // Cada filtro nuevo empieza en la página 1
  const filtrar = (setter) => (valor) => {
    setter(valor);
    setPagina(1);
  };

  const cambiarPestana = (valor) => {
    setEstado(valor);
    setPagina(1);
    setPlazo("");
    setArea("");
    setOrden(valor === "pendiente" ? "antiguas" : "recientes");
    setVerArchivadas(false);
    setAviso("");
  };

  const verLimpiadas = (si) => {
    setVerArchivadas(si);
    setPagina(1);
    setAviso("");
  };

  // "Limpiar vencidas": se quitan de la bandeja, pero siguen guardadas para el
  // rezago de las áreas, el panel de control y los reportes.
  const limpiarVencidas = async () => {
    setArchivando(true);
    try {
      const { archivadas } = await peticionesApi.archivarVencidas();
      setLimpiando(false);
      setPagina(1);
      setAviso(
        archivadas === 1 ? "Se limpió 1 solicitud vencida." : `Se limpiaron ${archivadas} solicitudes vencidas.`
      );
      cargar();
    } catch (e) {
      setLimpiando(false);
      setError(e.message || "No se pudieron limpiar las solicitudes vencidas");
    } finally {
      setArchivando(false);
    }
  };

  const pendientes = estado === "pendiente";
  const visibles = datos?.items || [];
  const areas = datos?.areas || [];
  const conteo = datos?.conteo || {};
  const porEstado = datos?.por_estado || {};
  const hayFiltro = Boolean(buscar || area || plazo);
  const vencidas = datos?.vencidas; // { en_bandeja, archivadas } solo en la pestaña Vencidas

  // "Ver carta": la pestaña se abre en el clic para que el navegador no la bloquee
  const verCarta = async (p) => {
    const ventana = window.open("", "_blank");
    try {
      await descargarSolicitudPdf(p, ventana || undefined);
    } catch (e) {
      ventana?.close();
      setError(e.message || "No se pudo abrir la carta");
    }
  };

  const irAlServicio = (p) => navigate(`${SOLICITUDES_BASE[role]}/${p.solicitud.id}`);
  const actualizar = (p) =>
    setDatos((d) => (d ? { ...d, items: d.items.map((x) => (x.id === p.id ? p : x)) } : d));

  return (
    <DashboardLayout
      menu={menu}
      secondaryMenu={secondaryMenu}
      title="Solicitudes"
      subtitle="Lo que piden las áreas para sus vehículos"
    >
      {/* En celular, cuatro columnas iguales para que quepan las cuatro pestañas */}
      <div data-tour="pestanas" className="mb-4 grid grid-cols-4 sm:inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
        {PESTANAS.map((t) => (
          <button
            key={t.valor}
            onClick={() => cambiarPestana(t.valor)}
            className={`whitespace-nowrap px-1 sm:px-4 py-1.5 rounded-lg text-[13px] sm:text-sm font-medium transition ${
              estado === t.valor ? "bg-white text-institucional shadow-sm" : "text-slate-600 hover:text-slate-800"
            }`}
          >
            {t.label}
            {/* Cuántas hay en la pestaña */}
            {porEstado[t.valor] > 0 && (
              <span className={`ml-1 sm:ml-1.5 text-xs tabular-nums ${estado === t.valor ? "text-institucional" : "text-slate-500"}`}>
                {porEstado[t.valor]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Filtros: plazo en un renglón y búsqueda debajo */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 mb-5
                      flex flex-col gap-3">
        {pendientes && (
          <div className="flex flex-col gap-2">
            <div data-tour="vigencia" className="flex flex-wrap gap-1.5" role="group" aria-label="Vigencia">
              <Chip activo={!plazo} onClick={() => filtrar(setPlazo)("")}>
                Todas <Cuenta>{conteo.todas || 0}</Cuenta>
              </Chip>
              {PLAZOS.map((x) => (
                <Chip key={x.valor} activo={plazo === x.valor} onClick={() => filtrar(setPlazo)(x.valor)}>
                  <span className={`w-2 h-2 rounded-full ${x.punto}`} />
                  {x.label}
                  <span className="hidden sm:inline text-slate-500 font-normal">({x.rango})</span>
                  <Cuenta>{conteo[x.valor] || 0}</Cuenta>
                </Chip>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Si la unidad no llega en {DIAS_LIMITE} días, la solicitud se cancela sola y pasa a “Vencidas”.
            </p>
          </div>
        )}
        <div data-tour="filtros" className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Folio, vehículo, placas o solicitante"
              aria-label="Buscar solicitud"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select
            value={area}
            onChange={(e) => filtrar(setArea)(e.target.value)}
            aria-label="Área"
            className={`${inputClass} sm:w-56`}
          >
            <option value="">Todas las áreas</option>
            {areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <select
            value={orden}
            onChange={(e) => filtrar(setOrden)(e.target.value)}
            aria-label="Orden"
            className={`${inputClass} sm:w-52`}
          >
            <option value="antiguas">Más antiguas primero</option>
            <option value="recientes">Más recientes primero</option>
          </select>
        </div>
      </div>

      {/* Vencidas: limpiar la bandeja (opcional) o consultar las que ya se limpiaron */}
      {estado === "vencida" && vencidas && (
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center gap-3">
          {verArchivadas ? (
            <>
              <p className="flex-1 text-sm text-slate-600">
                Solicitudes vencidas que se limpiaron de la bandeja. Siguen contando en el rezago de las áreas y en
                los reportes.
              </p>
              <Boton variante="secundario" tamano="sm" icono={<ArrowLeft size={14} />} onClick={() => verLimpiadas(false)}>
                Volver a vencidas
              </Boton>
            </>
          ) : (
            <>
              <p className="flex-1 text-xs text-slate-500">
                Puedes limpiar la bandeja si ya no necesitas ver las vencidas. No se borran: siguen contando en el
                rezago de las áreas y en los reportes.
                {vencidas.archivadas > 0 && (
                  <>
                    {" "}
                    <button
                      type="button"
                      onClick={() => verLimpiadas(true)}
                      className="font-medium text-institucional hover:underline"
                    >
                      Ver limpiadas ({vencidas.archivadas})
                    </button>
                  </>
                )}
              </p>
              {vencidas.en_bandeja > 0 && (
                <Boton variante="secundario" tamano="sm" icono={<Archive size={14} />} onClick={() => setLimpiando(true)}>
                  Limpiar vencidas ({vencidas.en_bandeja})
                </Boton>
              )}
            </>
          )}
        </div>
      )}

      {aviso && <Alerta tipo="exito" className="mb-4">{aviso}</Alerta>}
      {error && <Alerta className="mb-4">{error}</Alerta>}

      {loading && !datos ? (
        <Esqueleto tipo="tarjetas" etiqueta="Cargando solicitudes" />
      ) : visibles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Inbox size={44} className="mx-auto text-slate-300" />
          <p className="mt-4 text-sm font-medium text-slate-700">
            {hayFiltro
              ? "Ninguna solicitud coincide con la búsqueda o el filtro"
              : verArchivadas
                ? "No hay solicitudes vencidas limpiadas"
                : estado === "vencida" && vencidas?.archivadas > 0
                  ? "No hay solicitudes vencidas en la bandeja"
                  : VACIO[estado]}
          </p>
        </div>
      ) : (
        <>
        <ul className={`grid grid-cols-1 xl:grid-cols-2 gap-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {visibles.map((p, i) => {
            const prio = pendientes ? plazoDe(p.fecha) : null;
            return (
            <li
              key={p.id}
              data-tour={i === 0 ? "tarjeta" : undefined}
              className="animate-fade-up bg-white rounded-2xl border border-slate-200
                         shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col"
            >
              <div className="px-5 pt-4 flex items-center justify-between gap-3 flex-wrap">
                <span className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-institucional">{p.folio}</span>
                  {prio && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${prio.chip}`}
                      title={`${prio.label}. Fecha límite: ${fechaCorta(prio.vence)}`}
                    >
                      <Clock size={11} aria-hidden />
                      {textoVence(p.fecha)}
                    </span>
                  )}
                  {p.estado === "vencida" && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                      Vencida
                    </span>
                  )}
                </span>
                <span className="text-xs text-slate-500">Enviada {fechaHora(p.fecha)}</span>
              </div>

              <div className="px-5 py-4 flex items-start gap-3">
                <span className="w-11 h-11 rounded-xl bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
                  <CarFront size={21} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-800 truncate">{nombreVehiculo(p.vehiculo)}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {[p.vehiculo?.marca, p.vehiculo?.modelo, p.vehiculo?.placas, p.vehiculo?.noInventario]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Building2 size={13} aria-hidden />
                      {p.area || "Sin área"}
                    </span>
                    {p.solicitante_nombre && (
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <UserRound size={13} className="text-slate-500 shrink-0" aria-hidden />
                        <span className="text-slate-500">Solicita:</span>
                        <span className="font-semibold text-slate-800 break-words">{p.solicitante_nombre}</span>
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <Falla p={p} />

              <div data-tour={i === 0 ? "acciones" : undefined} className="mt-auto px-5 py-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                {p.estado === "pendiente" && esMecanico && (
                  <>
                    {p.vehiculo?.estado === "mantenimiento" && (
                      <span className="mr-auto text-xs font-medium text-amber-900">La unidad ya está en el taller</span>
                    )}
                    <Boton
                      variante="secundario"
                      tamano="sm"
                      icono={<XCircle size={14} />}
                      onClick={() => setDescartando(p)}
                    >
                      Descartar
                    </Boton>
                    <Boton
                      tamano="sm"
                      icono={<CheckCircle2 size={14} />}
                      onClick={() => setRecibiendo(p)}
                      disabled={p.vehiculo?.estado === "mantenimiento"}
                      title="Recibe la unidad y abre su servicio"
                    >
                      Atender
                    </Boton>
                  </>
                )}
                {p.estado === "pendiente" && !esMecanico && (
                  <span className="mr-auto text-xs text-slate-500">
                    Esperando a que llegue la unidad al taller
                  </span>
                )}
                {p.estado === "atendida" && (
                  <p className="mr-auto text-xs text-slate-500">
                    Servicio{" "}
                    {p.solicitud ? (
                      <button
                        onClick={() => irAlServicio(p)}
                        className="font-mono font-semibold text-institucional hover:underline"
                      >
                        {p.solicitud.folio}
                      </button>
                    ) : (
                      "—"
                    )}
                    {p.atendida_por && ` · ${p.atendida_por}`} · {fechaHora(p.atendida_at)}
                  </p>
                )}
                {p.estado === "vencida" && (
                  <p className="mr-auto text-xs text-slate-500">
                    <span className="font-semibold text-red-700">La unidad no llegó.</span> Se canceló sola el{" "}
                    {fechaHora(p.atendida_at)}
                  </p>
                )}
                {p.estado === "descartada" && (
                  <p className="mr-auto text-xs text-slate-500">
                    <span className="font-semibold text-slate-600">Motivo:</span> {p.motivo_descarte}
                    {p.atendida_por && ` · ${p.atendida_por}`}
                  </p>
                )}
                <Boton
                  variante="fantasma"
                  tamano="sm"
                  icono={<Eye size={14} />}
                  onClick={() => verCarta(p)}
                  title="Abre la carta de solicitud en otra pestaña"
                >
                  Ver carta
                </Boton>
                <Boton
                  variante="fantasma"
                  tamano="sm"
                  icono={<FileDown size={14} />}
                  onClick={() => descargarSolicitudPdf(p)}
                  title="Descarga la carta de solicitud en PDF"
                >
                  Descargar PDF
                </Boton>
              </div>
            </li>
            );
          })}
        </ul>
        <Paginacion
          className="mt-5"
          pagina={datos.pagina}
          paginas={datos.paginas}
          total={datos.total}
          porPagina={datos.por_pagina}
          onCambiar={(n) => {
            setPagina(n);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
        </>
      )}

      {recibiendo && (
        <Recibir
          peticion={recibiendo}
          onClose={() => setRecibiendo(null)}
          onRecibida={actualizar}
          onContinuar={irAlServicio}
        />
      )}

      <ConfirmModal
        open={limpiando}
        onClose={() => setLimpiando(false)}
        onConfirm={limpiarVencidas}
        loading={archivando}
        tono="confirmar"
        title="¿Limpiar las solicitudes vencidas?"
        confirmLabel="Sí, limpiar"
        loadingLabel="Limpiando..."
      >
        Se quitarán de esta bandeja{" "}
        {vencidas?.en_bandeja === 1 ? "1 solicitud vencida" : `${vencidas?.en_bandeja || 0} solicitudes vencidas`}. No se
        borran: podrás consultarlas en “Ver limpiadas” y seguirán contando en el rezago de las áreas y en los reportes.
      </ConfirmModal>

      {descartando && (
        <Descartar
          peticion={descartando}
          onClose={() => setDescartando(null)}
          onListo={() => {
            setDescartando(null);
            cargar();
          }}
        />
      )}
    </DashboardLayout>
  );
}

// Lo que el área escribió en su carta. Desde tablet va en una línea con
// "Ver más" (la tarjeta queda baja); en celular se ve como antes, hasta 6 líneas.
// Las solicitudes anteriores al cambio no tienen descripción: muestran los
// materiales que pidieron.
function Falla({ p }) {
  const [completa, setCompleta] = useState(false);
  if (p.descripcion_falla) {
    const larga = p.descripcion_falla.length > 90 || p.descripcion_falla.includes("\n");
    return (
      <div className="mx-5 mb-4 rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
        <p className={`text-sm text-slate-700 whitespace-pre-line break-words ${completa ? "" : "line-clamp-6 sm:line-clamp-1"}`}>
          <span className="font-semibold text-slate-600">Falla: </span>
          {p.descripcion_falla}
        </p>
        {larga && (
          <button
            type="button"
            onClick={() => setCompleta((c) => !c)}
            aria-expanded={completa}
            className="hidden sm:inline mt-1 text-xs font-medium text-institucional hover:underline rounded"
          >
            {completa ? "Ver menos" : "Ver más"}
          </button>
        )}
      </div>
    );
  }
  if (p.materiales?.length) {
    return (
      <div className="mx-5 mb-4">
        <TablaMateriales materiales={p.materiales} />
      </div>
    );
  }
  return null;
}

function Chip({ activo, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition
        ${activo
          ? "border-institucional bg-institucional/5 text-institucional"
          : "border-slate-200 text-slate-600 hover:border-slate-300"}`}
    >
      {children}
    </button>
  );
}

function Cuenta({ children }) {
  return <span className="ml-0.5 px-1.5 rounded-full bg-slate-100 text-slate-600 tabular-nums">{children}</span>;
}

// "Atender": parque vehicular recibe la unidad y se abre su servicio (paso Diagnóstico).
function Recibir({ peticion, onClose, onRecibida, onContinuar }) {
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [recibida, setRecibida] = useState(null);

  const atender = async () => {
    setError("");
    setGuardando(true);
    try {
      const p = await peticionesApi.recibir(peticion.id);
      setRecibida(p);
      onRecibida(p);
    } catch (e) {
      setError(e.message || "No se pudo atender la solicitud");
      setGuardando(false);
    }
  };

  const v = peticion.vehiculo || {};

  if (recibida) {
    return (
      <Modal titulo="Solicitud atendida" subtitulo={`${recibida.folio} · ${nombreVehiculo(v)}`} onClose={onClose} ancho="max-w-xl">
        <div className="p-6 text-center">
          <span className="mx-auto w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center animate-check">
            <CheckCircle2 size={30} />
          </span>
          <p className="mt-4 text-sm text-slate-600">
            Se abrió el servicio <span className="font-mono font-semibold text-slate-800">{recibida.solicitud?.folio}</span>.
            Sigue el diagnóstico de la unidad.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-2">
            <Boton variante="contorno" icono={<FileDown size={16} />} onClick={() => descargarSolicitudPdf(recibida)}>
              Descargar carta
            </Boton>
            <Boton icono={<ArrowRight size={16} />} onClick={() => onContinuar(recibida)}>
              Continuar con el diagnóstico
            </Boton>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal titulo="Atender solicitud" subtitulo={`${peticion.folio} · ${nombreVehiculo(v)} · ${peticion.area}`} onClose={onClose} ancho="max-w-xl">
      <div className="p-6 space-y-4">
        {error && <Alerta>{error}</Alerta>}
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-slate-50 px-3 py-2 min-w-0">
            <dt className="text-slate-500">Vehículo</dt>
            <dd className="mt-0.5 font-semibold text-slate-800 truncate">
              {[nombreVehiculo(v), v.placas].filter(Boolean).join(" · ")}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-3 py-2 min-w-0">
            <dt className="text-slate-500">Solicita</dt>
            <dd className="mt-0.5 font-semibold text-slate-800 truncate">{peticion.solicitante_nombre || "—"}</dd>
          </div>
        </dl>
        {peticion.descripcion_falla && (
          <div className="rounded-lg border border-slate-200 px-3 py-2">
            <p className="text-xs text-slate-500">Falla que presenta</p>
            <p className="mt-0.5 text-sm text-slate-700 whitespace-pre-line break-words">{peticion.descripcion_falla}</p>
          </div>
        )}
        <p className="text-sm text-slate-600">
          Al atenderla, la unidad queda en el taller y se abre su servicio en el paso de diagnóstico.
        </p>
        <div className="flex justify-end gap-2">
          <Boton variante="fantasma" onClick={onClose}>Cancelar</Boton>
          <Boton icono={<CheckCircle2 size={16} />} onClick={atender} disabled={guardando}>
            {guardando ? "Guardando..." : "Atender y abrir servicio"}
          </Boton>
        </div>
      </div>
    </Modal>
  );
}

function Descartar({ peticion, onClose, onListo }) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const { errores, validar, limpiar } = useCamposVacios();

  const confirmar = async () => {
    if (!validar({ motivo: !motivo.trim() && "Rellena este campo con el motivo por el que no procede" })) return;
    setGuardando(true);
    try {
      await peticionesApi.descartar(peticion.id, motivo);
      onListo();
    } catch (e) {
      setError(e.message || "No se pudo descartar");
      setGuardando(false);
    }
  };

  return (
    <Modal titulo="Descartar solicitud" subtitulo={`${peticion.folio} · ${nombreVehiculo(peticion.vehiculo)}`} onClose={onClose}>
      <div className="p-6 space-y-4">
        {error && <Alerta>{error}</Alerta>}
        <Field label="Motivo" required error={errores.motivo}>
          <TextArea
            value={motivo}
            onChange={(v) => {
              setMotivo(v);
              limpiar("motivo");
            }}
            rows={3}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Boton variante="fantasma" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton variante="peligro" onClick={confirmar} disabled={guardando}>
            {guardando ? "Descartando..." : "Descartar"}
          </Boton>
        </div>
      </div>
    </Modal>
  );
}
