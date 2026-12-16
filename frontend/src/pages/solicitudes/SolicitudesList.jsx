// src/pages/solicitudes/SolicitudesList.jsx
// Solicitudes del mecánico:
//  - /mecanico/reparaciones  (las suyas)
//  - /mecanico/historial     (las que ya terminó)
// Paginada en el backend (25 por página): no se descarga todo el historial.
import { useState } from "react";
import { useDatos } from "../../hooks/useDatos";
import { useBusquedaDiferida } from "../../hooks/useDebounce";
import DashboardLayout from "../../layouts/DashboardLayout";
import SolicitudesTable from "../../components/solicitudes/SolicitudesTable";
import { inputClass, Alerta, Paginacion } from "../../components/ui";
import { solicitudesApi } from "../../api/solicitudes";
import { MECANICO_MENU, MECANICO_SECONDARY_MENU } from "../../config/menus";
import { ESTADOS } from "../../config/solicitudes";
import { prioridades } from "../../utils/catalogos";
import { Search } from "lucide-react";
import Esqueleto from "../../components/ui/Esqueleto";

const BASE = "/mecanico/reparaciones";
const FILTROS_INICIALES = { q: "", estado: "", prioridad: "" };

export default function SolicitudesList({
  titulo = "Solicitudes",
  subtitulo = "Ingresos a taller y su seguimiento",
  estadoFijo = "",   // ej. "cerradas" para el historial del mecánico
}) {

  const [filters, setFilters] = useState(FILTROS_INICIALES);
  const [pagina, setPagina] = useState(1);

  // El texto espera a que se deje de escribir; estado y prioridad van al instante.
  // Cada búsqueda tiene su clave y se actualiza sola con lo que hacen los demás.
  const consulta = useBusquedaDiferida(filters);
  const params = { ...consulta, estado: estadoFijo || consulta.estado, pagina };
  const { datos, cargando: loading, error } = useDatos(
    `servicios:${JSON.stringify(params)}`,
    () => solicitudesApi.listar(params),
    { mensajeError: "Error al cargar solicitudes" }
  );
  const items = datos?.items || [];

  // Cada búsqueda o filtro nuevo empieza en la página 1
  const set = (campo) => (e) => {
    setFilters((f) => ({ ...f, [campo]: e.target.value }));
    setPagina(1);
  };

  return (
    <DashboardLayout
      menu={MECANICO_MENU}
      secondaryMenu={MECANICO_SECONDARY_MENU}
      title={titulo}
      subtitle={subtitulo}
    >
      <div className="tarjeta p-4 mb-5">
        <div data-tour="filtros" className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={filters.q}
              onChange={set("q")}
              placeholder="Buscar por folio, placas, No. inventario, No. económico..."
              className={`${inputClass} pl-9`}
            />
          </div>

          {!estadoFijo && (
            <select value={filters.estado} onChange={set("estado")} aria-label="Filtrar por etapa" className={`${inputClass} lg:w-44`}>
              <option value="">Todos los estados</option>
              <option value="abiertas">Abiertas (sin entregar)</option>
              {ESTADOS.map((e) => (
                <option key={e.value} value={e.value}>{e.label}</option>
              ))}
            </select>
          )}

          <select value={filters.prioridad} onChange={set("prioridad")} aria-label="Filtrar por prioridad" className={`${inputClass} lg:w-40`}>
            <option value="">Toda prioridad</option>
            {prioridades().map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>

        </div>
      </div>

      {error && (
        <Alerta className="mb-4">{error}</Alerta>
      )}

      {loading ? (
        <Esqueleto tipo="tabla" etiqueta="Cargando solicitudes" />
      ) : (
        <>
          <SolicitudesTable
            items={items}
            basePath={BASE}
            mostrarMecanico={false}
            vacio={estadoFijo ? "Aún no tienes servicios terminados" : "No se encontraron solicitudes"}
          />
          {datos?.paginas > 1 && (
            <Paginacion
              className="mt-4"
              pagina={datos.pagina}
              paginas={datos.paginas}
              total={datos.total}
              porPagina={datos.por_pagina}
              onCambiar={(n) => {
                setPagina(n);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}
        </>
      )}
    </DashboardLayout>
  );
}
