// src/components/peticiones/AvanceSolicitud.jsx
// Línea de etapas de una solicitud (cuenta del área y consulta pública por folio).
import { Check } from "lucide-react";
import { ETAPAS } from "../../config/etapasSolicitud";

// Línea de etapas: completadas en verde, la actual en guinda
export function Avance({ etapa }) {
  return (
    <ol className="mt-5 grid grid-cols-5 gap-1" aria-label={`Etapa actual: ${ETAPAS[etapa]}`}>
      {ETAPAS.map((nombre, i) => {
        const hecha = i < etapa || (i === etapa && i === ETAPAS.length - 1);
        const actual = i === etapa && !hecha;
        return (
          <li key={nombre} className="relative flex flex-col items-center text-center">
            {i > 0 && (
              <span
                aria-hidden
                className={`absolute top-3 right-1/2 w-full h-0.5 -z-0 ${i <= etapa ? "bg-emerald-500" : "bg-slate-200"}`}
              />
            )}
            <span
              className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold
                ${hecha ? "bg-emerald-600 text-white" : actual ? "bg-institucional text-white ring-4 ring-institucional/15" : "bg-slate-200 text-slate-500"}`}
            >
              {hecha ? <Check size={13} strokeWidth={3} /> : i + 1}
            </span>
            <span
              className={`mt-1.5 text-[11px] sm:text-xs leading-tight
                ${actual ? "font-semibold text-slate-800" : hecha ? "text-slate-600" : "text-slate-500"}`}
            >
              {nombre}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
