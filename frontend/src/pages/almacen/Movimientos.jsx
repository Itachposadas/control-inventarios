// src/pages/almacen/Movimientos.jsx
// Pestaña Movimientos: entradas, salidas a servicio, devoluciones y ajustes.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAutoActualizar } from "../../hooks/useAutoActualizar";
import { inputClass, Alerta, Insignia, Paginacion } from "../../components/ui";
import { almacenApi, cantidadTexto } from "../../api/almacen";
import { formatFecha } from "../../config/solicitudes";
import { Package } from "lucide-react";
import Esqueleto from "../../components/ui/Esqueleto";

const TIPOS = {
  entrada: { label: "Entrada", tono: "verde" },
  salida: { label: "Salida a servicio", tono: "institucional" },
  devolucion: { label: "Devolución", tono: "azul" },
  ajuste: { label: "Ajuste", tono: "ambar" },
};

// ─────────────────────────── Movimientos ───────────────────────────

export default function Movimientos({ base }) {
  const [datos, setDatos] = useState(null);
  const [tipo, setTipo] = useState("");
  const [pagina, setPagina] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancel = false;
    almacenApi
      .movimientos({ tipo, pagina })
      .then((d) => !cancel && setDatos(d))
      .catch((e) => !cancel && setError(e.message || "No se pudieron cargar los movimientos"));
    return () => { cancel = true; };
  }, [tipo, pagina]);

  useAutoActualizar(() => almacenApi.movimientos({ tipo, pagina }).then(setDatos).catch(() => {}));

  return (
    <>
      <div className={`tarjeta p-4 mb-5 flex flex-col sm:flex-row sm:items-center gap-3`}>
        <select
          value={tipo}
          onChange={(e) => { setTipo(e.target.value); setPagina(1); }}
          aria-label="Tipo de movimiento"
          className={`${inputClass} sm:w-56`}
        >
          <option value="">Todos los movimientos</option>
          {Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
        </select>
        <p className="text-xs text-slate-500">
          Las salidas se registran desde cada servicio, en “Material del almacén”.
        </p>
      </div>

      {error && <Alerta className="mb-4">{error}</Alerta>}

      {!datos ? (
        <Esqueleto tipo="tabla" etiqueta="Cargando" />
      ) : datos.items.length === 0 ? (
        <div className={`tarjeta p-12 text-center`}>
          <Package size={44} className="mx-auto text-slate-300" />
          <p className="mt-4 text-sm font-medium text-slate-700">Todavía no hay movimientos</p>
        </div>
      ) : (
        <div className={`tarjeta overflow-hidden`}>
          <ul className="divide-y divide-slate-100">
            {datos.items.map((m) => {
              const t = TIPOS[m.tipo];
              return (
                <li key={m.id} className="px-4 sm:px-5 py-3 flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Insignia tono={t.tono}>{t.label}</Insignia>
                      <span className="text-sm font-semibold text-slate-800">{m.material.nombre}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatFecha(m.fecha, true)} · {m.registrado_por}
                      {m.solicitud && (
                        <> · <Link to={`${base}/${m.solicitud.id}`} className="font-mono text-institucional hover:underline">
                          {m.solicitud.folio}</Link> {m.solicitud.vehiculo}</>
                      )}
                    </p>
                    {m.nota && <p className="mt-1 text-sm text-slate-600">{m.nota}</p>}
                  </div>
                  <span className={`shrink-0 text-sm font-semibold tabular-nums ${m.efecto < 0 ? "text-red-700" : "text-emerald-700"}`}>
                    {m.efecto < 0 ? "−" : "+"}{cantidadTexto(Math.abs(m.efecto))} {m.material.unidad_medida}
                  </span>
                </li>
              );
            })}
          </ul>
          <Paginacion
            className="px-5 py-3 border-t border-slate-100"
            pagina={datos.pagina}
            paginas={datos.paginas}
            total={datos.total}
            porPagina={datos.por_pagina}
            onCambiar={setPagina}
          />
        </div>
      )}
    </>
  );
}
