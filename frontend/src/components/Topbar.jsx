// src/components/Topbar.jsx
import { useEffect, useRef, useState } from "react";
import { AUTO_ACTUALIZAR_MS } from "../hooks/useAutoActualizar";
import { useDebounce } from "../hooks/useDebounce";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLE_COLOR, ROLE_LABEL, ROLES, VEHICULOS_BASE } from "../config/roles";
import { ESTADO_LABEL, SOLICITUDES_BASE, formatFecha } from "../config/solicitudes";
import { generalApi } from "../api/general";
import { TEMAS, useTema } from "../config/tema";
import { PantallaTransicion } from "./ui";
import { DURACION_TRANSICION, esperar } from "../utils/transicion";
import {
  Bell, Search, Car, ClipboardList, Loader2, X, UserCog, LogOut, CheckCircle2, Wrench, ShoppingCart,
  CarFront, XCircle, Clock, CalendarX, Compass, Sun, Moon, Monitor, Inbox,
} from "lucide-react";

const ICONO_TEMA = { claro: <Sun size={14} />, oscuro: <Moon size={14} />, sistema: <Monitor size={14} /> };

// Ícono y color de cada tipo de aviso de la campana
const TIPO_AVISO = {
  // Parque vehicular: solicitud que acaba de llegar de un área
  nueva_solicitud: { icono: <Inbox size={16} />, color: "bg-institucional/10 text-institucional" },
  orden_compra: { icono: <ShoppingCart size={16} />, color: "bg-amber-100 text-amber-900" },
  reasignada: { icono: <Wrench size={16} />, color: "bg-blue-100 text-blue-700" },
  en_taller: { icono: <Wrench size={16} />, color: "bg-amber-100 text-amber-900" },
  // Cuentas de área
  listo: { icono: <CheckCircle2 size={16} />, color: "bg-emerald-100 text-emerald-700" },
  entregada: { icono: <CarFront size={16} />, color: "bg-slate-100 text-slate-700" },
  descartada: { icono: <XCircle size={16} />, color: "bg-red-100 text-red-700" },
  // Vigencia de la solicitud: falta llevar la unidad / se canceló por no llevarla
  por_vencer: { icono: <Clock size={16} />, color: "bg-amber-100 text-amber-900" },
  vencida: { icono: <CalendarX size={16} />, color: "bg-red-100 text-red-700" },
};

const TEXTOS_CAMPANA = {
  admin: { subtitulo: "Órdenes de compra por atender", vacio: "No hay órdenes de compra por atender" },
  mecanico: { subtitulo: "Solicitudes nuevas, por vencer y tus servicios", vacio: "No hay avisos por ahora" },
  area: { subtitulo: "Tus solicitudes y vehículos", vacio: "No tienes avisos por ahora" },
};

// Cierra un menú al hacer clic fuera de él
function useClickFuera(ref, onFuera) {
  const callback = useRef(onFuera);
  callback.current = onFuera;
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) callback.current();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref]);
}

