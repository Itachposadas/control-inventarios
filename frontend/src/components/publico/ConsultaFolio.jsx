// src/components/publico/ConsultaFolio.jsx
// Consulta pública del seguimiento: sin iniciar sesión, con el folio de la
// solicitud (PET-…) o del servicio (SOL-…) se ve en qué etapa va la unidad.
// Solo con el folio: la etapa y las fechas. Con el código de consulta (viene en
// la carta) también el área y el vehículo. El backend nunca envía placas,
// inventario, la falla, quién solicitó ni el motivo de descarte.
import { useState } from "react";
import { Search, Loader2, CarFront, CheckCircle2, Clock, CalendarX, XCircle, Building2 } from "lucide-react";
import { Modal, Alerta, Insignia, Field, inputClass } from "../ui";
import { publicoApi } from "../../api/publico";
import { useCamposVacios } from "../../hooks/useCamposVacios";
import { Avance } from "../peticiones/AvanceSolicitud";
import { etapaDe, situacion } from "../../config/etapasSolicitud";
import { DIAS_LIMITE, aFecha, fechaCorta, plazoDe, textoVence } from "../../config/espera";

function fechaHora(iso) {
  if (!iso) return "—";
  return aFecha(iso).toLocaleString("es-MX", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function ConsultaFolio({ onClose }) {
  const [folio, setFolio] = useState("");
  const [codigo, setCodigo] = useState("");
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
      setResultado(await publicoApi.seguimiento(texto, codigo.trim()));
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
        <form onSubmit={consultar} noValidate className="grid grid-cols-1 sm:grid-cols-[1fr_9rem_auto] sm:items-start gap-3">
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
          <Field label="Código (opcional)">
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/\s/g, ""))}
              placeholder="Código de la carta"
              aria-describedby="ayuda-folio"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <button
            type="submit"
            disabled={buscando}
            className="sm:mt-6 inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 bg-institucional
                       text-white text-sm font-semibold hover:bg-institucional-dark disabled:opacity-60 transition"
          >
            {buscando ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            Consultar
          </button>
        </form>
        <p id="ayuda-folio" className="-mt-3 text-xs text-slate-500">
          El folio y el código de consulta vienen en la carta de solicitud. Con el código también se muestran el
          vehículo y el área.
        </p>

        {error && <Alerta>{error}</Alerta>}
        {resultado && <Resultado p={resultado} />}
      </div>
    </Modal>
  );
}

function Resultado({ p }) {
  const v = p.vehiculo || {};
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

      {p.completo ? (
      <div className="mt-3 flex items-center gap-3">
        <span className="w-9 h-9 rounded-xl bg-institucional/10 text-institucional flex items-center justify-center shrink-0">
          <CarFront size={18} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">{v.nombre || "Unidad"}</p>
          <p className="text-xs text-slate-500 truncate">
            {[v.marca, v.modelo].filter(Boolean).join(" · ")}
          </p>
        </div>
        {p.area && (
          <span className="ml-auto hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 shrink-0">
            <Building2 size={13} />
            {p.area}
          </span>
        )}
      </div>
      ) : (
        <p className="mt-3 text-xs text-slate-500">
          Para ver el vehículo y el área, consulta también con el código que viene en la carta.
        </p>
      )}

      {p.servicio?.listo && (
        <Alerta tipo="exito" className="mt-4" icono={<CheckCircle2 size={16} />}>
          <span className="font-semibold">La unidad está lista.</span> La reparación terminó; puede recogerse en la
          Coordinación de Parque Vehicular.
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

function Dato({ etiqueta, valor, mono = false }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <dt className="text-slate-500">{etiqueta}</dt>
      <dd className={`mt-0.5 font-semibold text-slate-800 ${mono ? "font-mono" : ""}`}>{valor}</dd>
    </div>
  );
}
