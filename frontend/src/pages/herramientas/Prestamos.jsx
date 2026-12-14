// src/pages/herramientas/Prestamos.jsx
// Pestañas Prestadas y Devueltas: préstamos con su devolución total o parcial.
import { useEffect, useState } from "react";
import { useDebounce } from "../../hooks/useDebounce";
import { useAutoActualizar } from "../../hooks/useAutoActualizar";
import { inputClass, Boton, Alerta, Insignia } from "../../components/ui";
import { herramientasApi } from "../../api/herramientas";
import { formatFecha } from "../../config/solicitudes";
import { Plus, Hammer, Undo2, Check, Search, Clock, ListChecks } from "lucide-react";
import Esqueleto from "../../components/ui/Esqueleto";
import { normalizar } from "../../utils/formato";
import { card, piezas } from "./comun";
import NuevoPrestamo from "./NuevoPrestamo";

// ─────────────────────────── Préstamos ───────────────────────────


export default function Prestamos({ estado }) {
  const activos = estado === "activos";
  const [items, setItems] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const [devolviendo, setDevolviendo] = useState(null); // id del préstamo en proceso

  const cargar = () => {
    setLoading(true);
    setError("");
    return herramientasApi
      .prestamos({ estado })
      .then(setItems)
      .catch((e) => setError(e.message || "No se pudieron cargar los préstamos"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  // Préstamos y devoluciones de otros mecánicos aparecen sin recargar
  useAutoActualizar(() => herramientasApi.prestamos({ estado }).then(setItems).catch(() => {}));

  // Préstamos donde coincide el mecánico o alguna herramienta (en Prestadas, solo las que siguen fuera)
  // Filtra cuando se deja de escribir
  const q = normalizar(useDebounce(busqueda.trim()));
  const coincide = (i) => q && normalizar(i.herramienta).includes(q) && (!activos || !i.devuelto_at);
  const visibles = q
    ? items.filter((p) => normalizar(p.mecanico).includes(q) || p.items.some(coincide))
    : items;

  // Devuelve true si se guardó
  const devolver = async (prestamo, itemsDevueltos) => {
    setDevolviendo(prestamo.id);
    setError("");
    try {
      const actualizado = await herramientasApi.devolver(prestamo.id, itemsDevueltos);
      // Si ya regresó todo, sale de la lista de prestadas
      setItems((lista) =>
        actualizado.fecha_devolucion
          ? lista.filter((p) => p.id !== prestamo.id)
          : lista.map((p) => (p.id === prestamo.id ? actualizado : p))
      );
      return true;
    } catch (e) {
      setError(e.message || "No se pudo registrar la devolución");
      return false;
    } finally {
      setDevolviendo(null);
    }
  };

  return (
    <>
      <div className={`${card} p-4 mb-5`}>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={
                activos
                  ? "Buscar herramienta o mecánico..."
                  : "Buscar en el historial por herramienta o mecánico..."
              }
              className={`${inputClass} pl-9`}
            />
          </div>
          {activos && (
            <Boton data-tour="nuevo" onClick={() => setNuevo(true)} icono={<Plus size={16} />} className="shrink-0">
              Nuevo préstamo
            </Boton>
          )}
        </div>
        {q && !loading && (
          <p className="mt-2 text-xs text-slate-500">
            {visibles.length === 0
              ? activos
                ? "Nadie tiene esa herramienta prestada."
                : "No hay préstamos que coincidan."
              : `${visibles.length} préstamo${visibles.length === 1 ? "" : "s"} con “${busqueda.trim()}”`}
          </p>
        )}
      </div>

      {error && (
        <Alerta className="mb-4">{error}</Alerta>
      )}

      {loading ? (
        <Esqueleto tipo="tarjetas" etiqueta="Cargando" />
      ) : items.length === 0 ? (
        <div className={`${card} p-12 text-center`}>
          <Hammer size={44} className="mx-auto text-slate-300" />
          <p className="mt-4 text-sm font-medium text-slate-700">
            {activos ? "No hay herramientas prestadas" : "Aún no hay préstamos devueltos"}
          </p>
          {activos && (
            <p className="mt-1 text-xs text-slate-500">
              Pulsa “Nuevo préstamo” cuando un mecánico pida herramientas.
            </p>
          )}
        </div>
      ) : (
        <div data-tour="lista" className="stagger grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {visibles.map((p) => (
            <TarjetaPrestamo
              key={p.id}
              prestamo={p}
              activo={activos}
              resaltar={coincide}
              ocupado={devolviendo === p.id}
              onDevolver={(itemsDevueltos) => devolver(p, itemsDevueltos)}
            />
          ))}
        </div>
      )}

      {nuevo && (
        <NuevoPrestamo
          onClose={() => setNuevo(false)}
          onGuardado={() => {
            setNuevo(false);
            cargar();
          }}
        />
      )}
    </>
  );
}

