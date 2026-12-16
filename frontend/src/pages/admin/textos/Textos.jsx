// src/pages/admin/textos/Textos.jsx
// TEXTOS INSTITUCIONALES (solo el superusuario): nombre de la coordinación, del
// ayuntamiento, periodo de la administración, datos de contacto y pie de página
// del inicio. Se aplican en el inicio, el login, el menú, los formatos PDF y el
// aviso de privacidad. Un campo vacío (o igual al original) vuelve al original.
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Save } from "lucide-react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import PiePublico from "../../../components/publico/PiePublico";
import { Alerta, Boton, Field, Section, inputClass } from "../../../components/ui";
import { SISTEMA_MENU, SISTEMA_SECONDARY_MENU } from "../../../config/menus";
import { GRUPOS_TEXTOS, TEXTOS_ORIGINALES } from "../../../config/textos";
import { textosApi } from "../../../api/textos";
import { actualizarTextos } from "../../../utils/textos";
import { useCamposVacios } from "../../../hooks/useCamposVacios";
import { fechaHora } from "../../../utils/formato";

export default function Textos() {
  const { errores, validar, limpiar } = useCamposVacios();
  const [guardados, setGuardados] = useState(null);
  const [originales, setOriginales] = useState(TEXTOS_ORIGINALES);
  const [form, setForm] = useState(null);
  const [ultimoCambio, setUltimoCambio] = useState(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(false);

  const aplicar = (d) => {
    setGuardados(d.textos);
    setForm(d.textos);
    setOriginales(d.originales || TEXTOS_ORIGINALES);
    setUltimoCambio(d.actualizado_at ? { por: d.actualizado_por, at: d.actualizado_at } : null);
  };

  useEffect(() => {
    textosApi
      .detalle()
      .then(aplicar)
      .catch((e) => setError(e.message || "No se pudieron cargar los textos"));
  }, []);

  const cambios = useMemo(
    () => (form && guardados ? Object.keys(form).filter((k) => form[k] !== guardados[k]) : []),
    [form, guardados]
  );

  const cambiar = (clave, valor) => {
    setForm((f) => ({ ...f, [clave]: valor }));
    limpiar(clave);
    setAviso("");
  };

  const guardar = async () => {
    setError("");
    setAviso("");
    const obligatorios = GRUPOS_TEXTOS.flatMap((g) => g.campos).filter((c) => !c.opcional);
    const reglas = Object.fromEntries(
      obligatorios.map((c) => [c.clave, !form[c.clave]?.trim() && `Escribe ${c.etiqueta.toLowerCase()} o usa el original`])
    );
    if (!validar(reglas)) return;
    setGuardando(true);
    try {
      const d = await textosApi.guardar(Object.fromEntries(cambios.map((k) => [k, form[k].trim()])));
      aplicar(d);
      actualizarTextos(d.textos);
      setAviso("Textos guardados. Ya se ven en todo el sistema y en los PDF que se generen desde ahora.");
    } catch (e) {
      setError(e.message || "No se pudieron guardar los textos");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <DashboardLayout
      menu={SISTEMA_MENU}
      secondaryMenu={SISTEMA_SECONDARY_MENU}
      title="Textos institucionales"
      subtitle="Nombres, datos de contacto y pie de página"
    >
      <div className="max-w-3xl space-y-5">
        {error && <Alerta icono={<AlertCircle size={16} />}>{error}</Alerta>}
        {aviso && <Alerta tipo="exito" icono={<CheckCircle2 size={16} />}>{aviso}</Alerta>}

        {!form && !error && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" /> Cargando...
          </div>
        )}

        {form && (
          <>
            {GRUPOS_TEXTOS.map((g) => (
              <Section key={g.id} data-tour={`textos-${g.id}`} title={g.titulo} subtitle={g.subtitulo}>
                <div className="space-y-4">
                  {g.campos.map((c) => {
                    const original = originales[c.clave] ?? "";
                    const distinto = form[c.clave] !== original;
                    return (
                      <Field key={c.clave} label={c.etiqueta} required={!c.opcional} error={errores[c.clave]}>
                        <input
                          value={form[c.clave] ?? ""}
                          onChange={(e) => cambiar(c.clave, e.target.value)}
                          maxLength={c.max || 150}
                          placeholder={c.opcional ? "Sin texto adicional" : `Escribe ${c.etiqueta.toLowerCase()}`}
                          className={inputClass}
                        />
                        <div className="mt-1 flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="text-pretty">
                            {c.ayuda}
                            {distinto && original && (
                              <span className="block mt-0.5">
                                Original: <span className="text-slate-700">{original}</span>
                              </span>
                            )}
                          </span>
                          {distinto && (original || form[c.clave]) && (
                            <button
                              type="button"
                              onClick={() => cambiar(c.clave, original)}
                              className="inline-flex items-center gap-1 font-medium text-institucional hover:underline"
                            >
                              <RotateCcw size={12} /> {original ? "Usar el original" : "Quitar"}
                            </button>
                          )}
                        </div>
                      </Field>
                    );
                  })}
                </div>

                {g.id === "pie" && (
                  <div className="mt-5">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Vista previa</p>
                    <div className="rounded-lg border border-slate-200 overflow-hidden pointer-events-none" aria-hidden>
                      <PiePublico textos={form} />
                    </div>
                  </div>
                )}
              </Section>
            ))}

            <div
              data-tour="guardar"
              className="sticky bottom-4 tarjeta px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-sm text-slate-500">
                {cambios.length
                  ? `${cambios.length} ${cambios.length === 1 ? "cambio sin guardar" : "cambios sin guardar"}`
                  : ultimoCambio
                    ? `Último cambio: ${ultimoCambio.por || "—"} · ${fechaHora(ultimoCambio.at)}`
                    : "Se usan los textos originales"}
              </p>
              <div className="flex gap-2">
                {cambios.length > 0 && (
                  <Boton variante="fantasma" onClick={() => { setForm(guardados); setAviso(""); }} disabled={guardando}>
                    Descartar
                  </Boton>
                )}
                <Boton
                  icono={guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  onClick={guardar}
                  disabled={guardando || !cambios.length}
                >
                  {guardando ? "Guardando..." : "Guardar cambios"}
                </Boton>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
