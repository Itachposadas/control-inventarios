// src/pages/solicitudes/RegistroDirecto.jsx
// REGISTRO DIRECTO (parque vehicular, operación interna). Se registra lo que
// pasó con una unidad sin solicitud del área: solo texto, sin formato de
// ingreso, orden de compra ni fotos. Queda como un servicio más (folio SOL) en
// el historial de la unidad.
//   /mecanico/registro-directo       → elegir la unidad y registrar
//   /mecanico/registro-directo/:id   → completar un registro que sigue abierto
// Completar uno abierto se puede aunque ya se haya vuelto a la operación normal.
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, CarFront, ChevronRight, Loader2, Maximize2, Minimize2, Save, Search, Wrench,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Alerta, Boton, Field, Section, TextArea, inputClass } from "../../components/ui";
import { MECANICO_MENU, MECANICO_SECONDARY_MENU } from "../../config/menus";
import { ESTADOS_DIRECTO, formatFecha } from "../../config/solicitudes";
import { tipos } from "../../utils/catalogos";
import { solicitudesApi } from "../../api/solicitudes";
import { useAuth } from "../../context/AuthContext";
import { useCamposVacios } from "../../hooks/useCamposVacios";
import { useDebounce } from "../../hooks/useDebounce";
import { useModoInterno } from "../../hooks/useModoInterno";
import { nombreVehiculo } from "../../utils/vehiculo";

const VACIO = {
  tipo: "correctivo",
  motivo_ingreso: "",
  descripcion_falla: "",
  fallas: "",
  acciones: "",
  observaciones: "",
  estado: "diagnostico",
};

