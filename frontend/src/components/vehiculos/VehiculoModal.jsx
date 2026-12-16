// src/components/vehiculos/VehiculoModal.jsx
// Los campos opcionales pueden ser obligatorios u ocultos según lo que configure
// el superusuario en Campos de formularios (config/campos.js).
import { Children, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { vehiculosApi } from "../../api/vehiculos";
import { Modal, Boton, Alerta, AvisoCampo, inputClass } from "../ui";
import { useCamposVacios } from "../../hooks/useCamposVacios";
import { useCampos } from "../../utils/campos";
import { FORMULARIOS } from "../../config/campos";

// Nombre de cada campo configurable (para el aviso "Rellena este campo...")
const NOMBRE_CAMPO = Object.fromEntries(
  FORMULARIOS.find((f) => f.clave === "vehiculo").campos.map((c) => [c.clave, c.nombre])
);

export default function VehiculoModal({ open, onClose, onSave, vehiculo = null }) {
  const editando = Boolean(vehiculo);
  const { errores, validar, limpiar, reiniciar } = useCamposVacios();
  const modos = useCampos("vehiculo");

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

    const obligatorios = Object.keys(NOMBRE_CAMPO).filter((c) => modos[c] === "obligatorio");
    const ok = validar({
      no_inventario: !form.no_inventario.trim() && "Rellena este campo con el No. de inventario de la unidad",
      ...Object.fromEntries(
        obligatorios.map((c) => [c, !String(form[c] ?? "").trim() && `Rellena este campo: ${NOMBRE_CAMPO[c].toLowerCase()}`])
      ),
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
      // Los campos ocultos no se envían: así no se borra lo que ya tenían
      Object.keys(NOMBRE_CAMPO).forEach((c) => modos[c] === "oculto" && delete payload[c]);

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
      completaEnCelular
    >
      <form onSubmit={handleSubmit} noValidate className="p-6 space-y-6">
        {error && <Alerta>{error}</Alerta>}

        <Grupo titulo="Identificación">
          <div data-error={errores.no_inventario ? "" : undefined}>
            <Label htmlFor="veh-no_inventario" required>No. de inventario</Label>
            <input
              name="no_inventario"
              id="veh-no_inventario"
              maxLength={50}
              value={form.no_inventario}
              onChange={handleChange}
              required
              aria-invalid={errores.no_inventario ? true : undefined}
              className={inputClass}
            />
            {errores.no_inventario && <AvisoCampo>{errores.no_inventario}</AvisoCampo>}
          </div>
          <Campo nombre="numero_economico" etiqueta="No. económico" maxLength={50} modos={modos} errores={errores} form={form} onChange={handleChange} />
          <Campo nombre="placas" etiqueta="Placas" maxLength={30} modos={modos} errores={errores} form={form} onChange={handleChange} />
        </Grupo>

        <Grupo titulo="Unidad">
          <Campo nombre="unidad" etiqueta="Tipo de unidad" maxLength={150} modos={modos} errores={errores} form={form} onChange={handleChange} />
          <Campo nombre="marca" etiqueta="Marca" maxLength={100} modos={modos} errores={errores} form={form} onChange={handleChange} />
          <Campo nombre="modelo" etiqueta="Año (modelo)" maxLength={30} modos={modos} errores={errores} form={form} onChange={handleChange} />
          <Campo nombre="color" etiqueta="Color" maxLength={50} modos={modos} errores={errores} form={form} onChange={handleChange} />
          <Campo nombre="descripcion" etiqueta="Descripción" maxLength={255} className="sm:col-span-2" modos={modos} errores={errores} form={form} onChange={handleChange} />
        </Grupo>

        <Grupo titulo="Datos técnicos">
          <Campo nombre="serie" etiqueta="No. de serie" maxLength={100} modos={modos} errores={errores} form={form} onChange={handleChange} />
          <Campo nombre="no_motor" etiqueta="No. de motor" maxLength={100} modos={modos} errores={errores} form={form} onChange={handleChange} />
          <Campo
            nombre="np"
            etiqueta="No. progresivo"
            extra={{ type: "number", min: 1, max: 999999, step: 1 }}
            modos={modos} errores={errores} form={form} onChange={handleChange}
          />
        </Grupo>

        <Grupo titulo="Asignación">
          <div data-error={errores.area ? "" : undefined}>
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
        </Grupo>

        <div className="sticky bottom-0 -mx-6 -mb-6 px-6 py-4 bg-white flex items-center justify-end gap-2 border-t border-slate-200">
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

// Bloque de campos con su título (fieldset: el lector de pantalla anuncia el grupo).
// Si el superusuario ocultó todos sus campos, no se muestra.
function Grupo({ titulo, children }) {
  if (!Children.toArray(children).length) return null;
  return (
    <fieldset>
      <legend className="mb-3 text-xs font-semibold text-slate-500">{titulo}</legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
    </fieldset>
  );
}

// Campo configurable: oculto no se dibuja; obligatorio lleva asterisco y aviso
function Campo({ nombre, etiqueta, maxLength, extra = {}, className = "", modos, errores, form, onChange }) {
  const modo = modos[nombre] || "opcional";
  if (modo === "oculto") return null;
  const error = errores[nombre];
  return (
    <div className={className} data-error={error ? "" : undefined}>
      <Label htmlFor={`veh-${nombre}`} required={modo === "obligatorio"}>{etiqueta}</Label>
      <input
        name={nombre}
        id={`veh-${nombre}`}
        maxLength={maxLength}
        value={form[nombre]}
        onChange={onChange}
        required={modo === "obligatorio"}
        aria-invalid={error ? true : undefined}
        className={inputClass}
        {...extra}
      />
      {error && <AvisoCampo>{error}</AvisoCampo>}
    </div>
  );
}
