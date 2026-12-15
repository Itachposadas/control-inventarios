// src/pages/reportes/Reportes.jsx
// Reportes del admin: gasto y servicios del taller, con descarga en PDF.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Cifras, Cifra } from "../../components/dashboard/Cifras";
import BarrasPorMes from "../../components/reportes/BarrasPorMes";
import { inputClass, Boton, BotonVer, Alerta } from "../../components/ui";
import { reportesApi } from "../../api/reportes";
import { vehiculosApi } from "../../api/vehiculos";
import { dashboardApi } from "../../api/dashboard";
import { ADMIN_MENU, ADMIN_SECONDARY_MENU } from "../../config/menus";
import { TIPO_LABEL } from "../../config/solicitudes";
import { PERIODOS, rangoDePeriodo, etiquetasMeses, moneda, fechaCorta } from "../../config/reportes";
import {
  FileDown, Loader2, AlertTriangle, BarChart3, FileSpreadsheet,
} from "lucide-react";

export default function Reportes() {
  const [periodo, setPeriodo] = useState("mes");
  const [rango, setRango] = useState(() => rangoDePeriodo("mes"));
  const [area, setArea] = useState("");
  const [areas, setAreas] = useState([]);

  const [reporte, setReporte] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [generando, setGenerando] = useState(null); // "pdf" | "excel" | null


  useEffect(() => {
    vehiculosApi.areas().then(setAreas).catch(() => {});
  }, []);

  useEffect(() => {
    if (!rango.desde || !rango.hasta) return;
    let cancel = false;
    setLoading(true);
    setError("");
    reportesApi
      .obtener({ ...rango, area })
      .then((r) => !cancel && setReporte(r))
      .catch((e) => !cancel && setError(e.message || "No se pudo generar el reporte"))
      .finally(() => !cancel && setLoading(false));
    return () => { cancel = true; };
  }, [rango, area]);

  const cambiarPeriodo = (valor) => {
    setPeriodo(valor);
    if (valor !== "personalizado") setRango(rangoDePeriodo(valor));
  };

  const handlePdf = async () => {
    setGenerando("pdf");
    try {
      // jsPDF es pesado: se descarga solo cuando se pide el PDF
      const { descargarReportePdf } = await import("../../utils/reportePdf");
      await descargarReportePdf(reporte);
    } catch (e) {
      console.error(e);
      setError("No se pudo generar el PDF");
    } finally {
      setGenerando(null);
    }
  };

  // El Excel lo arma el backend con los mismos datos del reporte
  const handleExcel = async () => {
    setGenerando("excel");
    try {
      const { desde, hasta, area: areaReporte } = reporte.periodo;
      const archivo = await reportesApi.excel({ desde, hasta, area: areaReporte || "" });
      const url = URL.createObjectURL(archivo);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `reporte-mantenimiento_${desde}_${hasta}${areaReporte ? `_${areaReporte.replace(/\s+/g, "-")}` : ""}.xlsx`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e.message || "No se pudo generar el Excel");
    } finally {
      setGenerando(null);
    }
  };

  const res = reporte?.resumen;
  const vacio = res && res.servicios === 0;
  const meses = reporte?.por_mes || [];

  return (
    <DashboardLayout
      menu={ADMIN_MENU}
      secondaryMenu={ADMIN_SECONDARY_MENU}
      title="Reportes"
      subtitle="Gasto y servicios del taller"
    >
      {/* ─── Filtros ─── */}
      <div data-tour="filtros" className="tarjeta p-4 mb-5">
        <div className="flex flex-col lg:flex-row lg:items-end gap-3">
          <Filtro label="Periodo">
            <select value={periodo} onChange={(e) => cambiarPeriodo(e.target.value)} className={`${inputClass} lg:w-48`}>
              {PERIODOS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </Filtro>

          {periodo === "personalizado" && (
            <>
              <Filtro label="Desde">
                <input
                  type="date"
                  value={rango.desde}
                  max={rango.hasta}
                  onChange={(e) => setRango((r) => ({ ...r, desde: e.target.value }))}
                  className={`${inputClass} lg:w-44`}
                />
              </Filtro>
              <Filtro label="Hasta">
                <input
                  type="date"
                  value={rango.hasta}
                  min={rango.desde}
                  onChange={(e) => setRango((r) => ({ ...r, hasta: e.target.value }))}
                  className={`${inputClass} lg:w-44`}
                />
              </Filtro>
            </>
          )}

          <Filtro label="Área">
            <select value={area} onChange={(e) => setArea(e.target.value)} className={`${inputClass} lg:w-56`}>
              <option value="">Todas las áreas</option>
              {areas.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </Filtro>

          <div data-tour="descargar" className="lg:ml-auto flex flex-col sm:flex-row gap-2">
            <Boton
              variante="contorno"
              onClick={handleExcel}
              disabled={!reporte || loading || !!generando}
              icono={generando === "excel" ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
              className="w-full lg:w-auto"
            >
              {generando === "excel" ? "Generando Excel..." : "Descargar Excel"}
            </Boton>
            <BotonVer
              generar={async (ventana) => {
                const { descargarReportePdf } = await import("../../utils/reportePdf");
                await descargarReportePdf(reporte, ventana);
              }}
              texto="Ver PDF"
              tamano="md"
              disabled={!reporte || loading || !!generando}
              className="w-full lg:w-auto"
              title="Abre el reporte en PDF en otra pestaña, sin descargarlo"
            />
            <Boton
              onClick={handlePdf}
              disabled={!reporte || loading || !!generando}
              icono={generando === "pdf" ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
              className="w-full lg:w-auto"
            >
              {generando === "pdf" ? "Generando PDF..." : "Descargar PDF"}
            </Boton>
          </div>
        </div>
        {reporte && (
          <p className="mt-3 text-xs text-slate-500">
            Servicios que ingresaron al taller del {fechaCorta(reporte.periodo.desde)} al {fechaCorta(reporte.periodo.hasta)}
            {reporte.periodo.area ? ` · Área: ${reporte.periodo.area}` : ""}
          </p>
        )}
      </div>

      {error && (
        <Alerta className="mb-4">{error}</Alerta>
      )}

      {loading && !reporte ? (
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 size={28} className="animate-spin" />
          <span className="ml-3 text-sm">Generando reporte...</span>
        </div>
      ) : reporte && (
        <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {/* ─── Resumen ─── */}
          <Cifras etiqueta="Resumen del periodo">
            <Cifra
              etiqueta="Servicios ingresados"
              valor={res.servicios}
              detalle={`${res.terminados} ${res.terminados === 1 ? "terminado" : "terminados"}`}
            />
            <Cifra
              etiqueta="Gasto total"
              valor={moneda(res.gasto_total, 0)}
              detalle={`Promedio ${moneda(res.gasto_promedio, 0)} por servicio`}
            />
            <Cifra
              etiqueta="Tiempo promedio en taller"
              valor={res.dias_promedio_taller == null ? "—" : `${res.dias_promedio_taller} días`}
              detalle="Del ingreso a que se completa"
            />
            <Cifra
              etiqueta="Siguen en taller"
              valor={res.en_taller}
              detalle={res.en_taller ? "Sin completar" : "Todos se completaron"}
            />
          </Cifras>

          {res.sin_costo > 0 && (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-900 text-sm px-4 py-3 rounded-xl">
              <AlertTriangle size={18} className="shrink-0" />
              {res.sin_costo} {res.sin_costo === 1 ? "servicio terminado no tiene" : "servicios terminados no tienen"} costo
              capturado; el gasto total puede estar incompleto.
            </div>
          )}

          {vacio ? (
            <div className="tarjeta p-12 text-center">
              <BarChart3 size={44} className="mx-auto text-slate-300" />
              <p className="mt-4 text-sm font-medium text-slate-700">No hay servicios en este periodo</p>
              <p className="mt-1 text-xs text-slate-500">Prueba con otro periodo o área.</p>
            </div>
          ) : (
            <>
              {/* ─── Gráficas ─── */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <Tarjeta titulo="Gasto por mes" subtitulo="Suma del costo de los servicios">
                  <div className="h-64">
                    {res.gasto_total === 0 ? (
                      <p className="h-full flex items-center justify-center text-center text-sm text-slate-500">
                        Los servicios del periodo todavía no tienen costo capturado.
                      </p>
                    ) : (
                    <BarrasPorMes
                      labels={etiquetasMeses(meses.map((m) => m.mes))}
                      values={meses.map((m) => m.gasto)}
                      formato={(v) => moneda(v, 0)}
                    />
                    )}
                  </div>
                </Tarjeta>
                <Tarjeta titulo="Servicios ingresados por mes" subtitulo="Entradas al taller">
                  <div className="h-64">
                    <BarrasPorMes
                      labels={etiquetasMeses(meses.map((m) => m.mes))}
                      values={meses.map((m) => m.servicios)}
                    />
                  </div>
                </Tarjeta>
              </div>

              {/* ─── Desgloses ─── */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <Tarjeta titulo="Gasto por área">
                  <TablaProporcion
                    filas={reporte.por_area.map((a) => ({ clave: a.area, nombre: a.area, servicios: a.servicios, gasto: a.gasto }))}
                    columna="Área"
                  />
                </Tarjeta>
                <Tarjeta titulo="Gasto por tipo de servicio">
                  <TablaProporcion
                    filas={reporte.por_tipo.map((t) => ({ clave: t.tipo, nombre: TIPO_LABEL[t.tipo] || t.tipo, servicios: t.servicios, gasto: t.gasto }))}
                    columna="Tipo"
                  />
                </Tarjeta>
              </div>

              <Tarjeta
                titulo="Solicitudes de las áreas"
                subtitulo="Qué pasó con lo que enviaron en el periodo. Vencidas: la unidad no llegó al taller a tiempo."
              >
                <TablaSolicitudes filas={reporte.solicitudes_por_area || []} />
              </Tarjeta>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <Tarjeta titulo="Vehículos con mayor gasto" subtitulo="Los 10 que más han costado en el periodo">
                  <TablaVehiculos filas={reporte.top_costo} />
                </Tarjeta>
                <Tarjeta titulo="Vehículos que más ingresan al taller" subtitulo="Los 10 con más servicios en el periodo">
                  <TablaVehiculos filas={reporte.top_ingresos} />
                </Tarjeta>
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── Inventario (no depende del periodo ni del área elegidos) ─── */}
      <InventarioParque />
    </DashboardLayout>
  );
}

/* ───── Sub-componentes ───── */

// Cumplimiento por área: de las solicitudes resueltas (atendidas o vencidas), cuántas sí llevaron la unidad
function TablaSolicitudes({ filas }) {
  if (!filas.length) return <p className="text-sm text-slate-500">Ninguna área envió solicitudes en el periodo.</p>;
  const num = "px-3 py-2 text-right tabular-nums";
  return (
    <div className="overflow-x-auto -mx-5">
      <table className="w-full text-sm min-w-[640px]">
        <thead>
          <tr className="text-xs text-slate-500 border-b border-slate-200">
            <th className="px-5 py-2 text-left font-medium">Área</th>
            <th className="px-3 py-2 text-right font-medium">Enviadas</th>
            <th className="px-3 py-2 text-right font-medium">Atendidas</th>
            <th className="px-3 py-2 text-right font-medium">Vencidas</th>
            <th className="px-3 py-2 text-right font-medium">Descartadas</th>
            <th className="px-3 py-2 text-right font-medium">Pendientes</th>
            <th className="px-5 py-2 text-right font-medium">Cumplimiento</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {filas.map((x) => (
            <tr key={x.area}>
              <td className="px-5 py-2 font-medium text-slate-800">{x.area}</td>
              <td className={num}>{x.enviadas}</td>
              <td className={num}>{x.atendidas}</td>
              <td className={`${num} ${x.vencidas ? "font-semibold text-red-700" : ""}`}>{x.vencidas}</td>
              <td className={num}>{x.descartadas}</td>
              <td className={num}>{x.pendientes}</td>
              <td className="px-5 py-2 text-right tabular-nums font-medium">
                {x.cumplimiento == null ? "—" : `${Math.round(x.cumplimiento * 100)} %`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Filtro({ label, children }) {
  // La etiqueta envuelve el control: queda ligada sin necesidad de id
  return (
    <label className="block">
      <span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>
      {children}
    </label>
  );
}

function Tarjeta({ titulo, subtitulo, children }) {
  return (
    <section className="tarjeta">
      <div className="px-5 py-4 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
        {subtitulo && <p className="text-xs text-slate-500 mt-0.5">{subtitulo}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

// Composición del parque vehicular: cuántas unidades hay por año de modelo y
// por área. Antes estaba en el panel de control; aquí se consulta cuando hace falta.
function InventarioParque() {
  const [datos, setDatos] = useState(null);

  useEffect(() => {
    dashboardApi.stats().then(setDatos).catch(() => setDatos(null));
  }, []);

  if (!datos) return null;
  const total = datos.kpis?.total_vehiculos || 0;
  const areas = datos.vehiculos_por_area || [];
  const max = Math.max(...areas.map((a) => a.total), 0);
  const MOSTRAR = 10;

  return (
    <section data-tour="inventario" className="mt-10">
      <h2 className="text-base font-semibold text-slate-900">Inventario del parque vehicular</h2>
      <p className="mt-0.5 mb-4 text-sm text-slate-600">
        {total} vehículos registrados. Esta sección no depende del periodo ni del área elegidos arriba.
      </p>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Tarjeta
          titulo="Vehículos por año de modelo"
          subtitulo={datos.sin_anio
            ? `${datos.sin_anio} ${datos.sin_anio === 1 ? "vehículo no tiene" : "vehículos no tienen"} año registrado y no aparecen en la gráfica`
            : "Año que indica el modelo de cada unidad"}
        >
          <div className="h-64">
            <BarrasPorMes
              labels={datos.por_anio.map((a) => a.anio)}
              values={datos.por_anio.map((a) => a.total)}
            />
          </div>
        </Tarjeta>
        <Tarjeta
          titulo="Vehículos por área"
          subtitulo={areas.length > MOSTRAR ? `Las ${MOSTRAR} áreas con más unidades de ${areas.length}` : undefined}
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500">
                <th className="text-left font-semibold pb-2">Área</th>
                <th className="text-right font-semibold pb-2 w-44">Vehículos</th>
              </tr>
            </thead>
            <tbody>
              {areas.slice(0, MOSTRAR).map((a) => (
                <tr key={a.area}>
                  <td className="py-2 pr-3 text-slate-800">{a.area}</td>
                  <td className="py-2 pl-3">
                    <div className="text-right font-semibold text-slate-800 tabular-nums">{a.total}</div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-institucional" style={{ width: max ? `${(a.total / max) * 100}%` : 0 }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>
      </div>
    </section>
  );
}

// Tabla con barra de proporción del gasto (magnitud, un solo color)
function TablaProporcion({ filas, columna }) {
  if (!filas.length) return <p className="text-sm text-slate-500 py-4 text-center">Sin datos</p>;
  const max = Math.max(...filas.map((f) => f.gasto), 0);
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-xs text-slate-500">
          <th className="text-left font-semibold pb-2">{columna}</th>
          <th className="text-right font-semibold pb-2 w-20">Servicios</th>
          <th className="text-right font-semibold pb-2 w-44">Gasto</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((f) => (
          <tr key={f.clave}>
            <td className="py-2 pr-3 text-slate-800">{f.nombre}</td>
            <td className="py-2 text-right text-slate-600 tabular-nums">{f.servicios}</td>
            <td className="py-2 pl-3">
              <div className="text-right font-semibold text-slate-800 tabular-nums">{moneda(f.gasto)}</div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-institucional origin-left animate-grow-x"
                  style={{ width: max ? `${(f.gasto / max) * 100}%` : 0 }}
                />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TablaVehiculos({ filas }) {
  if (!filas.length) return <p className="text-sm text-slate-500 py-4 text-center">Sin datos</p>;
  return (
    <div className="overflow-x-auto -mx-5">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-slate-500 border-b border-slate-100">
            <th className="hidden sm:table-cell text-left font-semibold px-5 py-2 w-8">#</th>
            <th className="text-left font-semibold pl-5 sm:pl-2 pr-2 py-2">Vehículo</th>
            <th className="text-right font-semibold px-2 py-2">
              <span className="sm:hidden" aria-hidden>Serv.</span>
              <span className="hidden sm:inline">Servicios</span>
            </th>
            <th className="text-right font-semibold px-5 py-2">Gasto</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas.map((v, i) => (
            <tr key={v.vehiculo_id} className="hover:bg-slate-50 transition">
              <td className="hidden sm:table-cell px-5 py-2.5 text-xs text-slate-500 tabular-nums">{i + 1}</td>
              <td className="pl-5 sm:pl-2 pr-2 py-2.5 min-w-0">
                <Link to={`/admin/vehiculos/${v.vehiculo_id}`} className="font-medium text-slate-800 hover:text-institucional">
                  {v.nombre}
                </Link>
                <p className="text-xs text-slate-500">
                  <span className="whitespace-nowrap">{v.no_inventario}</span>
                  {v.area && <span className="block sm:inline"><span className="hidden sm:inline"> · </span>{v.area}</span>}
                </p>
              </td>
              <td className="px-2 py-2.5 text-right text-slate-600 tabular-nums">{v.servicios}</td>
              <td className="px-5 py-2.5 text-right font-semibold text-slate-800 tabular-nums whitespace-nowrap">{moneda(v.gasto)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
