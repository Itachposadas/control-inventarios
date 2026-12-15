// src/pages/peticiones/VentanasSolicitud.jsx
// Ventanas de una solicitud del área: atenderla (recibir la unidad y abrir
// su servicio) y descartarla con un motivo.
import { useState } from "react";
import { Boton, BotonVer, Alerta, Modal, Field, TextArea } from "../../components/ui";
import { peticionesApi } from "../../api/peticiones";
import { descargarSolicitudPdf } from "../../utils/pdfs";
import { FileDown, CheckCircle2, ArrowRight } from "lucide-react";
import { useCamposVacios } from "../../hooks/useCamposVacios";
import { nombreVehiculo } from "../../utils/vehiculo";

// "Atender": parque vehicular recibe la unidad y se abre su servicio (paso Diagnóstico).
export default function Recibir({ peticion, onClose, onRecibida, onContinuar }) {
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [recibida, setRecibida] = useState(null);

  const atender = async () => {
    setError("");
    setGuardando(true);
    try {
      const p = await peticionesApi.recibir(peticion.id);
      setRecibida(p);
      onRecibida(p);
    } catch (e) {
      setError(e.message || "No se pudo atender la solicitud");
      setGuardando(false);
    }
  };

  const v = peticion.vehiculo || {};

  if (recibida) {
    return (
      <Modal titulo="Solicitud atendida" subtitulo={`${recibida.folio} · ${nombreVehiculo(v)}`} onClose={onClose} ancho="max-w-xl">
        <div className="p-6 text-center">
          <span className="mx-auto w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center animate-check">
            <CheckCircle2 size={30} />
          </span>
          <p className="mt-4 text-sm text-slate-600">
            Se abrió el servicio <span className="font-mono font-semibold text-slate-800">{recibida.solicitud?.folio}</span>.
            Sigue el diagnóstico de la unidad.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-2">
            <BotonVer generar={(v) => descargarSolicitudPdf(recibida, v)} texto="Ver carta" tamano="md" />
            <Boton variante="contorno" icono={<FileDown size={16} />} onClick={() => descargarSolicitudPdf(recibida)}>
              Descargar carta
            </Boton>
            <Boton icono={<ArrowRight size={16} />} onClick={() => onContinuar(recibida)}>
              Continuar con el diagnóstico
            </Boton>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal titulo="Atender solicitud" subtitulo={`${peticion.folio} · ${nombreVehiculo(v)} · ${peticion.area}`} onClose={onClose} ancho="max-w-xl">
      <div className="p-6 space-y-4">
        {error && <Alerta>{error}</Alerta>}
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-slate-50 px-3 py-2 min-w-0">
            <dt className="text-slate-500">Vehículo</dt>
            <dd className="mt-0.5 font-semibold text-slate-800 truncate">
              {[nombreVehiculo(v), v.placas].filter(Boolean).join(" · ")}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 px-3 py-2 min-w-0">
            <dt className="text-slate-500">Solicita</dt>
            <dd className="mt-0.5 font-semibold text-slate-800 truncate">{peticion.solicitante_nombre || "—"}</dd>
          </div>
        </dl>
        {peticion.descripcion_falla && (
          <div className="rounded-lg border border-slate-200 px-3 py-2">
            <p className="text-xs text-slate-500">Falla que presenta</p>
            <p className="mt-0.5 text-sm text-slate-700 whitespace-pre-line break-words">{peticion.descripcion_falla}</p>
          </div>
        )}
        <p className="text-sm text-slate-600">
          Al atenderla, la unidad queda en el taller y se abre su servicio en el paso de diagnóstico.
        </p>
        <div className="flex justify-end gap-2">
          <Boton variante="fantasma" onClick={onClose}>Cancelar</Boton>
          <Boton icono={<CheckCircle2 size={16} />} onClick={atender} disabled={guardando}>
            {guardando ? "Guardando..." : "Atender y abrir servicio"}
          </Boton>
        </div>
      </div>
    </Modal>
  );
}

export function Descartar({ peticion, onClose, onListo }) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const { errores, validar, limpiar } = useCamposVacios();

  const confirmar = async () => {
    if (!validar({ motivo: !motivo.trim() && "Rellena este campo con el motivo por el que no procede" })) return;
    setGuardando(true);
    try {
      await peticionesApi.descartar(peticion.id, motivo);
      onListo();
    } catch (e) {
      setError(e.message || "No se pudo descartar");
      setGuardando(false);
    }
  };

  return (
    <Modal titulo="Descartar solicitud" subtitulo={`${peticion.folio} · ${nombreVehiculo(peticion.vehiculo)}`} onClose={onClose}>
      <div className="p-6 space-y-4">
        {error && <Alerta>{error}</Alerta>}
        <Field label="Motivo" required error={errores.motivo}>
          <TextArea
            value={motivo}
            onChange={(v) => {
              setMotivo(v);
              limpiar("motivo");
            }}
            rows={3}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Boton variante="fantasma" onClick={onClose}>
            Cancelar
          </Boton>
          <Boton variante="peligro" onClick={confirmar} disabled={guardando}>
            {guardando ? "Descartando..." : "Descartar"}
          </Boton>
        </div>
      </div>
    </Modal>
  );
}