export default function Topbar({ onToggleSidebar, menuAbierto = false, onRecorrido, title = "Panel", subtitle = "" }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  // Tablet y celular: el buscador se abre a todo el ancho bajo la barra
  const [buscando, setBuscando] = useState(false);
  const userRef = useRef(null);
  useClickFuera(userRef, () => setUserMenuOpen(false));

  // Al cerrar sesión se muestra la pantalla de transición un momento antes de salir
  const [saliendo, setSaliendo] = useState(false);
  const handleLogout = async () => {
    if (saliendo) return;
    setUserMenuOpen(false);
    setSaliendo(true);
    await esperar(DURACION_TRANSICION);
    logout();
    navigate("/login", { replace: true });
  };

  const roleLabel = user?.rol_nombre || ROLE_LABEL[role] || "Usuario";
  const roleColor = ROLE_COLOR[role] || "bg-slate-500";
  const base =
    role === ROLES.ADMIN ? "/admin"
      : role === ROLES.AREA ? "/area"
        : role === ROLES.SUPERUSUARIO ? "/sistema" : "/mecanico";
  const esTaller = role === ROLES.ADMIN || role === ROLES.MECANICO;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="h-16 px-3 sm:px-6 flex items-center gap-1.5 sm:gap-3">
        <button
          onClick={onToggleSidebar}
          data-tour="menu-boton"
          aria-expanded={menuAbierto}
          className="tactil lg:hidden p-2 rounded-lg hover:bg-slate-100"
          aria-label="Abrir menú"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Título + subtítulo. Ancho fijo en escritorio para que el buscador y
            el usuario queden en el mismo lugar en todas las pantallas */}
        <div className="min-w-0 flex-1 lg:flex-none lg:w-72 xl:w-96">
          {/* En celular el título usa hasta dos renglones en lugar de cortarse */}
          <h1 className="text-base sm:text-lg font-semibold text-slate-900 leading-tight tracking-tight line-clamp-2 sm:line-clamp-1 break-words hyphens-auto">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden sm:block text-xs text-slate-500 leading-tight mt-0.5 truncate">{subtitle}</p>
          )}
        </div>

        {/* Buscador: solo el personal del taller (en celular cada pantalla tiene
            su propio buscador). Notificaciones: todos */}
        <div className="hidden lg:block flex-1 min-w-0">
          {esTaller && <div className="max-w-md" data-tour="buscador"><Buscador role={role} /></div>}
        </div>
        {esTaller && (
          <button
            type="button"
            onClick={() => setBuscando((b) => !b)}
            aria-expanded={buscando}
            aria-controls="buscador-movil"
            aria-label={buscando ? "Cerrar búsqueda" : "Buscar"}
            className="tactil lg:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-600"
          >
            {buscando ? <X size={20} /> : <Search size={20} />}
          </button>
        )}
        {/* Repite el recorrido guiado de la pantalla */}
        {onRecorrido && (
          <button
            onClick={onRecorrido}
            data-tour="recorrido"
            className="tactil p-2 rounded-lg hover:bg-slate-100 text-slate-600"
            aria-label="Ver recorrido de esta pantalla"
            title="Ver recorrido de esta pantalla"
          >
            <Compass size={20} />
          </button>
        )}
        {/* El superusuario no opera: no tiene avisos */}
        {role && role !== ROLES.SUPERUSUARIO && <Notificaciones role={role} />}

        {/* Usuario */}
        <div className="relative" ref={userRef} data-tour="usuario">
          <button
            onClick={() => setUserMenuOpen((s) => !s)}
            className="flex items-center gap-3 pl-2 pr-3 py-1.5 rounded-lg hover:bg-slate-100 transition"
          >
            <div className={`w-8 h-8 rounded-full ${roleColor} flex items-center justify-center
                            text-white text-sm font-semibold shrink-0`}>
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block text-left w-36">
              <p className="text-sm font-semibold text-slate-800 leading-tight truncate">{user?.username}</p>
              <p className="text-xs text-slate-500 leading-tight">{roleLabel}</p>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" className="hidden sm:block text-slate-500">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-40
                            origin-top-right animate-pop">
              <div className="px-4 py-3 border-b border-slate-200">
                <p className="text-sm font-semibold text-slate-800 truncate">
                  {user?.nombre_completo || user?.username}
                </p>
                <p className="text-xs text-slate-500 truncate">{user?.email || user?.area}</p>
              </div>
              <button
                onClick={() => { setUserMenuOpen(false); navigate(`${base}/mi-cuenta`); }}
                className="w-full flex items-center gap-2 text-left px-4 py-2 text-sm text-slate-700
                           hover:bg-slate-50 hover:text-institucional transition"
              >
                <UserCog size={16} />
                Mi cuenta
              </button>
              <SelectorTema />
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 text-left px-4 py-2 text-sm text-slate-700
                           hover:bg-slate-50 hover:text-institucional transition"
              >
                <LogOut size={16} />
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
      {buscando && esTaller && (
        <div id="buscador-movil" className="lg:hidden px-4 sm:px-6 pb-3 animate-fade-in">
          <Buscador role={role} autoFocus onIr={() => setBuscando(false)} />
        </div>
      )}
      {saliendo && <PantallaTransicion texto="Cerrando sesión" detalle="Hasta pronto" />}
    </header>
  );
}

/* ═════════════ Buscador global ═════════════ */

