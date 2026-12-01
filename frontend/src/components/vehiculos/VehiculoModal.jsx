// src/components/vehiculos/VehiculoModal.jsx
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { vehiculosApi } from "../../api/vehiculos";
import { Modal, Boton, Alerta, AvisoCampo, inputClass } from "../ui";
import { useCamposVacios } from "../../hooks/useCamposVacios";

export default function VehiculoModal({ open, onClose, onSave, vehiculo = null }) {
  const editando = Boolean(vehiculo);
  const { errores, validar, limpiar, reiniciar } = useCamposVacios();

  const [form, setForm] = useState({
    np: "",
    no_inventario: "",
    area: "",
    unidad: "",
    descripcion: "",
    modelo: "",
    marca: "",
    serie: "",
    no_motor: "",
    placas: "",
    numero_economico: "",
    color: "",
    estado: "activo",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [areas, setAreas] = useState([]);
  const [nuevaArea, setNuevaArea] = useState(false);

  useEffect(() => {
    if (open) {
      reiniciar();
      vehiculosApi.areas().then(setAreas).catch(() => setAreas([]));
      setNuevaArea(false);
      setForm({
        np: vehiculo?.np ?? "",
        no_inventario: vehiculo?.noInventario || "",
        area: vehiculo?.area || "",
        unidad: vehiculo?.unidad || "",
        descripcion: vehiculo?.descripcion || "",
        modelo: vehiculo?.modelo || "",
        marca: vehiculo?.marca || "",
        serie: vehiculo?.serie || "",
        no_motor: vehiculo?.noMotor || "",
        placas: vehiculo?.placas || "",
        numero_economico: vehiculo?.numeroEconomico || "",
        color: vehiculo?.color || "",
        estado: vehiculo?.estado || "activo",
      });
      setError("");
      setSaving(false);
    }
  }, [open, vehiculo, reiniciar]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    limpiar(name);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const ok = validar({
      no_inventario: !form.no_inventario.trim() && "Rellena este campo con el No. de inventario de la unidad",
      area: !form.area.trim() && (nuevaArea ? "Escribe el nombre de la nueva área" : "Elige el área de la unidad"),
    });
    if (!ok) return;

    setSaving(true);
    try {
      const payload = {
        np: form.np ? Number(form.np) : null,
        no_inventario: form.no_inventario.trim(),
        area: form.area.trim(),
        unidad: form.unidad.trim(),
        descripcion: form.descripcion.trim(),
        modelo: form.modelo.trim(),
        marca: form.marca.trim(),
        serie: form.serie.trim(),
        no_motor: form.no_motor.trim(),
        placas: form.placas.trim(),
        numero_economico: form.numero_economico.trim(),
        color: form.color.trim(),
        estado: form.estado,
      };

      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.msg || "Error al guardar el vehículo");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      titulo={editando ? "Editar vehículo" : "Registrar nuevo vehículo"}
      subtitulo={editando ? "Modifica los datos del vehículo" : "Ingresa los datos del inventario vehicular"}
      onClose={onClose}
      ancho="max-w-3xl"
    >
      <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
        {error && <Alerta>{error}</Alerta>}

        <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
          <div className="sm:col-span-1">
            <Label htmlFor="veh-np">N.P.</Label>
            <input
              name="np"
              id="veh-np"
              type="number"
              min={1}
              max={999999}
              step={1}
              value={form.np}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-3" data-error={errores.no_inventario ? "" : undefined}>
            <Label htmlFor="veh-no_inventario" required>No. Inventario</Label>
            <input
              name="no_inventario"
              id="veh-no_inventario"
              maxLength={50}
              value={form.no_inventario}
              onChange={handleChange}
              required
              className={inputClass}
            />
            {errores.no_inventario && <AvisoCampo>{errores.no_inventario}</AvisoCampo>}
          </div>
          <div className="sm:col-span-2" data-error={errores.area ? "" : undefined}>
            <div className="flex items-center justify-between">
              <Label htmlFor="veh-area" required>Área</Label>
              <button
                type="button"
                onClick={() => {
                  setNuevaArea((v) => !v);
                  setForm((f) => ({ ...f, area: "" }));
                  limpiar("area");
                }}
                className="mb-1 inline-flex items-center gap-1 text-xs font-medium
                           text-institucional hover:underline"
              >
                {nuevaArea ? (
                  "Elegir existente"
                ) : (
                  <>
                    <Plus size={12} /> Nueva área
                  </>
                )}
              </button>
            </div>
            {nuevaArea ? (
              <input
                name="area"
                id="veh-area"
                maxLength={100}
                value={form.area}
                onChange={handleChange}
                required
                autoFocus
                placeholder="Nombre de la nueva área"
                className={inputClass}
              />
            ) : (
              <select
                name="area"
                id="veh-area"
                value={form.area}
                onChange={handleChange}
                required
                className={inputClass}
              >
                <option value="">Selecciona un área</option>
                {/* Conserva el área actual aunque no venga en la lista */}
                {form.area && !areas.includes(form.area) && (
                  <option value={form.area}>{form.area}</option>
                )}
                {areas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            )}
            {errores.area && <AvisoCampo>{errores.area}</AvisoCampo>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="veh-unidad">Unidad</Label>
            <input
              name="unidad"
              id="veh-unidad"
              maxLength={150}
              value={form.unidad}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <Label htmlFor="veh-descripcion">Descripción</Label>
            <input
              name="descripcion"
              id="veh-descripcion"
              maxLength={255}
              value={form.descripcion}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="veh-modelo">Modelo</Label>
            <input
              name="modelo"
              id="veh-modelo"
              maxLength={30}
              value={form.modelo}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <Label htmlFor="veh-marca">Marca</Label>
            <input
              name="marca"
              id="veh-marca"
              maxLength={100}
              value={form.marca}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="veh-serie">Serie</Label>
            <input
              name="serie"
              id="veh-serie"
              maxLength={100}
              value={form.serie}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <Label htmlFor="veh-no_motor">No. Motor</Label>
            <input
              name="no_motor"
              id="veh-no_motor"
              maxLength={100}
              value={form.no_motor}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="veh-placas">Placas</Label>
            <input
              name="placas"
              id="veh-placas"
              maxLength={30}
              value={form.placas}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <Label htmlFor="veh-numero_economico">Número Económico</Label>
            <input
              name="numero_economico"
              id="veh-numero_economico"
              maxLength={50}
              value={form.numero_economico}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="veh-color">Color</Label>
            <input
              name="color"
              id="veh-color"
              maxLength={50}
              value={form.color}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
          <div>
            <Label htmlFor="veh-estado" required>Estado</Label>
            <select
              name="estado"
              id="veh-estado"
              value={form.estado}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="activo">Activo</option>
              <option value="mantenimiento">En mantenimiento</option>
              <option value="baja">Baja</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
          <Boton variante="fantasma" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={saving}>
            {saving ? "Guardando..." : editando ? "Guardar cambios" : "Registrar vehículo"}
          </Boton>
        </div>
      </form>
    </Modal>
  );
}

function Label({ children, required = false, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700 mb-1">
      {children} {required && <span className="text-red-600">*</span>}
    </label>
  );
}