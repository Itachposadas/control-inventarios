// src/components/historial/ExpedienteAmpliado.jsx
// Vista ampliada del expediente de una unidad (Historial de servicios → "Ampliar").
// Ocupa todo el ancho y deja filtrar los servicios por año, estado y texto, y
// verlos como tabla (cada renglón se despliega con su detalle y sus formatos) o
// como línea de tiempo agrupada por año, con subtotales de cada año.
import { Fragment, useMemo, useState } from "react";
import ExpedienteServicios, { TarjetaServicio } from "../vehiculos/ExpedienteServicios";
import { EstadoBadge } from "../solicitudes/Badges";
import { inputClass } from "../ui";
import { formatFecha, formatMoneda } from "../../config/solicitudes";
import { aFecha, normalizar } from "../../utils/formato";
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, List, Search, Table2, Wrench } from "lucide-react";

const ESTADOS = [
  { valor: "", label: "Todos" },
  { valor: "entregados", label: "Entregados" },
  { valor: "taller", label: "En taller" },
];

const anioDe = (s) => (s.fecha_recepcion ? aFecha(s.fecha_recepcion).getFullYear() : null);

// Texto en el que se busca: folio, diagnóstico, trabajo, refacciones y quién lo pidió
const textoDe = (s) =>
  normalizar([
    s.folio, s.fallas, s.trabajo_realizado, s.solicitud?.solicitante, s.area,
    ...(s.refacciones || []).map((r) => r.concepto),
    ...(s.material_almacen || []).map((m) => m.nombre),
  ].filter(Boolean).join(" "));

function subtotal(lista) {
  const dias = lista.reduce((t, s) => t + (s.dias_taller || 0), 0);
  const conCosto = lista.filter((s) => s.costo != null);
  return {
    servicios: lista.length,
    dias,
    gasto: conCosto.length ? conCosto.reduce((t, s) => t + Number(s.costo), 0) : null,
  };
}

function TextoSubtotal({ anio, lista }) {
  const t = subtotal(lista);
  return (
    <>
      <span className="font-semibold text-slate-800">{anio ?? "Sin fecha"}</span>
      <span className="text-slate-500">
        {" · "}{t.servicios} {t.servicios === 1 ? "servicio" : "servicios"}
        {" · "}{t.dias} {t.dias === 1 ? "día" : "días"} en taller
        {t.gasto != null && <> · <span className="font-semibold text-slate-700">{formatMoneda(t.gasto)}</span></>}
      </span>
    </>
  );
}