function Buscador({ role, autoFocus = false, onIr }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  // res.texto: lo que se buscó, para saber si los resultados son de lo que está escrito
  const [res, setRes] = useState({ texto: "", vehiculos: [], solicitudes: [] });
  const [loading, setLoading] = useState(false);
  // Las sugerencias se piden cuando se deja de escribir
  const buscado = useDebounce(q.trim());
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickFuera(ref, () => setOpen(false));

  const consultar = (texto) =>
    generalApi
      .buscar(texto)
      .then((data) => ({ texto, ...data }))
      .catch(() => ({ texto, vehiculos: [], solicitudes: [] }));

  useEffect(() => {
    if (buscado.length < 2) {
      setRes({ texto: buscado, vehiculos: [], solicitudes: [] });
      setLoading(false);
      return undefined;
    }
    let cancel = false;
    setLoading(true);
    consultar(buscado)
      .then((data) => !cancel && setRes(data))
      .finally(() => !cancel && setLoading(false));
    // Si llega la respuesta de una búsqueda anterior, se ignora
    return () => {
      cancel = true;
    };
  }, [buscado]);

  const ir = (ruta) => {
    setOpen(false);
    setQ("");
    onIr?.();
    navigate(ruta);
  };

  const irVehiculo = (v) => ir(`${VEHICULOS_BASE[role]}/${v.id}`);
  const irSolicitud = (s) => ir(`${SOLICITUDES_BASE[role]}/${s.id}`);

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setOpen(false);
      e.currentTarget.blur();
    }
    if (e.key === "Enter") {
      // Enter abre el primer resultado de lo que está escrito. Si todavía no
      // llegan las sugerencias (se escribió y se dio Enter enseguida), se busca ya.
      const texto = q.trim();
      if (texto.length < 2) return;
      const abrirPrimero = (r) => {
        if (r.solicitudes[0] && /^sol/i.test(texto)) irSolicitud(r.solicitudes[0]);
        else if (r.vehiculos[0]) irVehiculo(r.vehiculos[0]);
        else if (r.solicitudes[0]) irSolicitud(r.solicitudes[0]);
      };
      if (res.texto === texto) abrirPrimero(res);
      else consultar(texto).then(abrirPrimero);
    }
  };

  const hayTexto = q.trim().length >= 2;
  // Mientras se escribe, las sugerencias anteriores se siguen viendo; "sin resultados" solo cuando ya se buscó
  const esperando = loading || res.texto !== q.trim();
  const sinResultados = hayTexto && !esperando && !res.vehiculos.length && !res.solicitudes.length;

  return (
    <div className="relative" ref={ref}>
      <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
      <input
        type="text"
        autoFocus={autoFocus}
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder={role === ROLES.ADMIN ? "Buscar vehículo, placas o folio..." : "Buscar folio o placas..."}
        aria-label="Buscar"
        className="w-full pl-10 pr-9 py-2 rounded-lg bg-slate-100 border border-transparent
                   text-sm text-slate-700 placeholder-slate-400
                   focus:outline-none focus:bg-white focus:border-institucional/40
                   focus:ring-2 focus:ring-institucional/15 transition"
      />
      {hayTexto && esperando ? (
        <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 animate-spin" />
      ) : q && (
        <button
          onClick={() => setQ("")}
          aria-label="Limpiar búsqueda"
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-slate-500 hover:text-slate-600"
        >
          <X size={14} />
        </button>
      )}

      {open && hayTexto && (
        <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl shadow-lg border border-slate-200
                        z-40 max-h-[70vh] overflow-y-auto py-1 origin-top animate-pop">
          {res.vehiculos.length > 0 && (
            <Grupo titulo="Vehículos">
              {res.vehiculos.map((v) => (
                <Resultado
                  key={`v${v.id}`}
                  icon={<Car size={16} />}
                  titulo={v.nombre}
                  detalle={v.detalle}
                  extra={v.estado === "mantenimiento" ? "En taller" : v.estado === "baja" ? "Baja" : null}
                  onClick={() => irVehiculo(v)}
                />
              ))}
            </Grupo>
          )}
          {res.solicitudes.length > 0 && (
            <Grupo titulo="Servicios">
              {res.solicitudes.map((s) => (
                <Resultado
                  key={`s${s.id}`}
                  icon={<ClipboardList size={16} />}
                  titulo={s.folio}
                  detalle={s.vehiculo}
                  extra={ESTADO_LABEL[s.estado]}
                  onClick={() => irSolicitud(s)}
                />
              ))}
            </Grupo>
          )}
          {sinResultados && (
            <p className="px-4 py-6 text-center text-sm text-slate-500">
              Sin resultados para “{q.trim()}”
            </p>
          )}
          {loading && !res.vehiculos.length && !res.solicitudes.length && (
            <p className="px-4 py-6 text-center text-sm text-slate-500">Buscando...</p>
          )}
        </div>
      )}
    </div>
  );
}

function Grupo({ titulo, children }) {
  return (
    <div className="py-1">
      <p className="px-4 pt-2 pb-1 text-xs text-slate-500 font-semibold">{titulo}</p>
      {children}
    </div>
  );
}

function Resultado({ icon, titulo, detalle, extra, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-slate-50 transition"
    >
      <span className="w-8 h-8 rounded-lg bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-slate-800 truncate">{titulo}</span>
        {detalle && <span className="block text-xs text-slate-500 truncate">{detalle}</span>}
      </span>
      {extra && (
        <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">
          {extra}
        </span>
      )}
    </button>
  );
}

/* ═════════════ Notificaciones ═════════════ */

// Mismo ritmo que las pantallas que se actualizan solas (hooks/useAutoActualizar)
const REFRESCO_MS = AUTO_ACTUALIZAR_MS;

