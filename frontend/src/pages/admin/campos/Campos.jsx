// src/pages/admin/campos/Campos.jsx
// CAMPOS DE FORMULARIOS (solo el superusuario): elegir si cada campo es
// obligatorio, opcional u oculto. Los campos que el sistema necesita se muestran
// como "siempre obligatorios". Ocultar un campo no borra lo ya guardado.
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Lock, Save } from "lucide-react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { Alerta, Boton, Section } from "../../../components/ui";
import { SISTEMA_MENU, SISTEMA_SECONDARY_MENU } from "../../../config/menus";
import { FORMULARIOS, MODOS_CAMPO } from "../../../config/campos";
import { camposApi } from "../../../api/campos";
import { actualizarCampos } from "../../../utils/campos";
import { fechaHora } from "../../../utils/formato";

export default function Campos() {
  const [guardados, setGuardados] = useState(null);
  const [form, setForm] = useState(null);
  const [ultimoCambio, setUltimoCambio] = useState(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(false);

  const aplicar = (d) => {
    setGuardados(d.campos);
    setForm(d.campos);
    setUltimoCambio(d.actualizado_at ? { por: d.actualizado_por, at: d.actualizado_at } : null);
  };

  useEffect(() => {
    camposApi
      .detalle()
      .then(aplicar)
      .catch((e) => setError(e.message || "No se pudieron cargar los campos"));
  }, []);

  // { formulario: { campo: modo } } solo con lo que cambió
  const cambios = useMemo(() => {
    if (!form || !guardados) return {};
    const r = {};
    for (const f of Object.keys(form)) {
      for (const [c, modo] of Object.entries(form[f])) {
        if (modo !== guardados[f]?.[c]) (r[f] ||= {})[c] = modo;
      }
    }
    return r;
  }, [form, guardados]);
  const numCambios = Object.values(cambios).reduce((n, c) => n + Object.keys(c).length, 0);

  const cambiar = (f, c, modo) => {
    setForm((actual) => ({ ...actual, [f]: { ...actual[f], [c]: modo } }));
    setAviso("");
  };

  const guardar = async () => {
    setGuardando(true);
    setError("");
    setAviso("");
    try {
      const d = await camposApi.guardar(cambios);
      aplicar(d);
      actualizarCampos(d.campos);
      setAviso("Campos guardados. Los formularios ya los piden así.");
    } catch (e) {
      setError(e.message || "No se pudieron guardar los campos");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <DashboardLayout
      menu={SISTEMA_MENU}
      secondaryMenu={SISTEMA_SECONDARY_MENU}
      title="Campos de formularios"
      subtitle="Qué datos se piden y cuáles son obligatorios"
    >
      <div className="max-w-3xl space-y-5">
        {error && <Alerta icono={<AlertCircle size={16} />}>{error}</Alerta>}
        {aviso && <Alerta tipo="exito" icono={<CheckCircle2 size={16} />}>{aviso}</Alerta>}

        {!form && !error && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" /> Cargando...
          </div>
        )}

        {form &&
          FORMULARIOS.map((f, i) => (
            <Section
              key={f.clave}
              data-tour={i === 0 ? "formulario" : undefined}
              title={f.nombre}
              subtitle={f.descripcion}
            >
              <ul className="divide-y divide-slate-100 -my-2">
                {f.campos.map((c) => {
                  const modo = form[f.clave]?.[c.clave] || c.predeterminado;
                  return (
                    <li key={c.clave} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                      <span className="flex-1 min-w-0 text-sm font-medium text-slate-800">
                        {c.nombre}
                        {modo !== c.predeterminado && (
                          <span className="ml-2 text-xs font-normal text-slate-500">
                            (original: {MODOS_CAMPO.find((m) => m.value === c.predeterminado)?.label.toLowerCase()})
                          </span>
                        )}
                      </span>
                      <div
                        role="radiogroup"
                        aria-label={c.nombre}
                        className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                      >
                        {MODOS_CAMPO.map((m) => {
                          const activo = modo === m.value;
                          return (
                            <button
                              key={m.value}
                              type="button"
                              role="radio"
                              aria-checked={activo}
                              onClick={() => cambiar(f.clave, c.clave, m.value)}
                              className={`px-3 py-1.5 rounded-md text-xs font-medium transition
                                ${activo
                                  ? m.value === "oculto"
                                    ? "bg-slate-600 text-white shadow-sm"
                                    : "bg-institucional text-white shadow-sm"
                                  : "text-slate-600 hover:text-slate-900"}`}
                            >
                              {m.label}
                            </button>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 pt-3 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
                <Lock size={13} className="shrink-0 mt-px" aria-hidden />
                <span>Siempre obligatorios (el sistema los necesita): {f.fijos.join(", ")}.</span>
              </p>
            </Section>
          ))}

        {form && (
          <div
            data-tour="guardar"
            className="sticky bottom-4 tarjeta px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <p className="text-sm text-slate-500">
              {numCambios
                ? `${numCambios} ${numCambios === 1 ? "cambio sin guardar" : "cambios sin guardar"}`
                : ultimoCambio
                  ? `Último cambio: ${ultimoCambio.por || "—"} · ${fechaHora(ultimoCambio.at)}`
                  : "Se usan los campos originales"}
            </p>
            <div className="flex gap-2">
              {numCambios > 0 && (
                <Boton variante="fantasma" onClick={() => { setForm(guardados); setAviso(""); }} disabled={guardando}>
                  Descartar
                </Boton>
              )}
              <Boton
                icono={guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                onClick={guardar}
                disabled={guardando || !numCambios}
              >
                {guardando ? "Guardando..." : "Guardar cambios"}
              </Boton>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
