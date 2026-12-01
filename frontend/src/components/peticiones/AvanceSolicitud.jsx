// src/components/peticiones/AvanceSolicitud.jsx
// Línea de etapas de una solicitud (cuenta del área y consulta pública por folio).
import { Check } from "lucide-react";
import { ETAPAS } from "../../config/etapasSolicitud";

// Línea de etapas: completadas en verde, la actual en guinda.
// En celular (menos de 640 px) los nombres no caben bajo cada círculo y se
// enciman: ahí se muestran solo los círculos y, debajo, la etapa actual en texto.
export function Avance({ etapa }) {
  const terminada = etapa === ETAPAS.length - 1;
  return (
    <div className="mt-5">
      <ol className="grid grid-cols-5 gap-1" aria-label={`Etapa ${etapa + 1} de ${ETAPAS.length}: ${ETAPAS[etapa]}`}>
        {ETAPAS.map((nombre, i) => {
          const hecha = i < etapa || (i === etapa && terminada);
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
                aria-hidden
                className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold
                  ${hecha ? "bg-emerald-600 text-white" : actual ? "bg-institucional text-white ring-4 ring-institucional/15" : "bg-slate-200 text-slate-600"}`}
              >
                {hecha ? <Check size={13} strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={`hidden sm:block mt-1.5 text-xs leading-tight
                  ${actual ? "font-semibold text-slate-800" : hecha ? "text-slate-600" : "text-slate-500"}`}
              >
                {nombre}
              </span>
            </li>
          );
        })}
      </ol>
      <p aria-hidden className="sm:hidden mt-2 text-center text-sm text-slate-600">
        Etapa {etapa + 1} de {ETAPAS.length}:{" "}
        <span className={`font-semibold ${terminada ? "text-emerald-700" : "text-slate-800"}`}>{ETAPAS[etapa]}</span>
      </p>
    </div>
  );
}
