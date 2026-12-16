// src/components/servicio/ColumnaServicio.jsx
// Secciones de la pantalla del servicio que no son pasos: taller foráneo y la
// columna lateral (avance, administración y bitácora).
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Section, Field, inputClass, Boton } from "../ui";
import { ESTADOS, FORANEO_BASE, formatFecha } from "../../config/solicitudes";
import { talleresForaneos } from "../../utils/catalogos";
import { fechaCorta } from "../../config/reportes";
import { Check, Plus, Truck, Undo2 } from "lucide-react";

// Órdenes de reparación en talleres externos de este servicio
export function TallerForaneo({ s, puedeLlenar }) {
  const navigate = useNavigate();
  const { role } = useAuth();
  return (
    <Section
      title="Taller foráneo"
      subtitle="Cuando la unidad no se puede reparar aquí y se manda a un taller externo"
      actions={puedeLlenar && (
        <Boton
          variante="contorno"
          tamano="sm"
          onClick={() => navigate(`/mecanico/foraneo/nueva?servicio=${s.id}`)}
          icono={<Plus size={14} />}
          className="shrink-0"
        >
          Generar orden foránea
        </Boton>
      )}
    >
      {s.ordenes_foraneas.length === 0 ? (
        <p className="text-sm text-slate-500">Este servicio no se ha remitido a ningún taller externo.</p>
      ) : (
        <ul className="divide-y divide-slate-100 -my-2">
          {s.ordenes_foraneas.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                onClick={() => navigate(`${FORANEO_BASE[role]}/${o.id}`)}
                className="w-full flex items-center gap-3 py-3 text-left hover:bg-slate-50 rounded-lg px-2 -mx-2 transition"
              >
                <span className="w-9 h-9 rounded-lg bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
                  <Truck size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-800">
                    <span className="font-mono">{o.folio}</span>
                    <span className="ml-2 text-xs font-normal text-slate-500">{fechaCorta(o.fecha_remision)}</span>
                  </span>
                  <span className="block text-xs text-slate-500 truncate">
                    {talleresForaneos().filter((t) => o.talleres[t.key])
                      .map((t) => `${t.label}: ${o.talleres[t.key]}`)
                      .join(" · ")}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

// Los 5 pasos con su estado y, para el admin, "Regresar a …" con un motivo
export function Avance({ s, paso, anterior, nota, setNota, regresar, saving }) {
  const idx = ESTADOS.findIndex((e) => e.value === s.estado);
  const entregada = s.estado === "entregada";
  const sinCompra = s.refacciones.length === 0 && !s.orden_compra;
  return (
    <Section data-tour="avance" title="Avance">
      <ol className="space-y-2.5">
        {ESTADOS.map((e, i) => {
          const hecho = i < idx || (entregada && i === idx);
          const actual = i === idx && !entregada;
          const noAplica = e.value === "compra" && sinCompra && i < idx;
          return (
            <li key={e.value} className="flex items-center gap-3">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 transition-colors duration-300
                  ${noAplica ? "bg-slate-100 text-slate-400"
                    : hecho ? "bg-emerald-700 text-white"
                    : actual ? "bg-institucional text-white"
                    : "bg-slate-100 text-slate-600"}`}
              >
                {hecho && !noAplica ? <Check size={13} strokeWidth={3} /> : i + 1}
              </span>
              <span className={`text-sm ${actual ? "font-semibold text-slate-800" : hecho ? "text-slate-600" : "text-slate-500"}`}>
                {e.label}
                {noAplica && <span className="text-xs text-slate-400"> · no se requirió</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-xs text-slate-500">{paso.texto}</p>

      {anterior && (
        <div className="mt-4 space-y-2">
          <input
            value={nota}
            maxLength={500}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Motivo (opcional)"
            className={inputClass}
          />
          <Boton variante="fantasma" onClick={regresar} disabled={saving} icono={<Undo2 size={15} />} className="w-full">
            Regresar a {ESTADOS.find((e) => e.value === anterior)?.label}
          </Boton>
        </div>
      )}
    </Section>
  );
}

// Mecánico asignado y costo (solo el administrador)
export function Administracion({ s, form, set, mecanicos }) {
  return (
    <Section data-tour="administracion" title="Administración" subtitle="Solo el administrador puede modificar esto">
      <div className="space-y-4">
        <Field label="Mecánico asignado">
          <select
            value={form.mecanico_id}
            onChange={(e) => set("mecanico_id")(Number(e.target.value))}
            className={inputClass}
          >
            {/* Si el asignado ya fue desactivado, se sigue mostrando */}
            {s.mecanico && !mecanicos.some((m) => m.id === s.mecanico.id) && (
              <option value={s.mecanico.id}>{s.mecanico.nombre_completo || s.mecanico.username}</option>
            )}
            {mecanicos.map((m) => (
              <option key={m.id} value={m.id}>{m.nombre_completo || m.username}</option>
            ))}
          </select>
        </Field>
        <Field label="Costo">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">$</span>
            <input
              type="number"
              min="0"
              max="9999999999"
              step="0.01"
              value={form.costo}
              onChange={(e) => set("costo")(e.target.value)}
              placeholder="0.00"
              className={`${inputClass} pl-7`}
            />
          </div>
          <p className="mt-1 text-xs text-slate-500">Se llena solo con el total de la orden de compra.</p>
        </Field>
        {s.fecha_entrega && (
          <Field label="Fecha de entrega">
            <p className="text-sm text-slate-700">{formatFecha(s.fecha_entrega, true)}</p>
          </Field>
        )}
      </div>
    </Section>
  );
}

// Movimientos del servicio, del más reciente al más antiguo
export function Bitacora({ s }) {
  return (
    <Section data-tour="bitacora" title="Bitácora" subtitle="Movimientos de este servicio">
      <ul className="space-y-3">
        {[...s.eventos].reverse().map((e) => (
          <li key={e.id} className="text-sm">
            <p className="text-slate-800">
              <span className="font-medium">{e.usuario}</span>{" "}
              <span className="text-slate-600">{e.accion.charAt(0).toLowerCase() + e.accion.slice(1)}</span>
            </p>
            {e.nota && <p className="text-xs text-slate-500 mt-0.5">“{e.nota}”</p>}
            <p className="text-xs text-slate-500 mt-0.5">{formatFecha(e.fecha, true)}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
