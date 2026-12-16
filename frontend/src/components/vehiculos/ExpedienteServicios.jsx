// src/components/vehiculos/ExpedienteServicios.jsx
// Expediente de mantenimiento de una unidad: resumen y línea de tiempo de sus
// servicios con sus formatos (solicitud, diagnóstico, ingreso, orden de compra y entrega) en PDF.
// El gasto y los costos solo se muestran si vienen (el backend solo los manda al admin).
import { useState } from "react";
import { EstadoBadge } from "../solicitudes/Badges";
import { Boton } from "../ui";
import { peticionesApi } from "../../api/peticiones";
import { ordenesCompraApi } from "../../api/ordenesCompra";
import { solicitudesApi } from "../../api/solicitudes";
import {
  descargarSolicitudPdf, descargarDiagnosticoPdf, descargarIngresoPdf, descargarOrdenCompraPdf, descargarEntregaPdf,
} from "../../utils/pdfs";
import { cantidadTexto } from "../../api/almacen";
import { formatFecha, formatMoneda } from "../../config/solicitudes";
import {
  Wrench, CheckCircle2, Clock, DollarSign, Timer, FileDown, ExternalLink, Loader2, Eye, Building2, UserRound,
} from "lucide-react";
import Dato from "../ui/Dato";

export function ResumenExpediente({ resumen }) {
  const tarjetas = [
    { label: "Servicios", value: resumen.servicios, icon: <Wrench size={18} />, color: "text-institucional", bg: "bg-institucional/10" },
    { label: "Entregados", value: resumen.entregados, icon: <CheckCircle2 size={18} />, color: "text-emerald-700", bg: "bg-emerald-100" },
    { label: "En taller", value: resumen.en_taller, icon: <Clock size={18} />, color: "text-amber-900", bg: "bg-amber-100" },
    {
      label: "Días promedio en taller",
      value: resumen.dias_promedio ?? "—",
      icon: <Timer size={18} />,
      color: "text-blue-700",
      bg: "bg-blue-100",
    },
  ];
  // Solo el admin recibe el gasto
  if (resumen.gasto_total != null) {
    tarjetas.push({
      label: "Gasto total", value: formatMoneda(resumen.gasto_total), icon: <DollarSign size={18} />,
      color: "text-purple-700", bg: "bg-purple-100",
    });
  }
  return (
    <div className={`grid grid-cols-2 gap-3 ${tarjetas.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
      {tarjetas.map((c) => (
        <div key={c.label} className="tarjeta p-4">
          <div className={`w-9 h-9 rounded-lg ${c.bg} ${c.color} flex items-center justify-center`}>{c.icon}</div>
          <p className="mt-3 text-xl font-semibold text-slate-800 leading-none">{c.value}</p>
          <p className="mt-1 text-xs text-slate-500">{c.label}</p>
        </div>
      ))}
    </div>
  );
}

export default function ExpedienteServicios({ servicios, onAbrir }) {
  if (!servicios.length) {
    return (
      <div className="py-10 text-center">
        <Wrench size={32} className="mx-auto text-slate-300" />
        <p className="mt-3 text-sm text-slate-500">Esta unidad todavía no tiene servicios.</p>
      </div>
    );
  }
  return (
    <ol className="relative space-y-5">
      <span aria-hidden className="absolute left-[15px] top-2 bottom-2 w-px bg-slate-200" />
      {servicios.map((s) => (
        <Servicio key={s.id} s={s} onAbrir={onAbrir} />
      ))}
    </ol>
  );
}

function Servicio({ s, onAbrir }) {
  const entregado = s.estado === "entregada";
  return (
    <li className="relative pl-11">
      <span
        className={`absolute left-0 top-1 w-8 h-8 rounded-full flex items-center justify-center ring-4 ring-white
          ${entregado ? "bg-emerald-600 text-white" : "bg-amber-100 text-amber-900"}`}
      >
        {entregado ? <CheckCircle2 size={16} /> : <Clock size={16} />}
      </span>
      <TarjetaServicio s={s} onAbrir={onAbrir} />
    </li>
  );
}

/** Detalle de un servicio con sus formatos. También lo usa la vista ampliada al desplegar un renglón. */
export function TarjetaServicio({ s, onAbrir, sinEncabezado = false }) {
  const [descargando, setDescargando] = useState(null);
  const entregado = s.estado === "entregada";
  const directo = s.modalidad === "directa";

  // Cada formato se pide al momento con sus datos completos.
  // "Ver" lo abre en otra pestaña (sin descargar); el otro botón lo descarga.
  // La pestaña se abre en el clic para que el navegador no la bloquee.
  const generar = async (cual, ver) => {
    const ventana = ver ? window.open("", "_blank") : null;
    setDescargando(`${cual}:${ver ? "ver" : "pdf"}`);
    try {
      const destino = ventana || undefined;
      if (cual === "solicitud") await descargarSolicitudPdf(await peticionesApi.obtener(s.solicitud.id), destino);
      if (cual === "diagnostico") await descargarDiagnosticoPdf(await solicitudesApi.obtener(s.id), destino);
      if (cual === "ingreso") await descargarIngresoPdf(await solicitudesApi.obtener(s.id), destino);
      if (cual === "orden") await descargarOrdenCompraPdf(await ordenesCompraApi.obtener(s.orden_compra.id), destino);
      if (cual === "entrega") await descargarEntregaPdf(await solicitudesApi.obtener(s.id), destino);
    } catch {
      ventana?.close(); // si falla, el botón vuelve a quedar disponible
    } finally {
      setDescargando(null);
    }
  };

  // Un formato: "Ver <nombre>" y, pegado, el botón de descarga
  const boton = (cual, texto) => {
    const girando = (modo) => descargando === `${cual}:${modo}`;
    return (
      <span className="inline-flex rounded-lg border border-institucional/30 overflow-hidden">
        <button
          type="button"
          onClick={() => generar(cual, true)}
          disabled={!!descargando}
          title={`Abre ${texto.toLowerCase()} en otra pestaña`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-institucional
                     hover:bg-institucional/5 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {girando("ver") ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} aria-hidden />}
          <span>
            <span className="sr-only">Ver </span>
            {texto}
          </span>
        </button>
        <button
          type="button"
          onClick={() => generar(cual, false)}
          disabled={!!descargando}
          aria-label={`Descargar ${texto.toLowerCase()} en PDF`}
          title="Descargar PDF"
          className="tactil px-2 border-l border-institucional/30 text-institucional
                     hover:bg-institucional/5 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {girando("pdf") ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} aria-hidden />}
        </button>
      </span>
    );
  };

  return (
    <div className={sinEncabezado ? "" : "rounded-2xl border border-slate-200 bg-white p-4"}>
      {!sinEncabezado && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-institucional">{s.folio}</span>
            <EstadoBadge estado={s.estado} modalidad={s.modalidad} />
            {s.modalidad === "directa" && <span className="text-xs font-semibold text-slate-600">Registro directo</span>}
          </div>
          {s.costo != null && <span className="text-sm font-semibold text-slate-800">{formatMoneda(s.costo)}</span>}
        </div>
      )}

      <p className={`${sinEncabezado ? "" : "mt-1 "}text-xs text-slate-500`}>
        Recibido {formatFecha(s.fecha_recepcion)}
        {s.fecha_entrega ? ` · Entregado ${formatFecha(s.fecha_entrega)}` : " · Sigue en el taller"}
        {s.dias_taller != null && ` · ${s.dias_taller} ${s.dias_taller === 1 ? "día" : "días"} en taller`}
      </p>
      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
        {s.area && <span className="inline-flex items-center gap-1"><Building2 size={12} /> {s.area}</span>}
        {s.solicitud?.solicitante && <span className="inline-flex items-center gap-1"><UserRound size={12} /> Solicitó: {s.solicitud.solicitante}</span>}
      </p>

      <dl className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        {directo && (
          <>
            <Dato etiqueta="Motivo de ingreso" valor={s.motivo_ingreso} largo />
            <Dato etiqueta="Descripción de la falla" valor={s.descripcion_falla} largo />
          </>
        )}
        <Dato etiqueta="Diagnóstico" valor={s.fallas} largo />
        <Dato largo etiqueta="Trabajo realizado" valor={s.trabajo_realizado} vacio={entregado ? "—" : "Aún no se entrega"} />
        {directo && s.observaciones && <Dato etiqueta="Observaciones" valor={s.observaciones} largo />}
      </dl>

      {s.refacciones.length > 0 && (
        <p className="mt-3 text-xs text-slate-600">
          <span className="font-semibold">Refacciones:</span>{" "}
          {s.refacciones.map((r) => `${Number(r.cantidad).toLocaleString("es-MX")} ${r.unidad_medida} ${r.concepto}`).join(" · ")}
        </p>
      )}
      {s.material_almacen?.length > 0 && (
        <p className="mt-1.5 text-xs text-slate-600">
          <span className="font-semibold">Del almacén:</span>{" "}
          {s.material_almacen.map((m) => `${cantidadTexto(m.cantidad)} ${m.unidad_medida} ${m.nombre}`).join(" · ")}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {s.solicitud && boton("solicitud", "Solicitud")}
        {/* El registro directo no tiene formatos: solo lo escrito */}
        {s.fallas && !directo && boton("diagnostico", "Diagnóstico")}
        {s.ingreso_at && boton("ingreso", "Ingreso a taller")}
        {s.orden_compra && boton("orden", "Orden de compra")}
        {entregado && !directo && boton("entrega", "Formato de entrega")}
        <Boton variante="fantasma" tamano="sm" onClick={() => onAbrir(s)} icono={<ExternalLink size={14} />} className="ml-auto">
          Ver servicio
        </Boton>
      </div>
    </div>
  );
}
