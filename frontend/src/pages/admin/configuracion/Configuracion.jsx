// src/pages/admin/configuracion/Configuracion.jsx
// MODO DE OPERACIÓN (solo el superusuario): modo de funcionamiento del sistema.
//   Operación normal: las áreas envían sus solicitudes y se sigue el flujo por pasos.
//   Operación interna: solo administración y parque vehicular usan el sistema; las
//   cuentas de área no pueden entrar y parque vehicular captura registros directos
//   de cada unidad. Al volver a la normal no se pierde ni se cambia ningún registro.
import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import ConfirmModal from "../../../components/ConfirmModal";
import { Alerta, Boton, Section } from "../../../components/ui";
import { SISTEMA_MENU, SISTEMA_SECONDARY_MENU } from "../../../config/menus";
import { configuracionApi } from "../../../api/configuracion";
import { fijarModoInterno } from "../../../hooks/useModoInterno";
import { fechaHora } from "../../../utils/formato";

export default function Configuracion() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    configuracionApi
      .obtener()
      .then((d) => {
        setDatos(d);
        fijarModoInterno(d.modo_interno);
      })
      .catch((e) => setError(e.message || "No se pudo cargar la configuración"));
  }, []);

  const interno = !!datos?.modo_interno;

  const cambiar = async () => {
    setGuardando(true);
    setError("");
    setAviso("");
    try {
      const d = await configuracionApi.cambiar(!interno);
      setDatos(d);
      fijarModoInterno(d.modo_interno);
      setAviso(d.modo_interno ? "Operación interna activada" : "El sistema volvió a la operación normal");
      setConfirmar(false);
    } catch (e) {
      setError(e.message || "No se pudo cambiar el modo");
      setConfirmar(false);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <DashboardLayout
      menu={SISTEMA_MENU}
      secondaryMenu={SISTEMA_SECONDARY_MENU}
      title="Modo de operación"
      subtitle="Modo de funcionamiento del sistema"
    >
      <div className="max-w-3xl space-y-5">
        {error && <Alerta icono={<AlertCircle size={16} />}>{error}</Alerta>}
        {aviso && <Alerta tipo="exito" icono={<CheckCircle2 size={16} />}>{aviso}</Alerta>}

        {!datos && !error && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" /> Cargando...
          </div>
        )}

        {datos && (
          <>
            <Section
              data-tour="modo"
              title="Modo de funcionamiento"
              subtitle="Quién puede usar el sistema y cómo se registran los servicios"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <span
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                    interno ? "bg-amber-100 text-amber-900" : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {interno ? <ShieldAlert size={24} /> : <ShieldCheck size={24} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-500">Modo actual</p>
                  <p className="text-lg font-semibold text-slate-800">
                    {interno ? "Operación interna" : "Operación normal"}
                  </p>
                  {datos.actualizado_at && (
                    <p className="text-xs text-slate-500">
                      Último cambio: {fechaHora(datos.actualizado_at)}
                      {datos.actualizado_por && ` · ${datos.actualizado_por}`}
                    </p>
                  )}
                </div>
                <Boton
                  data-tour="cambiar"
                  variante={interno ? "secundario" : "primario"}
                  onClick={() => setConfirmar(true)}
                  className="shrink-0"
                >
                  {interno ? "Volver a operación normal" : "Activar operación interna"}
                </Boton>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className={`rounded-xl border p-4 ${!interno ? "border-institucional/40 bg-institucional/[0.03]" : "border-slate-200"}`}>
                  <p className="font-semibold text-slate-800">Operación normal</p>
                  <ul className="mt-2 space-y-1 text-slate-600 list-disc pl-4">
                    <li>Las áreas entran con su cuenta y envían sus solicitudes.</li>
                    <li>Parque vehicular atiende cada solicitud y llena sus formatos por pasos.</li>
                  </ul>
                </div>
                <div className={`rounded-xl border p-4 ${interno ? "border-amber-300 bg-amber-50/60" : "border-slate-200"}`}>
                  <p className="font-semibold text-slate-800">Operación interna</p>
                  <ul className="mt-2 space-y-1 text-slate-600 list-disc pl-4">
                    <li>Solo administración y parque vehicular usan el sistema.</li>
                    <li>Las cuentas de área no pueden entrar mientras esté activa.</li>
                    <li>
                      Parque vehicular registra directamente la falla, el diagnóstico y la reparación de cada unidad, sin
                      solicitud ni fotos.
                    </li>
                    <li>Los registros quedan en el historial de cada unidad.</li>
                  </ul>
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-500">
                Al cambiar de modo no se borra ni se modifica ningún registro. Los servicios que ya estaban en proceso
                siguen igual.
              </p>
            </Section>

            <Section data-tour="historial" title="Historial de cambios" subtitle="Quién activó o desactivó la operación interna">
              {datos.historial?.length ? (
                <ul className="divide-y divide-slate-100 text-sm">
                  {datos.historial.map((c) => (
                    <li key={c.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-slate-800">
                        {c.modo_interno ? "Activó la operación interna" : "Volvió a la operación normal"}
                      </span>
                      <span className="text-xs text-slate-500">
                        {fechaHora(c.fecha)}
                        {c.usuario && ` · ${c.usuario}`}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Todavía no se ha cambiado el modo de funcionamiento.</p>
              )}
            </Section>
          </>
        )}
      </div>

      <ConfirmModal
        open={confirmar}
        onClose={() => setConfirmar(false)}
        onConfirm={cambiar}
        loading={guardando}
        tono="confirmar"
        title={interno ? "¿Volver a la operación normal?" : "¿Activar la operación interna?"}
        confirmLabel={interno ? "Sí, volver a la normal" : "Sí, activar"}
        loadingLabel="Guardando..."
      >
        {interno
          ? "Las áreas podrán volver a entrar y enviar solicitudes. Los registros directos se conservan en el historial de cada unidad."
          : "Las cuentas de área no podrán entrar al sistema (si alguna está dentro, su sesión se cerrará) y parque vehicular podrá registrar directamente lo que pasa con cada unidad."}
      </ConfirmModal>
    </DashboardLayout>
  );
}
