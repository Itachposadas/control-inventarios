// src/components/historial/TablaUnidades.jsx
// Lista ampliada del Historial de servicios: las unidades con servicio en una
// tabla a todo lo ancho, para revisar muchas a la vez. Al pulsar un renglón se
// abre el expediente de esa unidad.
import { CalendarClock, CarFront, ChevronRight, Wrench } from "lucide-react";
import { formatFecha, formatMoneda } from "../../config/solicitudes";
import { textoPreventivo } from "../../utils/vehiculo";

export default function TablaUnidades({ lista, seleccion, onElegir }) {
  const conGasto = lista.some((x) => x.gasto != null);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-slate-500 border-b border-slate-100">
            <th className="text-left font-medium px-4 py-2.5">Unidad</th>
            <th className="text-left font-medium px-3 py-2.5">Placas</th>
            <th className="hidden md:table-cell text-left font-medium px-3 py-2.5">No. inventario</th>
            <th className="hidden md:table-cell text-left font-medium px-3 py-2.5">Área</th>
            <th className="text-right font-medium px-3 py-2.5">Servicios</th>
            <th className="hidden sm:table-cell text-left font-medium px-3 py-2.5">Último servicio</th>
            <th className="hidden lg:table-cell text-left font-medium px-3 py-2.5">Situación</th>
            {conGasto && <th className="text-right font-medium px-3 py-2.5">Gasto</th>}
            <th className="w-8"><span className="sr-only">Abrir</span></th>
          </tr>
        </thead>
        <tbody>
          {lista.map((x) => {
            const activo = x.id === seleccion;
            const aviso = x.preventivo && x.preventivo.estado !== "al_dia";
            return (
              <tr
                key={x.id}
                onClick={() => onElegir(x.id)}
                className={`border-b border-slate-100 cursor-pointer transition
                  ${activo ? "bg-institucional/[0.06]" : "hover:bg-slate-50"}`}
              >
                <td className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onElegir(x.id); }}
                    aria-current={activo || undefined}
                    aria-label={`Ver el expediente de ${x.nombre}`}
                    className="flex items-center gap-3 text-left"
                  >
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0
                      ${x.en_taller ? "bg-amber-100 text-amber-900" : "bg-institucional/10 text-institucional"}`}>
                      {x.en_taller ? <Wrench size={15} /> : <CarFront size={16} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-slate-800">{x.nombre}</span>
                      <span className="block text-xs text-slate-500 truncate max-w-[14rem]">
                        {[x.unidad, [x.marca, x.modelo].filter(Boolean).join(" ")].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </button>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap text-slate-700">{x.placas || "—"}</td>
                <td className="hidden md:table-cell px-3 py-2.5 whitespace-nowrap font-mono text-xs text-slate-600">{x.no_inventario || "—"}</td>
                <td className="hidden md:table-cell px-3 py-2.5 text-slate-600">{x.area || "—"}</td>
                <td className="px-3 py-2.5 text-right font-semibold text-slate-800">{x.servicios}</td>
                <td className="hidden sm:table-cell px-3 py-2.5 whitespace-nowrap text-slate-700">{formatFecha(x.ultimo)}</td>
                <td className="hidden lg:table-cell px-3 py-2.5">
                  <span className="flex flex-wrap gap-1">
                    {x.en_taller && (
                      <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-900">En taller</span>
                    )}
                    {aviso && (
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-1.5 py-0.5 rounded
                        ${x.preventivo.estado === "vencido" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-900"}`}>
                        <CalendarClock size={11} />
                        {textoPreventivo(x.preventivo)}
                      </span>
                    )}
                    {!x.en_taller && !aviso && <span className="text-xs text-slate-400">—</span>}
                  </span>
                </td>
                {conGasto && (
                  <td className="px-3 py-2.5 text-right font-semibold text-slate-700 whitespace-nowrap">
                    {x.gasto != null ? formatMoneda(x.gasto) : "—"}
                  </td>
                )}
                <td className="pr-3"><ChevronRight size={16} className="text-slate-300" /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