export default function RegistroDirecto() {
  const { id } = useParams();
  const editando = !!id;
  const navigate = useNavigate();
  const { user } = useAuth();
  const modoInterno = useModoInterno();

  const [vehiculo, setVehiculo] = useState(null);
  const [registro, setRegistro] = useState(null); // al completar uno existente
  const [form, setForm] = useState(VACIO);
  const [cargando, setCargando] = useState(editando);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const { errores, validar, limpiar } = useCamposVacios();

  // Completar un registro abierto: se carga y se llena el formulario
  useEffect(() => {
    if (!editando) return;
    solicitudesApi
      .obtener(id)
      .then((s) => {
        // Solo registros directos propios que siguen abiertos; si no, al detalle
        if (s.modalidad !== "directa" || s.estado === "entregada" || s.mecanico?.id !== user?.id) {
          navigate(`/mecanico/reparaciones/${s.id}`, { replace: true });
          return;
        }
        setRegistro(s);
        setVehiculo(s.vehiculo);
        setForm({
          tipo: s.tipo,
          motivo_ingreso: s.motivo_ingreso || "",
          descripcion_falla: s.descripcion_falla || "",
          fallas: s.fallas || "",
          acciones: s.acciones || "",
          observaciones: s.observaciones || "",
          estado: s.estado,
        });
      })
      .catch((e) => setError(e.message || "No se pudo cargar el registro"))
      .finally(() => setCargando(false));
  }, [editando, id, user?.id, navigate]);

  const set = (campo) => (valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    limpiar(campo);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError("");
    const ok = validar({
      motivo_ingreso: !form.motivo_ingreso.trim() && "Escribe el motivo de ingreso de la unidad",
      descripcion_falla: !form.descripcion_falla.trim() && "Describe la falla de la unidad",
      acciones:
        form.estado === "entregada" && !form.acciones.trim() &&
        "Para marcarla como entregada describe el mantenimiento o la reparación realizada",
    });
    if (!ok) return;
    setGuardando(true);
    try {
      const s = editando
        ? await solicitudesApi.directoEditar(registro.id, form)
        : await solicitudesApi.directoCrear({ ...form, vehiculo_id: vehiculo.id });
      navigate(`/mecanico/reparaciones/${s.id}`, { replace: true });
    } catch (err) {
      setError(err.message || "No se pudo guardar el registro");
      setGuardando(false);
    }
  };

  const titulo = editando ? `Registro ${registro?.folio || ""}` : "Registro directo";

  let contenido;
  if (cargando) {
    contenido = (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 size={26} className="animate-spin" />
      </div>
    );
  } else if (!editando && modoInterno === false) {
    contenido = (
      <div className="tarjeta p-10 text-center max-w-xl">
        <p className="text-sm font-medium text-slate-700">
          El registro directo solo está disponible cuando el sistema está en operación interna.
        </p>
        <p className="mt-1 text-sm text-slate-500">En la operación normal, cada ingreso se abre desde la solicitud del área.</p>
      </div>
    );
  } else if (!vehiculo) {
    contenido = editando ? null : <ElegirVehiculo onElegir={setVehiculo} />;
  } else {
    contenido = (
      <form onSubmit={guardar} noValidate className="max-w-3xl space-y-5">
        {/* Unidad elegida */}
        <section className="tarjeta p-4 flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
            <CarFront size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800 truncate">{nombreVehiculo(vehiculo)}</p>
            <p className="text-xs text-slate-500 truncate">
              {[vehiculo.placas, vehiculo.noInventario, vehiculo.area].filter(Boolean).join(" · ")}
            </p>
          </div>
          {!editando && (
            <Boton type="button" variante="fantasma" tamano="sm" onClick={() => setVehiculo(null)}>
              Cambiar unidad
            </Boton>
          )}
        </section>

        <Section data-tour="registro" title="Registro de la unidad" subtitle="Solo texto; no se adjuntan fotografías">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Fecha y hora del registro">
                <input
                  value={editando ? formatFecha(registro.fecha_ingreso, true) : "Se registra automáticamente al guardar"}
                  disabled
                  className={inputClass}
                />
              </Field>
              <Field label="Tipo de servicio">
                <select value={form.tipo} onChange={(e) => set("tipo")(e.target.value)} className={inputClass}>
                  {tipos().map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Motivo de ingreso" required error={errores.motivo_ingreso}>
              <input
                value={form.motivo_ingreso}
                onChange={(e) => set("motivo_ingreso")(e.target.value)}
                maxLength={200}
                placeholder="Ingresa el motivo por el que llegó la unidad"
                className={inputClass}
              />
            </Field>
            <Field label="Descripción de la falla" required error={errores.descripcion_falla}>
              <TextArea
                value={form.descripcion_falla}
                onChange={set("descripcion_falla")}
                maxLength={5000}
                rows={3}
                placeholder="Describe la falla que presenta la unidad"
              />
            </Field>
            <Field label="Diagnóstico">
              <TextArea
                value={form.fallas}
                onChange={set("fallas")}
                maxLength={5000}
                rows={3}
                placeholder="Ingresa el diagnóstico del vehículo"
              />
            </Field>
            <Field label="Mantenimiento o reparación realizada" error={errores.acciones}>
              <TextArea
                value={form.acciones}
                onChange={set("acciones")}
                maxLength={5000}
                rows={3}
                placeholder="Describe el trabajo realizado"
              />
            </Field>
            <Field label="Observaciones adicionales">
              <TextArea
                value={form.observaciones}
                onChange={set("observaciones")}
                maxLength={5000}
                rows={2}
                placeholder="Ingresa las observaciones adicionales"
              />
            </Field>
          </div>
        </Section>

        <Section data-tour="estado-unidad" title="Estado de la unidad">
          <div role="radiogroup" aria-label="Estado de la unidad" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {ESTADOS_DIRECTO.map((e) => {
              const elegido = form.estado === e.value;
              return (
                <button
                  key={e.value}
                  type="button"
                  role="radio"
                  aria-checked={elegido}
                  onClick={() => set("estado")(e.value)}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold text-left transition ${
                    elegido
                      ? "border-institucional bg-institucional/[0.06] text-institucional ring-1 ring-institucional/30"
                      : "border-slate-200 text-slate-700 hover:border-institucional/40"
                  }`}
                >
                  {e.label}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Mientras la unidad siga en el taller puedes volver a este registro para completarlo. Al marcarla como
            entregada, el registro se cierra.
          </p>
        </Section>

        {error && <Alerta>{error}</Alerta>}
        <div className="flex justify-end gap-2 pb-6">
          <Boton type="button" variante="fantasma" onClick={() => navigate(-1)}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={guardando} icono={<Save size={15} />}>
            {guardando ? "Guardando..." : editando ? "Guardar cambios" : "Guardar registro"}
          </Boton>
        </div>
      </form>
    );
  }

  return (
    <DashboardLayout
      menu={MECANICO_MENU}
      secondaryMenu={MECANICO_SECONDARY_MENU}
      title={titulo}
      subtitle="Registro de parque vehicular sin solicitud del área"
    >
      {editando && (
        <button
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-institucional transition"
        >
          <ArrowLeft size={16} />
          Volver
        </button>
      )}
      {error && !vehiculo && <Alerta className="mb-4">{error}</Alerta>}
      {contenido}
    </DashboardLayout>
  );
}

// ─── Paso 1: elegir la unidad (todas las unidades, con filtro por área y búsqueda) ───
// "Ampliar" (?vista=amplia) muestra las unidades en una tabla a todo lo ancho,
// con más datos, filtro por situación y orden; Esc regresa a la lista.
const ORDENES = [
  { valor: "area", label: "Ordenar por área" },
  { valor: "unidad", label: "Ordenar por vehículo" },
  { valor: "placas", label: "Ordenar por placas" },
  { valor: "inventario", label: "Ordenar por inventario" },
];
const CLAVE_ORDEN = {
  area: (v) => `${v.area || ""} ${nombreVehiculo(v)}`,
  unidad: (v) => nombreVehiculo(v),
  placas: (v) => v.placas || "~",
  inventario: (v) => v.noInventario || "~",
};

function ElegirVehiculo({ onElegir }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const amplia = params.get("vista") === "amplia";
  const [q, setQ] = useState("");
  const [area, setArea] = useState("");
  const [situacion, setSituacion] = useState("");
  const [orden, setOrden] = useState("area");
  const buscar = useDebounce(q.trim());
  const [datos, setDatos] = useState(null);
  const [areas, setAreas] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancel = false;
    solicitudesApi
      .directoVehiculos({ q: buscar, area })
      .then((d) => {
        if (cancel) return;
        setDatos(d.vehiculos);
        setAreas(d.areas);
        setError("");
      })
      .catch((e) => !cancel && setError(e.message || "No se pudieron cargar las unidades"));
    return () => {
      cancel = true;
    };
  }, [buscar, area]);

  const ampliar = (si) => {
    setParams(si ? { vista: "amplia" } : {}, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // En la vista ampliada, Esc regresa a la lista
  useEffect(() => {
    if (!amplia) return undefined;
    const tecla = (e) => e.key === "Escape" && setParams({}, { replace: true });
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [amplia, setParams]);

  const lista = datos
    ?.filter((v) => (situacion === "taller" ? v.en_taller : situacion === "disponible" ? !v.en_taller : true))
    .sort((a, b) => CLAVE_ORDEN[orden](a).localeCompare(CLAVE_ORDEN[orden](b), "es", { numeric: true }));

  const abrir = (v) => (v.en_taller ? navigate(`/mecanico/reparaciones/${v.en_taller.id}`) : onElegir(v));
  const enTaller = datos?.filter((v) => v.en_taller).length || 0;

  return (
    <section data-tour="unidad" className={`tarjeta ${amplia ? "" : "max-w-3xl"}`}>
      <div className="p-4 border-b border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800">Elige la unidad</h2>
          <Boton
            type="button"
            variante="secundario"
            tamano="sm"
            onClick={() => ampliar(!amplia)}
            icono={amplia ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            title={amplia ? "Regresar a la lista" : "Ver las unidades en una tabla a pantalla completa"}
          >
            {amplia ? "Reducir" : "Ampliar"}
          </Boton>
        </div>
        <div className={`mt-2.5 grid grid-cols-1 gap-2 ${amplia ? "md:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2"}`}>
          <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Área" className={inputClass}>
            <option value="">Todas las áreas</option>
            {areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por placas, inventario o vehículo"
              aria-label="Buscar unidad"
              className={`${inputClass} pl-9`}
            />
          </div>
          {amplia && (
            <>
              <select value={situacion} onChange={(e) => setSituacion(e.target.value)} aria-label="Situación" className={inputClass}>
                <option value="">Todas las unidades</option>
                <option value="disponible">Disponibles para registrar</option>
                <option value="taller">Ya están en el taller{enTaller ? ` (${enTaller})` : ""}</option>
              </select>
              <select value={orden} onChange={(e) => setOrden(e.target.value)} aria-label="Ordenar" className={inputClass}>
                {ORDENES.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
              </select>
            </>
          )}
        </div>
        {lista && (
          <p className="mt-2 text-xs text-slate-500">
            {lista.length} {lista.length === 1 ? "unidad" : "unidades"}
            {area ? ` en ${area}` : ""}
          </p>
        )}
      </div>
      {error && <Alerta className="m-4">{error}</Alerta>}
      {lista === undefined ? (
        <div className="flex items-center justify-center py-10 text-slate-500"><Loader2 size={22} className="animate-spin" /></div>
      ) : lista.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-600">Ninguna unidad coincide con los filtros o la búsqueda.</p>
      ) : amplia ? (
        <TablaVehiculos lista={lista} onAbrir={abrir} />
      ) : (
        <ul className="p-2 space-y-1 max-h-[60vh] overflow-y-auto">
          {lista.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                onClick={() => abrir(v)}
                className="w-full flex items-center gap-3 p-3 rounded-xl text-left hover:bg-slate-50 transition"
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  v.en_taller ? "bg-amber-100 text-amber-900" : "bg-institucional/10 text-institucional"
                }`}>
                  {v.en_taller ? <Wrench size={18} /> : <CarFront size={19} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-800 truncate">{nombreVehiculo(v)}</span>
                  <span className="block text-xs text-slate-500 truncate">
                    {[v.placas, v.noInventario, v.area].filter(Boolean).join(" · ")}
                  </span>
                  {v.en_taller && (
                    <span className="block text-xs font-semibold text-amber-900 mt-0.5">
                      Ya está en el taller ({v.en_taller.folio}) · Abrir
                    </span>
                  )}
                </span>
                <ChevronRight size={16} className="text-slate-300 shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Vista ampliada: todas las columnas; el renglón completo elige la unidad
function TablaVehiculos({ lista, onAbrir }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-slate-500 border-b border-slate-100">
            <th className="text-left font-medium px-4 py-2.5">Vehículo</th>
            <th className="hidden sm:table-cell text-left font-medium px-3 py-2.5">Marca y modelo</th>
            <th className="text-left font-medium px-3 py-2.5">Placas</th>
            <th className="hidden md:table-cell text-left font-medium px-3 py-2.5">No. inventario</th>
            <th className="hidden lg:table-cell text-left font-medium px-3 py-2.5">No. económico</th>
            <th className="hidden md:table-cell text-left font-medium px-3 py-2.5">Área</th>
            <th className="text-left font-medium px-3 py-2.5">Situación</th>
            <th className="w-8"><span className="sr-only">Elegir</span></th>
          </tr>
        </thead>
        <tbody>
          {lista.map((v) => (
            <tr key={v.id} onClick={() => onAbrir(v)} className="border-b border-slate-100 cursor-pointer hover:bg-slate-50 transition">
              <td className="px-4 py-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAbrir(v);
                  }}
                  className="font-semibold text-slate-800 text-left hover:text-institucional"
                >
                  {nombreVehiculo(v)}
                </button>
              </td>
              <td className="hidden sm:table-cell px-3 py-2.5 text-slate-600">
                {[v.marca, v.modelo].filter(Boolean).join(" ") || "—"}
              </td>
              <td className="px-3 py-2.5 font-mono text-xs text-slate-700">{v.placas || "—"}</td>
              <td className="hidden md:table-cell px-3 py-2.5 font-mono text-xs text-slate-700">{v.noInventario || "—"}</td>
              <td className="hidden lg:table-cell px-3 py-2.5 text-slate-600">{v.numeroEconomico || "—"}</td>
              <td className="hidden md:table-cell px-3 py-2.5 text-slate-600">{v.area || "—"}</td>
              <td className="px-3 py-2.5">
                {v.en_taller ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-900">
                    <Wrench size={12} /> En taller · {v.en_taller.folio}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-emerald-700">Disponible</span>
                )}
              </td>
              <td className="pr-3"><ChevronRight size={16} className="text-slate-300" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
