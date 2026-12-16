// src/components/publico/ConsultaFolio.jsx
// Consulta pública del seguimiento: sin iniciar sesión, con el folio de la
// solicitud (PET-…) o del servicio (SOL-…) se ve en qué etapa va la unidad.
// Se muestran la etapa y las fechas. Como los folios son consecutivos, el backend
// nunca envía el área ni el vehículo, ni placas, inventario, la falla, quién
// solicitó o el motivo de descarte.
import { useState } from "react";
import { Search, Loader2, CheckCircle2, Clock, CalendarX, XCircle } from "lucide-react";
import { Modal, Alerta, Insignia, Field, inputClass } from "../ui";
import { publicoApi } from "../../api/publico";
import { useCamposVacios } from "../../hooks/useCamposVacios";
import { Avance } from "../peticiones/AvanceSolicitud";
import { etapaDe, situacion } from "../../config/etapasSolicitud";
import { DIAS_LIMITE, fechaCorta, plazoDe, textoVence } from "../../config/espera";
import { fechaHora } from "../../utils/formato";
import Dato from "../ui/Dato";
import { Boton } from "../ui";
import { useTextos } from "../../utils/textos";

export default function ConsultaFolio({ onClose }) {
  const [folio, setFolio] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");
  const [resultado, setResultado] = useState(null);
  const { errores, validar, limpiar } = useCamposVacios();

  const consultar = async (e) => {
    e.preventDefault();
    const texto = folio.trim();
    if (!validar({ folio: !texto && "Rellena este campo con el folio de la solicitud" })) return;
    setBuscando(true);
    setError("");
    setResultado(null);
    try {
      setResultado(await publicoApi.seguimiento(texto));
    } catch (err) {
      setError(err.message || "No se pudo consultar el folio");
    } finally {
      setBuscando(false);
    }
  };

  return (
    <Modal
      titulo="Seguimiento por folio"
      subtitulo="Consulta en qué etapa va la unidad sin iniciar sesión"
      onClose={onClose}
      ancho="max-w-xl"
      cerrarAlTocarFondo
    >
      <div className="p-6 space-y-5">
        <form onSubmit={consultar} noValidate className="grid grid-cols-1 sm:grid-cols-[1fr_auto] sm:items-start gap-3">
          <Field label="Folio" error={errores.folio}>
            <input
              value={folio}
              onChange={(e) => {
                setFolio(e.target.value.toUpperCase());
                limpiar("folio");
              }}
              placeholder="Ingresa el folio de la solicitud"
              aria-describedby="ayuda-folio"
              autoFocus
              autoComplete="off"
              spellCheck={false}
              maxLength={20}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <Boton
            type="submit"
            disabled={buscando}
            icono={buscando ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            className="sm:mt-6 py-2.5"
          >
            Consultar
          </Boton>
        </form>
        <p id="ayuda-folio" className="-mt-3 text-xs text-slate-500">
          El folio viene en la carta de solicitud (por ejemplo, PET-2026-0001). También puedes usar el folio del
          servicio (SOL-…).
        </p>

        {error && <Alerta>{error}</Alerta>}
        {resultado && <Resultado p={resultado} />}
      </div>
    </Modal>
  );
}

function Resultado({ p }) {
  const tx = useTextos();
  const etapa = etapaDe(p);
  const { texto, tono } = situacion(p);

  return (
    <div className="rounded-2xl border border-slate-200 p-4 sm:p-5 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono font-semibold text-institucional tracking-wide">{p.folio}</p>
          <p className="text-xs text-slate-500">Enviada el {fechaHora(p.fecha)}</p>
        </div>
        <Insignia tono={tono}>{texto}</Insignia>
      </div>


      {p.servicio?.listo && (
        <Alerta tipo="exito" className="mt-4" icono={<CheckCircle2 size={16} />}>
          <span className="font-semibold">La unidad está lista.</span> La reparación terminó; puede recogerse en la{" "}
          {tx.coordinacion}.
        </Alerta>
      )}

      {p.estado === "pendiente" && etapa === 0 && <Vigencia fecha={p.fecha} />}

      {p.estado === "vencida" ? (
        <Alerta className="mt-4" icono={<CalendarX size={16} />}>
          <span className="font-semibold">La solicitud se canceló</span> porque la unidad no llegó al taller en{" "}
          {DIAS_LIMITE} días. Si aún necesita servicio, el área debe enviar una nueva solicitud.
        </Alerta>
      ) : etapa === null ? (
        <Alerta className="mt-4" icono={<XCircle size={16} />}>
          <span className="font-semibold">La solicitud no procedió.</span> El área puede consultar el motivo en su
          cuenta.
        </Alerta>
      ) : (
        <Avance etapa={etapa} />
      )}

      {p.servicio && (
        <dl className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <Dato etiqueta="Folio del servicio" valor={p.servicio.folio} mono />
          <Dato etiqueta="Recibida en taller" valor={fechaHora(p.servicio.fecha_ingreso)} />
          <Dato etiqueta="Entregada" valor={p.servicio.fecha_entrega ? fechaHora(p.servicio.fecha_entrega) : "Pendiente"} />
        </dl>
      )}
    </div>
  );
}

function Vigencia({ fecha }) {
  const plazo = plazoDe(fecha);
  const limite = fechaCorta(plazo.vence);
  if (plazo.valor === "por_vencer") {
    return (
      <Alerta tipo="aviso" className="mt-4" icono={<Clock size={16} />}>
        <span className="font-semibold">{textoVence(fecha)}.</span> La unidad debe llegar al taller a más tardar el{" "}
        <span className="font-semibold">{limite}</span>; si no llega, la solicitud se cancelará sola.
      </Alerta>
    );
  }
  return (
    <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
      <Clock size={16} className="text-emerald-600 shrink-0 mt-0.5" />
      <span>
        Esperando la unidad en el taller. Tiene hasta el <span className="font-semibold text-slate-800">{limite}</span>{" "}
        ({textoVence(fecha).toLowerCase()}).
      </span>
    </p>
  );
}
