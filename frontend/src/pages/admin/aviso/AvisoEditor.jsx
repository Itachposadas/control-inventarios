// src/pages/admin/aviso/AvisoEditor.jsx
// AVISO DE PRIVACIDAD (solo el superusuario): texto por secciones y su
// presentación (tipo de letra, tamaños y alineación), con vista previa.
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle, ArrowDown, ArrowUp, CheckCircle2, ExternalLink, Loader2, Plus, RotateCcw, Save, Trash2,
} from "lucide-react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { Alerta, AvisoCampo, Boton, Section, inputClass } from "../../../components/ui";
import ConfirmModal from "../../../components/ConfirmModal";
import AvisoContenido from "../../../components/publico/AvisoContenido";
import { SISTEMA_MENU, SISTEMA_SECONDARY_MENU } from "../../../config/menus";
import { ALINEACIONES, FUENTES, TAMANOS_TEXTO, TAMANOS_TITULO } from "../../../config/aviso";
import { avisoApi } from "../../../api/aviso";
import { useTextos } from "../../../utils/textos";
import { fechaHora } from "../../../utils/formato";

const MARCADORES = [
  ["{ayuntamiento}", "nombre del Ayuntamiento"],
  ["{coordinacion}", "nombre de la coordinación"],
  ["{nombre_sistema}", "nombre del sistema"],
];

const selectClass = `${inputClass} cursor-pointer`;
const hoy = () => new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });

export default function AvisoEditor() {
  const tx = useTextos();
  const [guardado, setGuardado] = useState(null);
  const [form, setForm] = useState(null);
  const [original, setOriginal] = useState(null);
  const [ultimoCambio, setUltimoCambio] = useState(null);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [confirmarOriginal, setConfirmarOriginal] = useState(false);
  const [quitar, setQuitar] = useState(null); // índice de la sección a quitar

  const aplicar = (d) => {
    setGuardado(d.aviso);
    setForm(d.aviso);
    setOriginal(d.original);
    setUltimoCambio(d.actualizado_at ? { por: d.actualizado_por, at: d.actualizado_at } : null);
  };

  useEffect(() => {
    avisoApi
      .detalle()
      .then(aplicar)
      .catch((e) => setError(e.message || "No se pudo cargar el aviso de privacidad"));
  }, []);

  const hayCambios = useMemo(() => form && guardado && JSON.stringify(form) !== JSON.stringify(guardado), [form, guardado]);
  const esOriginal = form && original && JSON.stringify(guardado) === JSON.stringify(original);

  const poner = (cambios) => {
    setForm((f) => ({ ...f, ...cambios }));
    setErrores({});
    setAviso("");
  };
  const ponerEstilo = (campo, valor) => poner({ estilo: { ...form.estilo, [campo]: valor } });
  const ponerSeccion = (i, cambios) => poner({ secciones: form.secciones.map((s, j) => (j === i ? { ...s, ...cambios } : s)) });
  const mover = (i, d) => {
    const s = [...form.secciones];
    [s[i], s[i + d]] = [s[i + d], s[i]];
    poner({ secciones: s });
  };
  const agregar = () => {
    if (form.secciones.length >= 30) return setError("Máximo 30 secciones");
    poner({ secciones: [...form.secciones, { titulo: `${form.secciones.length + 1}. `, texto: "" }] });
    requestAnimationFrame(() => document.querySelector("[data-seccion]:last-of-type input")?.focus());
  };

  const guardar = async () => {
    setError("");
    setAviso("");
    const faltan = {};
    if (!form.titulo.trim()) faltan.titulo = "Escribe el título del aviso";
    if (!form.actualizacion.trim()) faltan.actualizacion = "Escribe la fecha de última actualización";
    form.secciones.forEach((s, i) => {
      if (!s.titulo.trim()) faltan[`titulo.${i}`] = "Escribe el título de la sección";
      if (!s.texto.trim()) faltan[`texto.${i}`] = "Escribe el texto de la sección";
    });
    if (Object.keys(faltan).length) {
      setErrores(faltan);
      requestAnimationFrame(() => document.querySelector("[data-error] input, [data-error] textarea")?.focus());
      return;
    }
    setGuardando(true);
    try {
      aplicar(await avisoApi.guardar(form));
      setAviso("Aviso de privacidad guardado. Ya se ve así en la página pública.");
    } catch (e) {
      setError(e.message || "No se pudo guardar el aviso de privacidad");
    } finally {
      setGuardando(false);
    }
  };

  const volverAlOriginal = async () => {
    setGuardando(true);
    try {
      aplicar(await avisoApi.original());
      setAviso("Se regresó al aviso original.");
    } catch (e) {
      setError(e.message || "No se pudo regresar al original");
    } finally {
      setGuardando(false);
      setConfirmarOriginal(false);
    }
  };

  return (
    <DashboardLayout
      menu={SISTEMA_MENU}
      secondaryMenu={SISTEMA_SECONDARY_MENU}
      title="Aviso de privacidad"
      subtitle="Texto y presentación de la página pública del aviso"
    >
      <div className="max-w-6xl space-y-5">
        {error && <Alerta icono={<AlertCircle size={16} />}>{error}</Alerta>}
        {aviso && <Alerta tipo="exito" icono={<CheckCircle2 size={16} />}>{aviso}</Alerta>}

        {!form && !error && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" /> Cargando...
          </div>
        )}

        {form && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            {/* ─── Editor ─── */}
            <div className="space-y-5 min-w-0">
              <Section data-tour="estilo" title="Presentación" subtitle="Cómo se ve el aviso en la página pública.">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="block text-sm font-medium text-slate-700 mb-1">Tipo de letra</span>
                    <select
                      value={form.estilo.fuente}
                      onChange={(e) => ponerEstilo("fuente", e.target.value)}
                      className={selectClass}
                    >
                      {FUENTES.map((f) => (
                        <option key={f.value} value={f.value} style={{ fontFamily: f.css }}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="block text-sm font-medium text-slate-700 mb-1">Alineación del texto</span>
                    <select
                      value={form.estilo.alineacion}
                      onChange={(e) => ponerEstilo("alineacion", e.target.value)}
                      className={selectClass}
                    >
                      {ALINEACIONES.map((a) => (
                        <option key={a.value} value={a.value}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="block text-sm font-medium text-slate-700 mb-1">Tamaño del texto</span>
                    <select
                      value={form.estilo.tamano}
                      onChange={(e) => ponerEstilo("tamano", Number(e.target.value))}
                      className={selectClass}
                    >
                      {TAMANOS_TEXTO.map((t) => (
                        <option key={t} value={t}>
                          {t} px{t === 15 ? " (normal)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="block text-sm font-medium text-slate-700 mb-1">Tamaño de los títulos</span>
                    <select
                      value={form.estilo.tamano_titulos}
                      onChange={(e) => ponerEstilo("tamano_titulos", Number(e.target.value))}
                      className={selectClass}
                    >
                      {TAMANOS_TITULO.map((t) => (
                        <option key={t} value={t}>
                          {t} px{t === 18 ? " (normal)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </Section>

              <Section title="Encabezado">
                <div className="space-y-4">
                  <div data-error={errores.titulo ? "" : undefined}>
                    <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="aviso-titulo">
                      Título <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="aviso-titulo"
                      value={form.titulo}
                      maxLength={120}
                      onChange={(e) => poner({ titulo: e.target.value })}
                      placeholder="Ingresa el título del aviso"
                      className={inputClass}
                    />
                    {errores.titulo && <AvisoCampo>{errores.titulo}</AvisoCampo>}
                  </div>
                  <div data-error={errores.actualizacion ? "" : undefined}>
                    <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="aviso-fecha">
                      Última actualización <span className="text-red-600">*</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="aviso-fecha"
                        value={form.actualizacion}
                        maxLength={60}
                        onChange={(e) => poner({ actualizacion: e.target.value })}
                        placeholder="Ingresa la fecha"
                        className={inputClass}
                      />
                      <Boton variante="secundario" className="shrink-0" onClick={() => poner({ actualizacion: hoy() })}>
                        Poner la de hoy
                      </Boton>
                    </div>
                    {errores.actualizacion && <AvisoCampo>{errores.actualizacion}</AvisoCampo>}
                  </div>
                  <label className="flex items-start gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.borrador}
                      onChange={(e) => poner({ borrador: e.target.checked })}
                      className="mt-0.5 accent-institucional"
                    />
                    <span>
                      Mostrar el aviso de <b>Borrador</b> arriba de la página
                      <span className="block text-xs text-slate-500">
                        Quítalo cuando la Unidad de Transparencia apruebe el texto.
                      </span>
                    </span>
                  </label>
                </div>
              </Section>

              <Section
                data-tour="secciones"
                title="Secciones"
                subtitle="Deja un renglón en blanco entre párrafos. Empieza un renglón con “- ” para hacer una lista. Lo que escribas entre [corchetes] se resalta como dato pendiente."
              >
                <p className="mb-4 text-xs text-slate-500">
                  Se cambian solos:{" "}
                  {MARCADORES.map(([m, d], i) => (
                    <span key={m}>
                      {i > 0 && " · "}
                      <code className="px-1 rounded bg-slate-100 text-slate-700">{m}</code> {d}
                    </span>
                  ))}
                </p>
                <ol className="space-y-5">
                  {form.secciones.map((s, i) => (
                    <li key={i} data-seccion className="rounded-xl border border-slate-200 p-4 space-y-3">
                      <div className="flex items-start gap-2" data-error={errores[`titulo.${i}`] ? "" : undefined}>
                        <div className="flex-1 min-w-0">
                          <input
                            value={s.titulo}
                            maxLength={150}
                            aria-label={`Título de la sección ${i + 1}`}
                            onChange={(e) => ponerSeccion(i, { titulo: e.target.value })}
                            placeholder="Título de la sección"
                            className={`${inputClass} font-semibold`}
                          />
                          {errores[`titulo.${i}`] && <AvisoCampo>{errores[`titulo.${i}`]}</AvisoCampo>}
                        </div>
                        <div className="flex shrink-0">
                          <button
                            type="button"
                            onClick={() => mover(i, -1)}
                            disabled={i === 0}
                            aria-label={`Subir la sección ${i + 1}`}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowUp size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => mover(i, 1)}
                            disabled={i === form.secciones.length - 1}
                            aria-label={`Bajar la sección ${i + 1}`}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowDown size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuitar(i)}
                            disabled={form.secciones.length === 1}
                            aria-label={`Quitar la sección ${i + 1}`}
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <div data-error={errores[`texto.${i}`] ? "" : undefined}>
                        <textarea
                          value={s.texto}
                          maxLength={5000}
                          rows={Math.min(14, Math.max(4, s.texto.split("\n").length + 1))}
                          aria-label={`Texto de la sección ${i + 1}`}
                          onChange={(e) => ponerSeccion(i, { texto: e.target.value })}
                          placeholder="Ingresa el texto de la sección"
                          className={`${inputClass} leading-relaxed`}
                        />
                        {errores[`texto.${i}`] && <AvisoCampo>{errores[`texto.${i}`]}</AvisoCampo>}
                      </div>
                    </li>
                  ))}
                </ol>
                <Boton variante="secundario" icono={<Plus size={15} />} onClick={agregar} className="mt-4">
                  Agregar sección
                </Boton>
              </Section>
            </div>

            {/* ─── Vista previa ─── */}
            <div data-tour="vista-previa" className="xl:sticky xl:top-4 min-w-0">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold text-slate-700">Vista previa</h2>
                <a
                  href="/aviso-privacidad"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-institucional hover:underline"
                >
                  Ver la página publicada <ExternalLink size={12} />
                </a>
              </div>
              <div className="rounded-lg border border-slate-200 bg-fondo p-3 xl:max-h-[calc(100vh-8rem)] overflow-y-auto">
                {form.borrador && (
                  <p className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <b>Borrador.</b> Aquí aparece el aviso de que el texto está pendiente de aprobación.
                  </p>
                )}
                <div className="bg-white rounded-lg border border-slate-200 p-5 sm:p-8">
                  <AvisoContenido aviso={form} tx={tx} />
                </div>
              </div>
            </div>
          </div>
        )}

        {form && (
          <div
            data-tour="guardar"
            className="sticky bottom-4 tarjeta px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <p className="text-sm text-slate-500">
              {hayCambios
                ? "Hay cambios sin guardar"
                : ultimoCambio
                  ? `Último cambio: ${ultimoCambio.por || "—"} · ${fechaHora(ultimoCambio.at)}`
                  : "Se usa el aviso original"}
            </p>
            <div className="flex flex-wrap gap-2">
              <Boton
                variante="fantasma"
                icono={<RotateCcw size={14} />}
                disabled={guardando || esOriginal}
                onClick={() => setConfirmarOriginal(true)}
              >
                Usar el original
              </Boton>
              {hayCambios && (
                <Boton variante="fantasma" disabled={guardando} onClick={() => { setForm(guardado); setErrores({}); }}>
                  Descartar
                </Boton>
              )}
              <Boton
                icono={guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                onClick={guardar}
                disabled={guardando || !hayCambios}
              >
                {guardando ? "Guardando..." : "Guardar cambios"}
              </Boton>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmarOriginal}
        onClose={() => setConfirmarOriginal(false)}
        onConfirm={volverAlOriginal}
        loading={guardando}
        tono="confirmar"
        title="¿Usar el aviso original?"
        confirmLabel="Usar el original"
        loadingLabel="Regresando..."
      >
        Se reemplazan el texto y la presentación por los originales. Lo que cambiaste se pierde.
      </ConfirmModal>

      <ConfirmModal
        open={quitar !== null}
        onClose={() => setQuitar(null)}
        onConfirm={() => {
          poner({ secciones: form.secciones.filter((_, j) => j !== quitar) });
          setQuitar(null);
        }}
        title="¿Quitar esta sección?"
        confirmLabel="Quitar"
      >
        Se quita «{quitar !== null ? form?.secciones[quitar]?.titulo : ""}». No se borra de la página pública hasta que
        guardes.
      </ConfirmModal>
    </DashboardLayout>
  );
}