export default function ExpedienteAmpliado({ servicios, onAbrir }) {
  const [anio, setAnio] = useState("");
  const [estado, setEstado] = useState("");
  const [q, setQ] = useState("");
  const [vista, setVista] = useState("tabla");
  const [abiertos, setAbiertos] = useState(() => new Set());

  const conCosto = servicios.some((s) => s.costo != null);

  // Años con servicios, del más reciente al más antiguo, con cuántos hay en cada uno
  const anios = useMemo(() => {
    const cuenta = new Map();
    servicios.forEach((s) => cuenta.set(anioDe(s), (cuenta.get(anioDe(s)) || 0) + 1));
    return [...cuenta.entries()].sort((a, b) => (b[0] ?? 0) - (a[0] ?? 0));
  }, [servicios]);

  const filtrados = useMemo(() => {
    const buscar = normalizar(q.trim());
    return servicios.filter((s) =>
      (!anio || String(anioDe(s)) === anio)
      && (!estado || (estado === "entregados" ? s.estado === "entregada" : s.estado !== "entregada"))
      && (!buscar || textoDe(s).includes(buscar)));
  }, [servicios, anio, estado, q]);

  // Los servicios filtrados agrupados por año (vienen del más reciente al más antiguo)
  const grupos = useMemo(() => {
    const g = new Map();
    filtrados.forEach((s) => {
      const a = anioDe(s);
      if (!g.has(a)) g.set(a, []);
      g.get(a).push(s);
    });
    return [...g.entries()];
  }, [filtrados]);

  const alternar = (id) =>
    setAbiertos((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  const todosAbiertos = filtrados.length > 0 && filtrados.every((s) => abiertos.has(s.id));
  const hayFiltro = anio || estado || q.trim();

  const chip = (activo) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition
     ${activo ? "bg-institucional text-white border-institucional" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`;

  return (
    <section data-tour="ampliado" className="tarjeta">
      {/* ─── Filtros ─── */}
      <div className="p-4 border-b border-slate-100 space-y-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por año">
          <button type="button" onClick={() => setAnio("")} aria-pressed={!anio} className={chip(!anio)}>
            Todos los años <span className="opacity-75">{servicios.length}</span>
          </button>
          {anios.map(([a, n]) => (
            <button key={a ?? "sin"} type="button" onClick={() => setAnio(String(a))} aria-pressed={anio === String(a)}
              className={chip(anio === String(a))}>
              {a ?? "Sin fecha"} <span className="opacity-75">{n}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar en los servicios: folio, diagnóstico, refacciones…"
              aria-label="Buscar en los servicios"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado del servicio" className={`${inputClass} md:w-44`}>
            {ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{e.label}</option>)}
          </select>
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 self-start" role="group" aria-label="Forma de ver los servicios">
            {[["tabla", "Tabla", <Table2 key="t" size={15} />], ["linea", "Línea de tiempo", <List key="l" size={15} />]].map(([v, texto, icono]) => (
              <button key={v} type="button" onClick={() => setVista(v)} aria-pressed={vista === v}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition
                  ${vista === v ? "bg-white text-institucional shadow-sm" : "text-slate-600 hover:text-slate-800"}`}>
                {icono}{texto}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p aria-live="polite">
            {hayFiltro ? `Mostrando ${filtrados.length} de ${servicios.length} servicios` : `${servicios.length} servicios`}
            {hayFiltro && (
              <button type="button" onClick={() => { setAnio(""); setEstado(""); setQ(""); }}
                className="ml-2 font-semibold text-institucional hover:underline">
                Quitar filtros
              </button>
            )}
          </p>
          {vista === "tabla" && filtrados.length > 0 && (
            <button
              type="button"
              onClick={() => setAbiertos(todosAbiertos ? new Set() : new Set(filtrados.map((s) => s.id)))}
              className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-800"
            >
              {todosAbiertos ? <ChevronsDownUp size={14} /> : <ChevronsUpDown size={14} />}
              {todosAbiertos ? "Contraer todos" : "Desplegar todos"}
            </button>
          )}
        </div>
      </div>

      {/* ─── Servicios ─── */}
      {filtrados.length === 0 ? (
        <div className="py-12 text-center">
          <Wrench size={30} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm text-slate-500">
            {servicios.length ? "Ningún servicio coincide con los filtros." : "Esta unidad todavía no tiene servicios."}
          </p>
        </div>
      ) : vista === "linea" ? (
        <div className="p-5 space-y-6">
          {grupos.map(([a, lista]) => (
            <div key={a ?? "sin"}>
              <h3 className="mb-3 text-sm"><TextoSubtotal anio={a} lista={lista} /></h3>
              <ExpedienteServicios servicios={lista} onAbrir={onAbrir} />
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-slate-100">
                <th className="w-10 px-3 py-2.5"><span className="sr-only">Desplegar</span></th>
                <th className="text-left font-medium px-3 py-2.5">Folio</th>
                <th className="text-left font-medium px-3 py-2.5">Recibido</th>
                <th className="hidden md:table-cell text-left font-medium px-3 py-2.5">Entregado</th>
                <th className="hidden sm:table-cell text-right font-medium px-3 py-2.5">Días</th>
                <th className="hidden lg:table-cell text-left font-medium px-3 py-2.5">Diagnóstico</th>
                {conCosto && <th className="text-right font-medium px-3 py-2.5">Costo</th>}
                <th className="text-left font-medium px-3 py-2.5">Estado</th>
              </tr>
            </thead>
            <tbody>
              {grupos.map(([a, lista]) => (
                <Fragment key={a ?? "sin"}>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <td colSpan={conCosto ? 8 : 7} className="px-4 py-2 text-xs">
                      <TextoSubtotal anio={a} lista={lista} />
                    </td>
                  </tr>
                  {lista.map((s) => {
                    const abierto = abiertos.has(s.id);
                    return (
                      <Fragment key={s.id}>
                        <tr
                          onClick={() => alternar(s.id)}
                          className={`border-b border-slate-100 cursor-pointer transition ${abierto ? "bg-institucional/[0.04]" : "hover:bg-slate-50"}`}
                        >
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); alternar(s.id); }}
                              aria-expanded={abierto}
                              aria-label={`${abierto ? "Contraer" : "Desplegar"} el servicio ${s.folio}`}
                              className="tactil rounded-md text-slate-500 hover:text-institucional"
                            >
                              {abierto ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs font-semibold text-institucional whitespace-nowrap">{s.folio}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap text-slate-700">{formatFecha(s.fecha_recepcion)}</td>
                          <td className="hidden md:table-cell px-3 py-2.5 whitespace-nowrap text-slate-700">
                            {s.fecha_entrega ? formatFecha(s.fecha_entrega) : <span className="text-amber-900">En taller</span>}
                          </td>
                          <td className="hidden sm:table-cell px-3 py-2.5 text-right text-slate-700">{s.dias_taller ?? "—"}</td>
                          <td className="hidden lg:table-cell px-3 py-2.5 text-slate-600 max-w-xs">
                            <span className="line-clamp-1">{s.fallas || "—"}</span>
                          </td>
                          {conCosto && (
                            <td className="px-3 py-2.5 text-right font-semibold text-slate-800 whitespace-nowrap">
                              {s.costo != null ? formatMoneda(s.costo) : "—"}
                            </td>
                          )}
                          <td className="px-3 py-2.5"><EstadoBadge estado={s.estado} modalidad={s.modalidad} /></td>
                        </tr>
                        {abierto && (
                          <tr className="border-b border-slate-100 bg-institucional/[0.02]">
                            <td colSpan={conCosto ? 8 : 7} className="px-4 sm:px-6 py-4">
                              <TarjetaServicio s={s} onAbrir={onAbrir} sinEncabezado />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