function TarjetaPrestamo({ prestamo: p, activo, resaltar, ocupado, onDevolver }) {
  // Primero lo que sigue fuera, después lo ya devuelto
  const pendientes = p.items.filter((i) => !i.devuelto_at);
  const devueltos = p.items.filter((i) => i.devuelto_at);
  const piezasPendientes = pendientes.reduce((t, i) => t + i.cantidad, 0);
  const parcial = activo && devueltos.length > 0;

  // Modo "registrar devolución": { item_id: piezas que regresó }
  const [marcando, setMarcando] = useState(null);

  const alternar = (i) =>
    setMarcando((m) => {
      const { [i.id]: actual, ...resto } = m;
      return actual ? resto : { ...m, [i.id]: i.cantidad };
    });
  const cambiarPiezas = (i, delta) =>
    setMarcando((m) => ({ ...m, [i.id]: Math.min(Math.max((m[i.id] || 0) + delta, 1), i.cantidad) }));

  const marcadas = marcando ? Object.entries(marcando) : [];
  const piezasMarcadas = marcadas.reduce((t, [, n]) => t + n, 0);
  const faltarian = piezasPendientes - piezasMarcadas;

  const confirmar = async () => {
    const ok = await onDevolver(marcadas.map(([id, cantidad]) => ({ id: Number(id), cantidad })));
    if (ok) setMarcando(null);
  };

  return (
    <div className={`${card} p-5 ${marcando ? "ring-2 ring-institucional/30" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-base font-semibold text-slate-800 truncate">{p.mecanico}</p>
            {parcial && (
              <Insignia tono="ambar" icono={<Clock size={11} />} className="!py-0.5 !text-xs font-semibold">
                Pendiente: faltan {piezas(piezasPendientes)}
              </Insignia>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Prestado el {formatFecha(p.fecha_prestamo, true)}
            {p.registrado_por && p.registrado_por !== p.mecanico && ` · lo registró ${p.registrado_por}`}
          </p>
          {!activo && (
            <p className="text-xs text-emerald-700 mt-0.5">Devuelto el {formatFecha(p.fecha_devolucion, true)}</p>
          )}
        </div>
      </div>

      {marcando && (
        <p className="mt-3 text-xs text-institucional bg-institucional/5 rounded-lg px-3 py-2">
          Marca las herramientas que regresó. Lo que no marques se queda como pendiente.
        </p>
      )}

      <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
        {pendientes.map((i) => {
          const marcada = marcando?.[i.id];
          return (
            <li
              key={i.id}
              className={`flex items-center gap-3 py-2.5 px-1 -mx-1 rounded-md ${
                resaltar(i) ? "bg-yellow-50" : ""
              }`}
            >
              {marcando && (
                <input
                  type="checkbox"
                  checked={Boolean(marcada)}
                  onChange={() => alternar(i)}
                  aria-label={`Regresó ${i.herramienta}`}
                  className="w-4 h-4 rounded border-slate-300 text-institucional focus:ring-institucional cursor-pointer shrink-0"
                />
              )}
              <span
                onClick={marcando ? () => alternar(i) : undefined}
                className={`flex-1 min-w-0 text-sm text-slate-800 ${marcando ? "cursor-pointer select-none" : ""}`}
              >
                <span className="font-semibold">{i.cantidad}×</span> {i.herramienta}
              </span>
              {marcando ? (
                marcada && i.cantidad > 1 && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 shrink-0">
                    regresó
                    <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                      <button
                        type="button"
                        onClick={() => cambiarPiezas(i, -1)}
                        aria-label="Una pieza menos"
                        className="px-1.5 text-slate-500 hover:text-institucional"
                      >
                        −
                      </button>
                      <span className="min-w-[1.25rem] text-center text-xs font-semibold text-slate-800">{marcada}</span>
                      <button
                        type="button"
                        onClick={() => cambiarPiezas(i, 1)}
                        aria-label="Una pieza más"
                        className="px-1.5 text-slate-500 hover:text-institucional"
                      >
                        +
                      </button>
                    </span>
                    de {i.cantidad}
                  </span>
                )
              ) : (
                parcial && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 shrink-0">
                    Pendiente
                  </span>
                )
              )}
            </li>
          );
        })}
        {devueltos.map((i) => (
          <li
            key={i.id}
            className={`flex items-center gap-3 py-2.5 px-1 -mx-1 rounded-md ${resaltar(i) ? "bg-yellow-50" : ""}`}
          >
            <span className="flex-1 min-w-0 text-sm text-slate-400 line-through">
              <span className="font-semibold">{i.cantidad}×</span> {i.herramienta}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-emerald-700 shrink-0">
              <Check size={13} />
              {formatFecha(i.devuelto_at, true)}
            </span>
          </li>
        ))}
      </ul>

      {p.observaciones && (
        <p className="mt-3 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2">{p.observaciones}</p>
      )}

      {activo && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
          {marcando ? (
            <>
              <span className="mr-auto text-xs text-slate-500">
                {piezasMarcadas === 0
                  ? "Nada marcado"
                  : faltarian > 0
                  ? `Quedarán pendientes ${piezas(faltarian)}`
                  : "Regresó todo"}
              </span>
              <Boton variante="fantasma" tamano="sm" onClick={() => setMarcando(null)} disabled={ocupado}>
                Cancelar
              </Boton>
              <Boton
                tamano="sm"
                onClick={confirmar}
                disabled={ocupado || piezasMarcadas === 0}
                icono={<Check size={14} />}
              >
                {ocupado ? "Guardando..." : "Confirmar devolución"}
              </Boton>
            </>
          ) : (
            <>
              <Boton
                variante="secundario"
                tamano="sm"
                onClick={() => setMarcando({})}
                disabled={ocupado}
                icono={<ListChecks size={14} />}
              >
                Devolvió algunas
              </Boton>
              <Boton
                variante="contorno"
                tamano="sm"
                onClick={() => onDevolver()}
                disabled={ocupado}
                icono={<Undo2 size={14} />}
              >
                {ocupado ? "Guardando..." : "Devolvió todo"}
              </Boton>
            </>
          )}
        </div>
      )}
    </div>
  );
}
