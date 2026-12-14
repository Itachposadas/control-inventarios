// src/pages/herramientas/Catalogo.jsx
// Pestaña Catálogo: herramientas del taller, existencias y quién las tiene.
import { useEffect, useState } from "react";
import { useDebounce } from "../../hooks/useDebounce";
import { useCamposVacios } from "../../hooks/useCamposVacios";
import { useAutoActualizar } from "../../hooks/useAutoActualizar";
import ConfirmModal from "../../components/ConfirmModal";
import { inputClass, Field, Boton, Alerta, Modal } from "../../components/ui";
import { herramientasApi } from "../../api/herramientas";
import { Plus, Hammer, Pencil, Trash2, Search } from "lucide-react";
import Esqueleto from "../../components/ui/Esqueleto";
import { normalizar } from "../../utils/formato";
import { card, quienLaTiene } from "./comun";

// ─────────────────────────── Catálogo ───────────────────────────

export default function Catalogo() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const buscar = useDebounce(q.trim());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editando, setEditando] = useState(null); // {} = nueva, objeto = editar
  const [borrando, setBorrando] = useState(null);
  const [eliminandoLoading, setEliminandoLoading] = useState(false);

  const cargar = () =>
    herramientasApi
      .listar()
      .then(setItems)
      .catch((e) => setError(e.message || "No se pudo cargar el catálogo"))
      .finally(() => setLoading(false));

  useEffect(() => {
    cargar();
  }, []);

  // Las piezas en uso cambian con los préstamos de otros mecánicos
  useAutoActualizar(() => herramientasApi.listar().then(setItems).catch(() => {}));

  // Filtra cuando se deja de escribir
  const texto = normalizar(buscar);
  const filtrados = items.filter(
    (h) => normalizar(h.nombre).includes(texto) || h.en_uso.some((e) => normalizar(e.mecanico).includes(texto))
  );

  const eliminar = async () => {
    setEliminandoLoading(true);
    setError("");
    try {
      await herramientasApi.eliminar(borrando.id);
      setItems((l) => l.filter((h) => h.id !== borrando.id));
    } catch (e) {
      setError(e.message || "No se pudo eliminar la herramienta");
    } finally {
      setEliminandoLoading(false);
      setBorrando(null);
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
              placeholder="Buscar herramienta o mecánico..."
              className={`${inputClass} pl-9`}
            />
          </div>
          <Boton onClick={() => setEditando({})} icono={<Plus size={16} />} className="shrink-0">
            Registrar herramienta
          </Boton>
        </div>
      </div>

      {error && (
        <Alerta className="mb-4">{error}</Alerta>
      )}

      {loading ? (
        <Esqueleto tipo="tarjetas" etiqueta="Cargando" />
      ) : filtrados.length === 0 ? (
        <div className={`${card} p-12 text-center`}>
          <Hammer size={44} className="mx-auto text-slate-300" />
          <p className="mt-4 text-sm font-medium text-slate-700">
            {q ? "No se encontraron herramientas" : "El catálogo está vacío"}
          </p>
          {!q && <p className="mt-1 text-xs text-slate-500">Agrega las herramientas que tiene el taller.</p>}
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
                          Editar
                        </button>
                        <button
                          onClick={() => setBorrando(h)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium
                                     text-slate-600 hover:bg-red-50 hover:text-red-600 transition"
                        >
                          <Trash2 size={13} />
                          Eliminar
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
          onGuardado={() => {
            setEditando(null);
            cargar();
          }}
        />
      )}

      <ConfirmModal
        open={Boolean(borrando)}
        onClose={() => setBorrando(null)}
        onConfirm={eliminar}
        loading={eliminandoLoading}
        title="¿Eliminar herramienta?"
      >
        Se quitará <span className="font-semibold">{borrando?.nombre}</span> del catálogo.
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
      onGuardado();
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
