// src/pages/herramientas/Catalogo.jsx
// Pestaña Catálogo: herramientas del taller, existencias y quién las tiene.
import { useEffect, useState } from "react";
import { useDebounce } from "../../hooks/useDebounce";
import { useCamposVacios } from "../../hooks/useCamposVacios";
import { useAutoActualizar } from "../../hooks/useAutoActualizar";
import ConfirmModal from "../../components/ConfirmModal";
import { inputClass, Field, Boton, Alerta, Modal } from "../../components/ui";
import { herramientasApi } from "../../api/herramientas";
import { Plus, Hammer, Pencil, Trash2, Search, Archive, ArrowLeft, RotateCcw } from "lucide-react";
import { formatFecha } from "../../config/solicitudes";
import Esqueleto from "../../components/ui/Esqueleto";
import { normalizar } from "../../utils/formato";
import { card, quienLaTiene } from "./comun";

// ─────────────────────────── Catálogo ───────────────────────────

export default function Catalogo() {
  const [items, setItems] = useState([]);
  const [bajas, setBajas] = useState([]);
  const [verBajas, setVerBajas] = useState(false);
  const [q, setQ] = useState("");
  const buscar = useDebounce(q.trim());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [editando, setEditando] = useState(null); // {} = nueva, objeto = editar
  const [quitando, setQuitando] = useState(null);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const cargar = () =>
    Promise.all([herramientasApi.listar(), herramientasApi.bajas()])
      .then(([vigentes, deBaja]) => {
        setItems(vigentes);
        setBajas(deBaja);
      })
      .catch((e) => setError(e.message || "No se pudo cargar el catálogo"))
      .finally(() => setLoading(false));

  useEffect(() => {
    cargar();
  }, []);

  // Las piezas en uso cambian con los préstamos de otros mecánicos
  useAutoActualizar(() => herramientasApi.listar().then(setItems).catch(() => {}));

  // Filtra cuando se deja de escribir
  const texto = normalizar(buscar);
  const lista = verBajas ? bajas : items;
  const filtrados = lista.filter(
    (h) => normalizar(h.nombre).includes(texto) || h.en_uso.some((e) => normalizar(e.mecanico).includes(texto))
  );

  const avisar = (t) => {
    setError("");
    setAviso(t);
  };

  // Si nunca se prestó se borra; si tiene historial, se da de baja (se conserva)
  const quitar = async () => {
    setOcupado(true);
    try {
      const r = await herramientasApi.eliminar(quitando.id, motivo.trim());
      await cargar();
      avisar(
        r?.baja
          ? `«${quitando.nombre}» quedó dada de baja. Ya no se presta, pero su historial de préstamos se conserva.`
          : `«${quitando.nombre}» se eliminó del catálogo.`
      );
    } catch (e) {
      setAviso("");
      setError(e.message || "No se pudo quitar la herramienta");
    } finally {
      setOcupado(false);
      setQuitando(null);
      setMotivo("");
    }
  };

  const reactivar = async (h) => {
    try {
      await herramientasApi.reactivar(h.id);
      await cargar();
      avisar(`«${h.nombre}» regresó al catálogo.`);
    } catch (e) {
      setAviso("");
      setError(e.message || "No se pudo reactivar la herramienta");
    }
  };

  return (
    <>
      <div className={`${card} p-4 mb-5`}>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={verBajas ? "Buscar herramienta dada de baja..." : "Buscar herramienta o mecánico..."}
              aria-label="Buscar herramienta"
              className={`${inputClass} pl-9`}
            />
          </div>
          {!verBajas && (
            <Boton onClick={() => setEditando({})} icono={<Plus size={16} />} className="shrink-0">
              Registrar herramienta
            </Boton>
          )}
        </div>
        {/* Catálogo vigente / dadas de baja */}
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            {verBajas
              ? "Herramientas que se perdieron o ya no sirven. Su historial de préstamos se conserva."
              : `${items.length} ${items.length === 1 ? "herramienta" : "herramientas"} en el catálogo`}
          </span>
          {(bajas.length > 0 || verBajas) && (
            <button
              type="button"
              onClick={() => {
                setVerBajas((v) => !v);
                setQ("");
              }}
              aria-pressed={verBajas}
              className="inline-flex items-center gap-1 font-medium text-institucional hover:underline shrink-0"
            >
              {verBajas ? (
                <>
                  <ArrowLeft size={14} aria-hidden /> Volver al catálogo
                </>
              ) : (
                <>
                  <Archive size={14} aria-hidden /> Dadas de baja ({bajas.length})
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {error && <Alerta className="mb-4">{error}</Alerta>}
      {aviso && !error && (
        <Alerta tipo="exito" className="mb-4">
          {aviso}
        </Alerta>
      )}

      {loading ? (
        <Esqueleto tipo="tarjetas" etiqueta="Cargando" />
      ) : filtrados.length === 0 ? (
        <div className={`${card} p-12 text-center`}>
          <Hammer size={44} className="mx-auto text-slate-300" />
          <p className="mt-4 text-sm font-medium text-slate-700">
            {q ? "No se encontraron herramientas" : verBajas ? "No hay herramientas dadas de baja" : "El catálogo está vacío"}
          </p>
          {!q && !verBajas && <p className="mt-1 text-xs text-slate-500">Agrega las herramientas que tiene el taller.</p>}
        </div>
      ) : verBajas ? (
        <div className={`${card} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs">
                  <th className="text-left font-medium px-5 py-3">Herramienta</th>
                  <th className="text-left font-medium px-5 py-3">Dada de baja</th>
                  <th className="text-left font-medium px-5 py-3">Motivo</th>
                  <th className="px-5 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50 transition">
                    <td className="px-5 py-3 font-medium text-slate-800">
                      {h.nombre}
                      <span className="block text-xs font-normal text-slate-500">{h.cantidad} {h.cantidad === 1 ? "pieza" : "piezas"}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-600 whitespace-nowrap">{formatFecha(h.baja_at)}</td>
                    <td className="px-5 py-3 text-slate-600">{h.baja_motivo || <span className="text-slate-400">—</span>}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end">
                        <Boton variante="secundario" tamano="sm" onClick={() => reactivar(h)} icono={<RotateCcw size={13} />}>
                          Reactivar<span className="sr-only"> {h.nombre}</span>
                        </Boton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className={`${card} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs">
                  <th className="text-left font-medium px-5 py-3">Herramienta</th>
                  <th className="text-right font-medium px-5 py-3">Total</th>
                  <th className="text-right font-medium px-5 py-3">Prestadas</th>
                  <th className="text-right font-medium px-5 py-3">Disponibles</th>
                  <th className="text-left font-medium px-5 py-3">La tiene</th>
                  <th className="px-5 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50 transition">
                    <td className="px-5 py-3 font-medium text-slate-800">{h.nombre}</td>
                    <td className="px-5 py-3 text-right text-slate-600">{h.cantidad}</td>
                    <td className="px-5 py-3 text-right text-slate-600">{h.prestadas}</td>
                    <td className="px-5 py-3 text-right">
                      <span
                        className={`inline-block min-w-[2rem] px-2 py-0.5 rounded-md text-xs font-semibold text-center ${
                          h.disponibles === 0 ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {h.disponibles}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {h.en_uso.length > 0 ? quienLaTiene(h) : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setEditando(h)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium
                                     text-slate-600 hover:bg-slate-100 hover:text-institucional transition"
                        >
                          <Pencil size={13} />
                          Editar<span className="sr-only"> {h.nombre}</span>
                        </button>
                        <button
                          onClick={() => setQuitando(h)}
                          disabled={h.prestadas > 0}
                          title={h.prestadas > 0 ? "Tiene piezas prestadas: primero registra su devolución" : "Quitar del catálogo"}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium
                                     text-slate-600 hover:bg-red-50 hover:text-red-600 transition
                                     disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-600"
                        >
                          <Trash2 size={13} />
                          Quitar<span className="sr-only"> {h.nombre}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editando && (
        <HerramientaModal
          herramienta={editando.id ? editando : null}
          onClose={() => setEditando(null)}
          onGuardado={(nombre) => {
            setEditando(null);
            cargar();
            avisar(editando.id ? `Se guardaron los cambios de «${nombre}».` : `«${nombre}» se registró en el catálogo.`);
          }}
        />
      )}

      <ConfirmModal
        open={Boolean(quitando)}
        onClose={() => {
          setQuitando(null);
          setMotivo("");
        }}
        onConfirm={quitar}
        loading={ocupado}
        title="¿Quitar herramienta del catálogo?"
        confirmLabel="Sí, quitar"
        loadingLabel="Quitando..."
      >
        <span className="block">
          <span className="font-semibold text-slate-700">{quitando?.nombre}</span> dejará de aparecer en el catálogo y en los
          préstamos nuevos. Si ya se prestó alguna vez, queda <strong>dada de baja</strong> y su historial se conserva; la
          puedes reactivar después.
        </span>
        <label htmlFor="motivo-baja" className="block mt-4 text-sm font-medium text-slate-700">
          Motivo (opcional)
        </label>
        <input
          id="motivo-baja"
          list="motivos-baja"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          maxLength={200}
          placeholder="Selecciona o escribe el motivo"
          className={`${inputClass} mt-1`}
        />
        <datalist id="motivos-baja">
          <option value="Se perdió" />
          <option value="Se rompió" />
          <option value="Ya no sirve" />
          <option value="Se registró por error" />
        </datalist>
      </ConfirmModal>
    </>
  );
}

function HerramientaModal({ herramienta, onClose, onGuardado }) {
  const [nombre, setNombre] = useState(herramienta?.nombre || "");
  const [cantidad, setCantidad] = useState(herramienta?.cantidad ?? 1);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const { errores, validar, limpiar } = useCamposVacios();
  const minimo = Math.max(herramienta?.prestadas || 0, 1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const n = Number(cantidad);
    const ok = validar({
      nombre: !nombre.trim() && "Rellena este campo con el nombre de la herramienta",
      cantidad: String(cantidad).trim() === ""
        ? "Rellena este campo con cuántas piezas hay"
        : !Number.isInteger(n) || n < 1
          ? "Escribe un número entero mayor a 0"
          : n < minimo
            ? `Hay ${minimo} prestadas: la cantidad no puede ser menor`
            : n > 9999 && "La cantidad no debe pasar de 9999",
    });
    if (!ok) return;

    setSaving(true);
    try {
      const payload = { nombre: nombre.trim(), cantidad: Number(cantidad) };
      if (herramienta) await herramientasApi.editar(herramienta.id, payload);
      else await herramientasApi.crear(payload);
      onGuardado(payload.nombre);
    } catch (err) {
      setError(err.message || "No se pudo guardar la herramienta");
      setSaving(false);
    }
  };

  return (
    <Modal
      titulo={herramienta ? "Editar herramienta" : "Registrar herramienta"}
      onClose={onClose}
      ancho="max-w-md"
    >
      <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
        {error && <Alerta>{error}</Alerta>}
        <Field label="Nombre" required error={errores.nombre}>
          <input
            value={nombre}
            onChange={(e) => {
              setNombre(e.target.value);
              limpiar("nombre");
            }}
            autoFocus
            maxLength={120}
            className={inputClass}
          />
        </Field>
        <Field label="Cantidad (piezas en el taller)" required error={errores.cantidad}>
          <input
            type="number"
            min={minimo}
            max={9999}
            step={1}
            value={cantidad}
            onChange={(e) => {
              setCantidad(e.target.value);
              limpiar("cantidad");
            }}
            className={inputClass}
          />
        </Field>
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
          <Boton variante="fantasma" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={saving}>
            {saving ? "Guardando..." : herramienta ? "Guardar cambios" : "Registrar"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}
