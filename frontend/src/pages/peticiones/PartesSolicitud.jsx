// src/pages/peticiones/PartesSolicitud.jsx
// Piezas de la bandeja de solicitudes: la falla en una línea con Ver más,
// y los chips de vigencia con su conteo.
import { useState } from "react";
import TablaMateriales from "../../components/peticiones/TablaMateriales";

// Lo que el área escribió en su carta. Desde tablet va en una línea con
// "Ver más" (la tarjeta queda baja); en celular se ve como antes, hasta 6 líneas.
// Las solicitudes anteriores al cambio no tienen descripción: muestran los
// materiales que pidieron.
export default function Falla({ p }) {
  const [completa, setCompleta] = useState(false);
  if (p.descripcion_falla) {
    const larga = p.descripcion_falla.length > 90 || p.descripcion_falla.includes("\n");
    return (
      <div className="mx-5 mb-4 rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
        <p className={`text-sm text-slate-700 whitespace-pre-line break-words ${completa ? "" : "line-clamp-6 sm:line-clamp-1"}`}>
          <span className="font-semibold text-slate-600">Falla: </span>
          {p.descripcion_falla}
        </p>
        {larga && (
          <button
            type="button"
            onClick={() => setCompleta((c) => !c)}
            aria-expanded={completa}
            className="hidden sm:inline mt-1 text-xs font-medium text-institucional hover:underline rounded"
          >
            {completa ? "Ver menos" : "Ver más"}
          </button>
        )}
      </div>
    );
  }
  if (p.materiales?.length) {
    return (
      <div className="mx-5 mb-4">
        <TablaMateriales materiales={p.materiales} />
      </div>
    );
  }
  return null;
}

export function Chip({ activo, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition
        ${activo
          ? "border-institucional bg-institucional/5 text-institucional"
          : "border-slate-200 text-slate-600 hover:border-slate-300"}`}
    >
      {children}
    </button>
  );
}

export function Cuenta({ children }) {
  return <span className="ml-0.5 px-1.5 rounded-full bg-slate-100 text-slate-600 tabular-nums">{children}</span>;
}
