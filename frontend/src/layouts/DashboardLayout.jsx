// src/layouts/DashboardLayout.jsx
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { X, ShieldAlert } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import Topbar from "../components/Topbar";
import SystemStatus from "../components/layout/SystemStatus";
import { useRecorrido } from "../hooks/useRecorrido";
import { precargar } from "../config/pantallas";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../config/roles";
import { useModoInterno } from "../hooks/useModoInterno";
import { useTextos } from "../utils/textos";
import { useModulos } from "../utils/modulos";

// La franja de "Operación interna activa" se ve solo unos minutos desde que
// aparece por primera vez (en esta pestaña); al volver a activarse el modo, se
// muestra otra vez.
const AVISO_INTERNO_KEY = "aviso_interno_desde";
const AVISO_INTERNO_MS = 3 * 60 * 1000;

function useAvisoTemporal(activo) {
  const [, refrescar] = useState(0);
  let desde = null;
  try {
    if (!activo) sessionStorage.removeItem(AVISO_INTERNO_KEY);
    else {
      desde = Number(sessionStorage.getItem(AVISO_INTERNO_KEY)) || null;
      if (!desde) {
        desde = Date.now();
        sessionStorage.setItem(AVISO_INTERNO_KEY, String(desde));
      }
    }
  } catch {
    desde = activo ? Date.now() : null; // sin sessionStorage: se ve en cada pantalla
  }
  const resta = desde ? desde + AVISO_INTERNO_MS - Date.now() : 0;
  // Se oculta sola al cumplirse el tiempo, aunque no se cambie de pantalla
  useEffect(() => {
    if (resta <= 0) return undefined;
    const t = setTimeout(() => refrescar((n) => n + 1), resta);
    return () => clearTimeout(t);
  }, [resta > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  return activo && resta > 0;
}

export default function DashboardLayout({
  children,
  menu: menuCompleto = [],
  secondaryMenu = [],
  title = "Panel",
  subtitle = "",
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const tx = useTextos();
  const { role } = useAuth();
  // Operación interna: las opciones "soloModoInterno" solo se ven en ese modo y
  // las "soloModoNormal" (solicitudes de las áreas, evidencia fotográfica) se ocultan
  const esTaller = role === ROLES.ADMIN || role === ROLES.MECANICO;
  const modoInterno = useModoInterno(esTaller);
  // Opciones de un módulo apagado por el superusuario: no se muestran
  const modulos = useModulos();
  const menu = menuCompleto.filter(
    (item) =>
      (!item.modulo || modulos[item.modulo] !== false) &&
      (item.soloModoInterno ? modoInterno : item.soloModoNormal ? !modoInterno : true)
  );
  const verAvisoInterno = useAvisoTemporal(esTaller && modoInterno);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Recorrido guiado: arranca solo la primera vez y se repite con el botón de la barra
  const iniciarRecorrido = useRecorrido(location.pathname, menu, secondaryMenu);
  const navRef = useRef(null);

  // Menú en celular: Esc lo cierra; al abrir, el foco entra al menú y al cerrar
  // regresa al botón ☰ (así se puede usar con teclado o lector de pantalla)
  useEffect(() => {
    if (!sidebarOpen) return undefined;
    navRef.current?.querySelector("button")?.focus();
    const alPulsar = (e) => {
      if (e.key === "Escape") cerrarMenu();
    };
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [sidebarOpen]);

  const cerrarMenu = () => {
    setSidebarOpen(false);
    document.querySelector('[data-tour="menu-boton"]')?.focus();
  };

  const isActive = (item) => {
    if (!item.to) return false;
    const current = location.pathname;
    if (current === item.to) return true;
    const rootPaths = ["/admin", "/mecanico", "/area", "/sistema"];
    if (rootPaths.includes(item.to)) return false;
    return current.startsWith(item.to + "/");
  };

  // Pestaña deslizante: un fondo que se mueve detrás de la opción activa del
  // menú principal. Se mide la opción activa y la pestaña se desliza a su lugar.
  const listaRef = useRef(null);
  const [pestana, setPestana] = useState(null); // { top, height } o null si no hay opción activa
  // La primera vez aparece en su lugar (sin deslizarse desde arriba)
  const [pestanaLista, setPestanaLista] = useState(false);
  const opcionesMenu = menu.map((item) => item.to || item.label).join("|");

  useLayoutEffect(() => {
    const lista = listaRef.current;
    if (!lista) return undefined;
    const medir = () => {
      const activo = lista.querySelector('[data-activo="true"]');
      setPestana((antes) => {
        if (!activo) return antes && { ...antes, oculta: true };
        const nueva = { top: activo.offsetTop, height: activo.offsetHeight, oculta: false };
        return antes && !antes.oculta && antes.top === nueva.top && antes.height === nueva.height ? antes : nueva;
      });
    };
    medir();
    // Si cambia el tamaño (texto más grande, insignias), se vuelve a medir
    const observador = typeof ResizeObserver !== "undefined" ? new ResizeObserver(medir) : null;
    observador?.observe(lista);
    return () => observador?.disconnect();
  }, [location.pathname, opcionesMenu]);

  useEffect(() => {
    if (!pestana || pestanaLista) return undefined;
    const id = requestAnimationFrame(() => setPestanaLista(true));
    return () => cancelAnimationFrame(id);
  }, [pestana, pestanaLista]);

  return (
    <div className="min-h-screen bg-fondo flex">
      {/* ══════════ SIDEBAR ══════════ */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 bg-white border-r border-slate-200
          flex flex-col
          transform transition-transform duration-200
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Nombre de la Coordinación (sin logo: se lee igual en modo claro y oscuro) */}
        <div className="h-16 px-4 border-b border-slate-200 flex items-center gap-3">
          <span aria-hidden className="h-10 w-1 rounded-full bg-institucional shrink-0" />
          <div className="min-w-0">
            <p className="text-[13px] text-institucional font-semibold leading-tight">
              {tx.coordinacion}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 leading-tight truncate">
              {tx.municipio_corto}
            </p>
          </div>
        </div>

        {/* Navegación principal */}
        <nav ref={navRef} aria-label="Menú principal" className="flex-1 overflow-y-auto py-3">
          <p className="px-5 py-2 text-xs text-slate-500 font-semibold">
            Navegación
          </p>

          <ul ref={listaRef} className="relative flex flex-col gap-1 px-2">
            {/* Pestaña deslizante (detrás de la opción activa) */}
            {pestana && (
              <li
                aria-hidden
                className={`pointer-events-none absolute left-2 right-2 top-0 rounded-lg bg-institucional shadow-sm
                  ${pestanaLista
                    ? "transition-[transform,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                    : ""}
                  ${pestana.oculta ? "opacity-0" : "opacity-100"}`}
                style={{ transform: `translateY(${pestana.top}px)`, height: pestana.height }}
              />
            )}
            {menu.map((item) => {
              const active = isActive(item);
              return (
                <li key={item.label}>
                  <button
                    data-tour={`menu:${item.to}`}
                    data-activo={active}
                    onMouseEnter={() => item.to && precargar(item.to)}
                    onFocus={() => item.to && precargar(item.to)}
                    onClick={() => {
                      if (item.onClick) item.onClick();
                      if (item.to) navigate(item.to);
                      setSidebarOpen(false);
                    }}
                    className={`
                      w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                      text-sm font-medium transition text-left relative
                      ${
                        active
                          ? `text-white ${pestana && !pestana.oculta ? "" : "bg-institucional shadow-sm"}`
                          : "text-slate-700 hover:bg-institucional/5 hover:text-institucional"
                      }
                    `}
                  >
                    <span
                      className={`w-5 h-5 flex items-center justify-center transition
                        ${active ? "text-white" : "text-slate-500 group-hover:text-institucional"}`}
                    >
                      {item.icon}
                    </span>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge && (
                      <span
                        className={`text-xs font-semibold px-1.5 py-0.5 rounded
                          ${active ? "bg-white text-institucional" : "bg-institucional text-white"}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Sección secundaria */}
          {secondaryMenu.length > 0 && (
            <>
              <p className="px-5 pt-5 pb-2 text-xs text-slate-500 font-semibold">
                Sistema
              </p>
              <ul className="space-y-1 px-2">
                {secondaryMenu.map((item) => {
                  const active = isActive(item);
                  return (
                    <li key={item.label}>
                      <button
                        data-tour={`menu:${item.to}`}
                        onMouseEnter={() => item.to && precargar(item.to)}
                        onFocus={() => item.to && precargar(item.to)}
                        onClick={() => {
                          if (item.to) navigate(item.to);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                                   text-sm transition text-left
                                   ${active
                                     ? "bg-slate-100 text-slate-900 font-semibold"
                                     : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"}`}
                      >
                        <span className={`w-5 h-5 flex items-center justify-center
                                          ${active ? "text-institucional" : "text-slate-500"}`}>
                          {item.icon}
                        </span>
                        <span className="flex-1">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {/* Indicador de sistema */}
          <SystemStatus />
        </nav>

      </aside>

      {sidebarOpen && (
        <>
          <div
            className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden animate-fade-in"
            onClick={() => setSidebarOpen(false)}
          />
          {/* Cerrar: sobre el fondo oscuro, junto al borde del menú (celular y tablet) */}
          <button
            type="button"
            onClick={cerrarMenu}
            aria-label="Cerrar menú"
            className="lg:hidden fixed top-3 left-[16.75rem] z-40 w-10 h-10 rounded-full bg-white text-slate-700
                       shadow-md flex items-center justify-center animate-fade-in"
          >
            <X size={20} />
          </button>
        </>
      )}

      {/* ══════════ CONTENIDO ══════════ */}
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          onToggleSidebar={() => setSidebarOpen((s) => !s)}
          menuAbierto={sidebarOpen}
          title={title}
          subtitle={subtitle}
          onRecorrido={() => iniciarRecorrido()}
        />

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {/* Aviso permanente mientras el sistema está en operación interna */}
          {verAvisoInterno && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5
                         text-sm text-amber-900"
            >
              <ShieldAlert size={17} className="shrink-0 mt-0.5" aria-hidden />
              <span>
                <span className="font-semibold">Operación interna activa.</span> Las áreas no pueden entrar al
                sistema; parque vehicular registra directamente lo que pasa con cada unidad.
              </span>
            </div>
          )}
          {/* key = ruta: al cambiar de pantalla el contenido entra con una animación suave */}
          <div key={location.pathname} className="animate-page-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}