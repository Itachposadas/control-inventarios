// src/components/vehiculos/TablaVehiculos.jsx
// Catálogo en tabla: se lee en columna y se encuentra por placas sin abrir la
// ficha. En celular las columnas se ocultan y sus datos van bajo el nombre
// (lista compacta, como Usuarios). Las columnas se ordenan pulsando su título.
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight } from "lucide-react";
import { ESTADO_VEHICULO, nombreVehiculo } from "../../utils/vehiculo";

function Estado({ estado }) {
  const e = ESTADO_VEHICULO[estado] || ESTADO_VEHICULO.activo;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${e.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${e.dot}`} aria-hidden="true" />
      {e.label}
    </span>
  );
}

function Encabezado({ campo, orden, onOrdenar, className = "", children }) {
  const activo = orden.campo === campo;
  const Icono = !activo ? ArrowUpDown : orden.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={activo ? (orden.dir === "asc" ? "ascending" : "descending") : "none"}
      className={`font-medium px-4 py-3 ${className}`}
    >
      <button
        type="button"
        onClick={() => onOrdenar(campo)}
        className={`inline-flex items-center gap-1 min-h-[24px] -my-1 py-1 uppercase tracking-wide rounded
                    hover:text-institucional transition ${activo ? "text-slate-700" : ""}`}
      >
        {children}
        <Icono size={12} aria-hidden="true" className={activo ? "" : "opacity-50"} />
      </button>
    </th>
  );
}

export default function TablaVehiculos({ vehiculos, orden, onOrdenar, onAbrir }) {
  const props = { orden, onOrdenar };
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">
          Vehículos del catálogo. Pulsa el título de una columna para ordenar.
        </caption>
        <thead>
          <tr className="bg-slate-50 text-slate-500 text-[11px] text-left">
            <Encabezado campo="vehiculo" {...props}>Vehículo</Encabezado>
            <Encabezado campo="marca" {...props} className="hidden md:table-cell">Marca / año</Encabezado>
            <Encabezado campo="placas" {...props} className="hidden md:table-cell">Placas</Encabezado>
            <Encabezado campo="area" {...props} className="hidden lg:table-cell">Área</Encabezado>
            <Encabezado campo="estado" {...props} className="hidden md:table-cell">Estado</Encabezado>
            <Encabezado campo="servicios" {...props} className="hidden sm:table-cell text-right">Servicios</Encabezado>
            <th scope="col" className="w-10 px-2"><span className="sr-only">Abrir</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {vehiculos.map((v) => (
            <tr
              key={v.id}
              onClick={() => onAbrir(v)}
              className="group cursor-pointer hover:bg-slate-50 transition"
            >
              <td className="px-4 py-3 max-w-0 w-full md:w-auto md:max-w-[18rem]">
                {/* El botón da el acceso con teclado; la fila entera también se puede pulsar */}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onAbrir(v); }}
                  className="block w-full text-left rounded"
                >
                  <span className="block font-semibold text-slate-800 truncate group-hover:text-institucional transition">
                    {nombreVehiculo(v)}
                  </span>
                  <span className="block text-xs text-slate-500 font-mono truncate">{v.noInventario}</span>
                </button>
                {/* En celular: lo que ocultan las columnas */}
                <p className="md:hidden mt-1 text-xs text-slate-500 truncate">
                  {[v.marca, v.modelo, v.placas, v.area].filter(Boolean).join(" · ")}
                </p>
                <p className="md:hidden mt-1"><Estado estado={v.estado} /></p>
              </td>
              <td className="hidden md:table-cell px-4 py-3 text-slate-700 whitespace-nowrap">
                {v.marca || "—"}
                {v.modelo && <span className="text-slate-500"> · {v.modelo}</span>}
              </td>
              <td className="hidden md:table-cell px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                {v.placas || <span className="text-slate-400 font-sans">S/P</span>}
              </td>
              <td className="hidden lg:table-cell px-4 py-3 text-slate-600 text-xs">{v.area || "—"}</td>
              <td className="hidden md:table-cell px-4 py-3"><Estado estado={v.estado} /></td>
              <td className="hidden sm:table-cell px-4 py-3 text-right tabular-nums text-slate-700">
                {v.servicios || 0}
              </td>
              <td className="px-2 py-3 text-slate-400 group-hover:text-institucional" aria-hidden="true">
                <ChevronRight size={16} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
