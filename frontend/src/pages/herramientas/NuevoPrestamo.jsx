// src/pages/herramientas/NuevoPrestamo.jsx
// Ventana para registrar un préstamo: quién se lleva qué herramientas y cuántas piezas.
import { useEffect, useMemo, useState } from "react";
import { useDebounce } from "../../hooks/useDebounce";
import { useCamposVacios } from "../../hooks/useCamposVacios";
import { inputClass, Field, Boton, Alerta, Modal } from "../../components/ui";
import { herramientasApi } from "../../api/herramientas";
import { Plus, Loader2, Hammer, X, Check, Search } from "lucide-react";
import { normalizar } from "../../utils/formato";
import { quienLaTiene } from "./comun";

export default function NuevoPrestamo({ onClose, onGuardado }) {
  const [catalogo, setCatalogo] = useState(null);
  const [mecanico, setMecanico] = useState("");
  const { errores, validar, limpiar } = useCamposVacios();
  const [busqueda, setBusqueda] = useState("");
  // { herramienta_id: piezas } — cada clic en una herramienta suma una pieza
  const [seleccion, setSeleccion] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  // Registrar aquí mismo una herramienta que no está en el catálogo
  const [nueva, setNueva] = useState(null); // { nombre, cantidad } mientras se captura
  const [registrando, setRegistrando] = useState(false);

  useEffect(() => {
    herramientasApi.listar().then(setCatalogo).catch(() => setCatalogo([]));
  }, []);

  const porId = useMemo(
    () => Object.fromEntries((catalogo || []).map((h) => [h.id, h])),
    [catalogo]
  );

  // Filtra cuando se deja de escribir
  const buscar = useDebounce(busqueda.trim());
  const filtradas = useMemo(() => {
    const q = normalizar(buscar);
    return (catalogo || []).filter((h) => !q || normalizar(h.nombre).includes(q));
  }, [catalogo, buscar]);

  // Enter en la herramienta nueva la registra (no envía el préstamo)
  const enterRegistra = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      registrarNueva();
    }
  };

  const abrirNueva = () => setNueva({ nombre: busqueda.trim(), cantidad: "1" });

  // Se registra en el catálogo y queda elegida una pieza para este préstamo
  const registrarNueva = async () => {
    const nombre = nueva.nombre.trim();
    const cantidad = Number(nueva.cantidad);
    if (!nombre) return setError("Escribe el nombre de la herramienta nueva");
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 9999) {
      return setError("Las piezas de la herramienta nueva deben ser un número entero de 1 a 9999");
    }
    setError("");
    setRegistrando(true);
    try {
      const h = await herramientasApi.crear({ nombre, cantidad });
      setCatalogo(await herramientasApi.listar());
      setSeleccion((sel) => ({ ...sel, [h.id]: 1 }));
      limpiar("herramientas");
      setNueva(null);
      setBusqueda("");
    } catch (e) {
      setError(e.message || "No se pudo registrar la herramienta");
    } finally {
      setRegistrando(false);
    }
  };

  const elegidas = Object.entries(seleccion).map(([id, cantidad]) => ({ h: porId[id], cantidad }));
  const totalPiezas = elegidas.reduce((t, e) => t + e.cantidad, 0);

  const agregar = (h) =>
    setSeleccion((s) => {
      const actual = s[h.id] || 0;
      return actual >= h.disponibles ? s : { ...s, [h.id]: actual + 1 };
    });

  const quitarUna = (id) =>
    setSeleccion((s) => {
      const { [id]: actual, ...resto } = s;
      return actual > 1 ? { ...resto, [id]: actual - 1 } : resto;
    });

  const quitar = (id) =>
    setSeleccion((s) => {
      const { [id]: _omitida, ...resto } = s;
      return resto;
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!validar({ mecanico: !mecanico.trim() && "Rellena este campo con el nombre de quien se lleva las herramientas" })) return;
    if (elegidas.length === 0) return setError("Da clic en las herramientas que se van a prestar");

    setSaving(true);
    try {
      await herramientasApi.prestar({
        mecanico: mecanico.trim(),
        items: elegidas.map((x) => ({ herramienta_id: x.h.id, cantidad: x.cantidad })),
      });
      onGuardado();
    } catch (err) {
      setError(err.message || "No se pudo registrar el préstamo");
      setSaving(false);
    }
  };

  return (
    <Modal
      titulo="Nuevo préstamo"
      subtitulo="Da clic en las herramientas que se lleva el mecánico"
      onClose={onClose}
      ancho="max-w-3xl"
      completaEnCelular
    >
      <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
        {error && <Alerta>{error}</Alerta>}

        <Field label="Nombre del mecánico" required error={errores.mecanico}>
          <input
            value={mecanico}
            onChange={(e) => {
              setMecanico(e.target.value);
              limpiar("mecanico");
            }}
            autoFocus
            maxLength={150}
            placeholder="Nombre(s) y apellidos"
            className={inputClass}
          />
        </Field>

        {catalogo === null ? (
          <div className="flex justify-center py-6 text-slate-500"><Loader2 size={20} className="animate-spin" /></div>
        ) : catalogo.length === 0 ? (
          <p className="text-sm text-slate-500 bg-slate-50 rounded-lg px-3 py-3">
            El catálogo está vacío. Primero registra las herramientas en la pestaña “Catálogo”.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Catálogo para elegir */}
            <div>
              <label htmlFor="prestamo-buscar" className="block text-sm font-medium text-slate-700 mb-1">
                Herramientas <span className="text-red-600">*</span>
              </label>
              <div className="relative mb-2">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  id="prestamo-buscar"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por nombre..."
                  className={`${inputClass} pl-9`}
                />
              </div>
              <ul className="h-72 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                {filtradas.length === 0 ? (
                  <li className="px-3 py-8 text-center text-sm text-slate-500">
                    No se encontraron herramientas
                    {buscar && !nueva && (
                      <button
                        type="button"
                        onClick={abrirNueva}
                        className="mt-3 mx-auto flex items-center gap-1.5 font-medium text-institucional hover:underline"
                      >
                        <Plus size={15} aria-hidden />
                        Registrar «{busqueda.trim()}» en el catálogo
                      </button>
                    )}
                  </li>
                ) : (
                  filtradas.map((h) => {
                    const elegida = seleccion[h.id] || 0;
                    const agotada = h.disponibles === 0;
                    const completa = elegida >= h.disponibles;
                    return (
                      <li key={h.id}>
                        <button
                          type="button"
                          onClick={() => agregar(h)}
                          disabled={completa}
                          className={`w-full flex items-center gap-2 px-3 py-2.5 text-left text-sm transition
                            disabled:cursor-not-allowed ${
                              elegida ? "bg-institucional/5" : "hover:bg-slate-50"
                            } ${agotada ? "opacity-50" : ""}`}
                        >
                          <span className="flex-1 min-w-0">
                            <span className={`block truncate ${elegida ? "font-semibold text-institucional" : "text-slate-800"}`}>
                              {h.nombre}
                            </span>
                            <span className="block text-xs text-slate-500">
                              {agotada
                                ? "Sin piezas disponibles"
                                : `${h.disponibles - elegida} de ${h.disponibles} disponible${h.disponibles === 1 ? "" : "s"}`}
                            </span>
                            {h.en_uso.length > 0 && (
                              <span className="block text-xs text-amber-900 truncate">
                                La tiene: {quienLaTiene(h)}
                              </span>
                            )}
                          </span>
                          {elegida > 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-institucional shrink-0">
                              <Check size={14} /> {elegida}
                            </span>
                          ) : (
                            !agotada && <Plus size={15} className="text-slate-400 shrink-0" />
                          )}
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
              {nueva ? (
                <div className="mt-2 rounded-xl border border-institucional/30 bg-institucional/[0.03] p-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">Herramienta nueva para el catálogo</p>
                  <div className="flex gap-2">
                    <input
                      aria-label="Nombre de la herramienta nueva"
                      value={nueva.nombre}
                      onChange={(e) => setNueva((n) => ({ ...n, nombre: e.target.value }))}
                      onKeyDown={enterRegistra}
                      maxLength={120}
                      placeholder="Nombre de la herramienta"
                      autoFocus
                      className={`${inputClass} flex-1`}
                    />
                    <input
                      aria-label="Piezas que tiene el taller"
                      title="Piezas que tiene el taller"
                      type="number"
                      min={1}
                      max={9999}
                      value={nueva.cantidad}
                      onChange={(e) => setNueva((n) => ({ ...n, cantidad: e.target.value }))}
                      onKeyDown={enterRegistra}
                      className={`${inputClass} w-20 text-center`}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Boton variante="fantasma" tamano="sm" onClick={() => setNueva(null)}>
                      Cancelar
                    </Boton>
                    <Boton tamano="sm" onClick={registrarNueva} disabled={registrando} icono={<Plus size={14} />}>
                      {registrando ? "Registrando..." : "Registrar y elegir"}
                    </Boton>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={abrirNueva}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-institucional hover:underline"
                >
                  <Plus size={13} aria-hidden />
                  ¿No está la herramienta? Regístrala
                </button>
              )}
            </div>

            {/* Vista de lo que se va a prestar */}
            <div className="flex flex-col">
              <p className="block text-sm font-medium text-slate-700 mb-1">
                Herramientas a prestar
                {totalPiezas > 0 && (
                  <span className="ml-1.5 text-xs font-semibold text-institucional">
                    ({totalPiezas} pieza{totalPiezas === 1 ? "" : "s"})
                  </span>
                )}
              </p>
              <div className="flex-1 min-h-[14rem] [contain:size] overflow-y-auto rounded-xl border border-dashed border-slate-300 bg-slate-50/60">
                {elegidas.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center px-6 text-center text-slate-500">
                    <Hammer size={30} className="text-slate-300" />
                    <p className="mt-2 text-sm">Aún no hay herramientas</p>
                    <p className="text-xs">Da clic en una herramienta de la lista para agregarla</p>
                  </div>
                ) : (
                  <ul className="p-2 space-y-1.5">
                    {elegidas.map(({ h, cantidad }) => (
                      <li
                        key={h.id}
                        className="animate-pop flex items-center gap-2 bg-white rounded-lg border border-slate-200 px-3 py-2"
                      >
                        <span className="flex-1 min-w-0 text-sm text-slate-800 truncate">{h.nombre}</span>
                        <span className="inline-flex items-center rounded-lg border border-slate-200 shrink-0">
                          <button
                            type="button"
                            onClick={() => quitarUna(h.id)}
                            aria-label={`Una pieza menos de ${h.nombre}`}
                            className="px-2 py-0.5 text-slate-500 hover:text-institucional"
                          >
                            −
                          </button>
                          <span className="min-w-[1.5rem] text-center text-sm font-semibold text-slate-800">{cantidad}</span>
                          <button
                            type="button"
                            onClick={() => agregar(h)}
                            disabled={cantidad >= h.disponibles}
                            aria-label={`Una pieza más de ${h.nombre}`}
                            className="px-2 py-0.5 text-slate-500 hover:text-institucional disabled:opacity-30"
                          >
                            +
                          </button>
                        </span>
                        <button
                          type="button"
                          onClick={() => quitar(h.id)}
                          aria-label={`Quitar ${h.nombre}`}
                          className="tactil p-1 rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600 shrink-0"
                        >
                          <X size={15} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="sticky bottom-0 -mx-6 -mb-6 px-6 py-4 bg-white flex items-center justify-end gap-2 border-t border-slate-200">
          <Boton variante="fantasma" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={saving || !catalogo?.length}>
            {saving ? "Guardando..." : "Registrar préstamo"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