// Último total visto. Vive fuera del componente porque la barra superior se
// vuelve a montar en cada pantalla; así la campana solo "suena" si de verdad
// llegaron pendientes nuevos (y no cada vez que se cambia de página).
// Se guarda junto con el rol para no compararlo con la sesión de otra persona.
let ultimoVisto = { role: null, total: 0 };

function Notificaciones({ role }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [data, setData] = useState({ total: 0, items: [] });
  const [open, setOpen] = useState(false);
  const [sonando, setSonando] = useState(false);
  const ref = useRef(null);
  useClickFuera(ref, () => setOpen(false));

  // Se actualiza al cambiar de pantalla y cada 20 segundos
  useEffect(() => {
    let cancel = false;
    const cargar = () =>
      generalApi
        .notificaciones()
        .then((d) => {
          if (cancel) return;
          if (ultimoVisto.role === role && d.total > ultimoVisto.total) setSonando(true);
          ultimoVisto = { role, total: d.total };
          setData(d);
        })
        .catch(() => {});
    cargar();
    const timer = setInterval(cargar, REFRESCO_MS);
    return () => {
      cancel = true;
      clearInterval(timer);
    };
  }, [location.pathname, role]);

  const abrir = (n) => {
    setOpen(false);
    navigate(n.ruta || `${SOLICITUDES_BASE[role]}/${n.solicitud_id}`);
  };

  const textos = TEXTOS_CAMPANA[role] || TEXTOS_CAMPANA.mecanico;
  const esArea = role === ROLES.AREA;

  return (
    <div className="relative" ref={ref} data-tour="campana">
      <button
        onClick={() => setOpen((o) => !o)}
        className="tactil relative p-2 rounded-lg hover:bg-slate-100 text-slate-600"
        // El nombre incluye el mismo número que se ve en el globo (WCAG 2.5.3)
        aria-label={
          data.total
            ? `${data.total > 9 ? "9+" : data.total} ${data.total === 1 ? "pendiente" : "pendientes"} en notificaciones`
            : "Notificaciones"
        }
      >
        <Bell
          size={20}
          className={`origin-top ${sonando ? "animate-ring" : ""}`}
          onAnimationEnd={() => setSonando(false)}
        />
        {data.total > 0 && (
          <span
            key={data.total}
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full
                       bg-institucional text-white text-[10px] font-bold flex items-center justify-center animate-pop"
          >
            {data.total > 9 ? "9+" : data.total}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-lg
                        border border-slate-200 z-40 overflow-hidden origin-top-right animate-pop">
          <div className="px-4 py-3 border-b border-slate-100">
            <p className="text-sm font-semibold text-slate-800">{esArea ? "Avisos" : "Pendientes"}</p>
            <p className="text-xs text-slate-500">{textos.subtitulo}</p>
          </div>
          {data.items.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <CheckCircle2 size={28} className="mx-auto text-emerald-500" />
              <p className="mt-2 text-sm text-slate-500">{textos.vacio}</p>
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {data.items.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => abrir(n)}
                    className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 transition"
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0
                        ${(TIPO_AVISO[n.tipo] || TIPO_AVISO.en_taller).color}`}
                    >
                      {(TIPO_AVISO[n.tipo] || TIPO_AVISO.en_taller).icono}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-slate-800">{n.titulo}</span>
                      <span className="block text-xs text-slate-500 truncate">{n.texto}</span>
                      <span className="block text-xs text-slate-500 mt-0.5">
                        {/* El área no ve los pasos internos del taller */}
                        {n.estado && !esArea ? `${ESTADO_LABEL[n.estado]} · ` : ""}{formatFecha(n.fecha, true)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}


// Tema de la interfaz: Claro, Oscuro o Automático (por hora: oscuro de 6:00 p. m. a 7:00 a. m.)
function SelectorTema() {
  const { preferencia, cambiar } = useTema();
  return (
    <div className="px-4 py-2 border-y border-slate-100 my-1">
      <p id="tema-titulo" className="text-xs font-medium text-slate-500 mb-1.5">Tema</p>
      <div role="radiogroup" aria-labelledby="tema-titulo" className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-0.5">
        {TEMAS.map((t) => {
          const activo = preferencia === t.valor;
          return (
            <button
              key={t.valor}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => cambiar(t.valor)}
              title={t.valor === "sistema" ? "Oscuro de 6:00 p. m. a 7:00 a. m.; claro el resto del día" : `Tema ${t.label.toLowerCase()}`}
              className={`flex flex-col items-center gap-0.5 rounded-md py-1.5 text-xs font-semibold transition
                ${activo ? "bg-white text-institucional shadow-sm" : "text-slate-600 hover:text-slate-800"}`}
            >
              {ICONO_TEMA[t.valor]}
              {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
