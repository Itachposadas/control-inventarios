// src/pages/admin/modulos/Modulos.jsx
// MÓDULOS (solo el superusuario): encender o apagar partes del sistema.
// Apagado: desaparece de los menús y ya no se registra nada en él; lo ya
// capturado sigue visible en el expediente de cada unidad. Cada cambio se
// guarda al momento; apagar pide confirmación.
import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import ConfirmModal from "../../../components/ConfirmModal";
import { Alerta, Section } from "../../../components/ui";
import { SISTEMA_MENU, SISTEMA_SECONDARY_MENU } from "../../../config/menus";
import { MODULOS } from "../../../config/modulos";
import { modulosApi } from "../../../api/modulos";
import { actualizarModulos } from "../../../utils/modulos";
import { fechaHora } from "../../../utils/formato";

export default function Modulos() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(null); // clave que se está guardando
  const [apagar, setApagar] = useState(null); // módulo por confirmar

  const aplicar = (d) => {
    setDatos(d);
    actualizarModulos(d.modulos);
  };

  useEffect(() => {
    modulosApi
      .detalle()
      .then(aplicar)
      .catch((e) => setError(e.message || "No se pudieron cargar los módulos"));
  }, []);

  const cambiar = async (m, activo) => {
    setGuardando(m.clave);
    setError("");
    setAviso("");
    try {
      aplicar(await modulosApi.guardar({ [m.clave]: activo }));
      setAviso(`${m.nombre}: ${activo ? "encendido" : "apagado"}`);
    } catch (e) {
      setError(e.message || "No se pudo cambiar el módulo");
    } finally {
      setGuardando(null);
      setApagar(null);
    }
  };

  return (
    <DashboardLayout
      menu={SISTEMA_MENU}
      secondaryMenu={SISTEMA_SECONDARY_MENU}
      title="Módulos"
      subtitle="Partes del sistema que se pueden encender o apagar"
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
          <Section
            data-tour="modulos"
            title="Módulos del sistema"
            subtitle="Al apagar uno desaparece de los menús y ya no se registra nada en él. Lo ya capturado no se borra."
          >
            <ul className="divide-y divide-slate-100 -my-2">
              {MODULOS.map((m) => {
                const activo = datos.modulos[m.clave] !== false;
                const ocupado = guardando === m.clave;
                return (
                  <li key={m.clave} className="py-4 flex items-start gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">{m.nombre}</p>
                      <p className="mt-0.5 text-sm text-slate-500 text-pretty">{m.descripcion}</p>
                      {!activo && (
                        <p className="mt-1.5 text-xs font-medium text-amber-800 text-pretty">Apagado. {m.apagado}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={activo}
                      aria-label={`${m.nombre}: ${activo ? "encendido" : "apagado"}`}
                      disabled={!!guardando}
                      onClick={() => (activo ? setApagar(m) : cambiar(m, true))}
                      className={`tactil relative mt-0.5 w-12 h-7 shrink-0 rounded-full transition-colors
                                  disabled:opacity-60 disabled:cursor-wait
                                  focus:outline-none focus-visible:ring-4 focus-visible:ring-institucional/25
                                  ${activo ? "bg-institucional" : "bg-slate-300"}`}
                    >
                      <span
                        aria-hidden
                        className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow flex items-center
                                    justify-center transition-transform ${activo ? "translate-x-5" : ""}`}
                      >
                        {ocupado && <Loader2 size={12} className="animate-spin text-slate-500" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {datos.actualizado_at && (
              <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                Último cambio: {datos.actualizado_por || "—"} · {fechaHora(datos.actualizado_at)}
              </p>
            )}
          </Section>
        )}
      </div>

      <ConfirmModal
        open={!!apagar}
        onClose={() => setApagar(null)}
        onConfirm={() => cambiar(apagar, false)}
        title={`¿Apagar ${apagar?.nombre}?`}
        confirmLabel="Sí, apagar"
        loadingLabel="Apagando..."
        loading={!!guardando}
        tono="confirmar"
      >
        {apagar?.apagado} Puedes volver a encenderlo cuando quieras.
      </ConfirmModal>
    </DashboardLayout>
  );
}
