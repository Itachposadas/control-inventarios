// src/components/servicio/RegistroDirectoVista.jsx
// Detalle de un registro directo (operación interna): lo que escribió parque
// vehicular, sin pasos ni formatos. Parque vehicular lo completa mientras la
// unidad sigue en el taller; administración lo consulta y, si se cerró por
// error, puede reabrirlo.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardPen, RotateCcw } from "lucide-react";
import { Bitacora } from "./ColumnaServicio";
import { Boton, Section, inputClass } from "../ui";
import { ESTADO_DIRECTO_LABEL, formatFecha } from "../../config/solicitudes";
import { tipoLabel } from "../../utils/catalogos";

const CAMPOS = [
  ["motivo_ingreso", "Motivo de ingreso"],
  ["descripcion_falla", "Descripción de la falla"],
  ["fallas", "Diagnóstico"],
  ["acciones", "Mantenimiento o reparación realizada"],
  ["observaciones", "Observaciones adicionales"],
];

export default function RegistroDirectoVista({ s, puedeCompletar, esAdmin, onReabrir, saving }) {
  const navigate = useNavigate();
  const [nota, setNota] = useState("");
  const entregada = s.estado === "entregada";

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 pb-10">
      <div className="xl:col-span-2 space-y-5">
        {puedeCompletar && (
          <div className="rounded-2xl border-2 border-institucional/30 bg-institucional/[0.04] p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-institucional">¿Qué sigue?</p>
              <p className="mt-1 text-lg font-semibold text-slate-800 leading-snug">
                Completa el registro cuando avance la reparación y márcalo como entregado al terminar.
              </p>
            </div>
            <Boton
              tamano="lg"
              onClick={() => navigate(`/mecanico/registro-directo/${s.id}`)}
              icono={<ClipboardPen size={20} />}
              className="shrink-0"
            >
              Completar registro
            </Boton>
          </div>
        )}

        <Section title="Registro de la unidad" subtitle="Registro directo de parque vehicular (operación interna)">
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <Caja etiqueta="Fecha y hora del registro" valor={formatFecha(s.fecha_ingreso, true)} />
            <Caja etiqueta="Tipo de servicio" valor={tipoLabel(s.tipo)} />
            <Caja
              etiqueta="Estado de la unidad"
              valor={`${ESTADO_DIRECTO_LABEL[s.estado] || s.estado}${
                entregada && s.fecha_entrega ? ` · ${formatFecha(s.fecha_entrega, true)}` : ""
              }`}
            />
          </dl>
          <dl className="mt-3 space-y-3 text-sm">
            {CAMPOS.map(([campo, etiqueta]) => (
              <Caja key={campo} etiqueta={etiqueta} valor={s[campo]} largo />
            ))}
          </dl>
        </Section>
      </div>

      <div className="space-y-5">
        {esAdmin && entregada && (
          <Section title="Reabrir registro" subtitle="Si se cerró por error, vuelve a quedar En reparación">
            <textarea
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="Ingresa el motivo (opcional)"
              aria-label="Motivo para reabrir"
              className={`${inputClass} resize-y`}
            />
            <Boton
              variante="secundario"
              tamano="sm"
              className="mt-3"
              disabled={saving}
              onClick={() => onReabrir(nota)}
              icono={<RotateCcw size={14} />}
            >
              {saving ? "Reabriendo..." : "Reabrir registro"}
            </Boton>
          </Section>
        )}
        <Bitacora s={s} />
      </div>
    </div>
  );
}

function Caja({ etiqueta, valor, largo = false }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2 min-w-0">
      <dt className="text-xs text-slate-500">{etiqueta}</dt>
      <dd className={`mt-0.5 text-slate-800 break-words ${largo ? "whitespace-pre-line" : "font-semibold"}`}>
        {valor || "—"}
      </dd>
    </div>
  );
}
