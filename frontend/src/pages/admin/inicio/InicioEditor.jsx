// src/pages/admin/inicio/InicioEditor.jsx
// PÁGINA DE INICIO (solo el superusuario): mostrar u ocultar cada parte de la
// página pública (barra de navegación, portada, cómo funciona, pie) y editar
// sus textos e iconos.
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle, AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, ExternalLink, Loader2, Plus, RotateCcw, Save, Trash2,
} from "lucide-react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { Alerta, AvisoCampo, Boton, Section, inputClass } from "../../../components/ui";
import ConfirmModal from "../../../components/ConfirmModal";
import { SISTEMA_MENU, SISTEMA_SECONDARY_MENU } from "../../../config/menus";
import { ICONOS, MAX_PASOS } from "../../../config/inicio";
import { inicioApi } from "../../../api/inicio";
import { actualizarInicio } from "../../../utils/inicio";
import { useModulos } from "../../../utils/modulos";
import { fechaHora } from "../../../utils/formato";

// Interruptor de encendido/apagado con su etiqueta
function Opcion({ etiqueta, ayuda, valor, onChange, disabled = false }) {
  return (
    <div className={`flex items-start justify-between gap-4 py-3 ${disabled ? "opacity-50" : ""}`}>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-800">{etiqueta}</p>
        {ayuda && <p className="mt-0.5 text-xs text-slate-500">{ayuda}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={valor}
        aria-label={`${etiqueta}: ${valor ? "se muestra" : "oculto"}`}
        disabled={disabled}
        onClick={() => onChange(!valor)}
        className={`tactil relative w-12 h-7 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed
                    focus:outline-none focus-visible:ring-4 focus-visible:ring-institucional/25
                    ${valor ? "bg-institucional" : "bg-slate-300"}`}
      >
        <span
          aria-hidden
          className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${valor ? "translate-x-5" : ""}`}
        />
      </button>
    </div>
  );
}

// Campo de texto de una línea (o varias) con contador de largo
function Texto({ etiqueta, valor, onChange, max, ayuda, multilinea = false, disabled = false, placeholder }) {
  const Tag = multilinea ? "textarea" : "input";
  return (
    <label className={`block py-2 ${disabled ? "opacity-50" : ""}`}>
      <span className="block text-sm font-medium text-slate-700 mb-1">{etiqueta}</span>
      <Tag
        value={valor}
        maxLength={max}
        disabled={disabled}
        rows={multilinea ? 2 : undefined}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || "Vacío: no se muestra"}
        className={inputClass}
      />
      {ayuda && <span className="mt-1 block text-xs text-slate-500">{ayuda}</span>}
    </label>
  );
}

export default function InicioEditor() {
  const consultaActiva = useModulos().consulta_folio !== false;
  const [guardado, setGuardado] = useState(null);
  const [form, setForm] = useState(null);
  const [original, setOriginal] = useState(null);
  const [ultimoCambio, setUltimoCambio] = useState(null);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [confirmarOriginal, setConfirmarOriginal] = useState(false);

  const aplicar = (d) => {
    setGuardado(d.inicio);
    setForm(d.inicio);
    setOriginal(d.original);
    setUltimoCambio(d.actualizado_at ? { por: d.actualizado_por, at: d.actualizado_at } : null);
    actualizarInicio(d.inicio);
  };

  useEffect(() => {
    inicioApi
      .detalle()
      .then(aplicar)
      .catch((e) => setError(e.message || "No se pudo cargar la página de inicio"));
  }, []);

  const hayCambios = useMemo(() => form && guardado && JSON.stringify(form) !== JSON.stringify(guardado), [form, guardado]);
  const esOriginal = guardado && original && JSON.stringify(guardado) === JSON.stringify(original);

  const poner = (parte, campo, valor) => {
    setForm((f) => ({ ...f, [parte]: { ...f[parte], [campo]: valor } }));
    setErrores({});
    setAviso("");
  };

  // ─── Pasos de «Cómo funciona» ───
  const pasos = form?.como_funciona.pasos || [];
  const ponerPasos = (lista) => poner("como_funciona", "pasos", lista);
  const ponerPaso = (i, cambios) => ponerPasos(pasos.map((p, j) => (j === i ? { ...p, ...cambios } : p)));
  const moverPaso = (i, d) => {
    const l = [...pasos];
    [l[i], l[i + d]] = [l[i + d], l[i]];
    ponerPasos(l);
  };

  const guardar = async () => {
    setError("");
    setAviso("");
    const faltan = {};
    pasos.forEach((p, i) => !p.titulo.trim() && (faltan[`paso.${i}`] = "Escribe el título del paso"));
    if (Object.keys(faltan).length) {
      setErrores(faltan);
      requestAnimationFrame(() => document.querySelector("[data-error] input")?.focus());
      return;
    }
    setGuardando(true);
    try {
      aplicar(await inicioApi.guardar(form));
      setAviso("Página de inicio guardada. Ya se ve así para todos.");
    } catch (e) {
      setError(e.message || "No se pudo guardar la página de inicio");
    } finally {
      setGuardando(false);
    }
  };

  const volverAlOriginal = async () => {
    setGuardando(true);
    try {
      aplicar(await inicioApi.original());
      setAviso("Se regresó la página de inicio original.");
    } catch (e) {
      setError(e.message || "No se pudo regresar al original");
    } finally {
      setGuardando(false);
      setConfirmarOriginal(false);
    }
  };

  const b = form?.barra;
  const p = form?.portada;
  const cf = form?.como_funciona;
  const pie = form?.pie;
  // Sin ningún botón de ingresar, solo se llega escribiendo /login en la dirección
  const sinIngresar = form && !(b.mostrar && b.ingresar) && !p.boton_ingresar;

  return (
    <DashboardLayout
      menu={SISTEMA_MENU}
      secondaryMenu={SISTEMA_SECONDARY_MENU}
      title="Página de inicio"
      subtitle="Qué se muestra en la página pública y con qué textos"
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
            <p className="text-sm text-slate-600">
              En los textos puedes usar <code className="px-1 rounded bg-slate-100">{"{nombre_sistema}"}</code>,{" "}
              <code className="px-1 rounded bg-slate-100">{"{ayuntamiento}"}</code>,{" "}
              <code className="px-1 rounded bg-slate-100">{"{coordinacion}"}</code> y{" "}
              <code className="px-1 rounded bg-slate-100">{"{gobierno}"}</code>: se cambian solos por los textos
              institucionales.{" "}
              <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-institucional hover:underline">
                Ver la página de inicio <ExternalLink size={12} />
              </a>
            </p>

            {sinIngresar && (
              <Alerta tipo="aviso" icono={<AlertTriangle size={16} />}>
                Ocultaste todos los botones para ingresar. Las personas solo podrán entrar escribiendo{" "}
                <b>/login</b> al final de la dirección del sistema.
              </Alerta>
            )}

            <Section data-tour="barra" title="Barra de navegación" subtitle="La barra blanca de arriba del inicio y del aviso de privacidad.">
              <div className="divide-y divide-slate-100">
                <Opcion etiqueta="Mostrar la barra" valor={b.mostrar} onChange={(v) => poner("barra", "mostrar", v)} />
                <Opcion etiqueta="Logotipo y nombre del sistema" valor={b.nombre} disabled={!b.mostrar} onChange={(v) => poner("barra", "nombre", v)} />
                <Opcion
                  etiqueta="Enlace «Cómo funciona»"
                  ayuda={!cf.mostrar ? "La sección «Cómo funciona» está oculta: el enlace tampoco se muestra." : undefined}
                  valor={b.como_funciona}
                  disabled={!b.mostrar}
                  onChange={(v) => poner("barra", "como_funciona", v)}
                />
                <Opcion etiqueta="Enlace «Aviso de privacidad»" valor={b.aviso} disabled={!b.mostrar} onChange={(v) => poner("barra", "aviso", v)} />
                <Opcion
                  etiqueta="Botón «Consultar folio»"
                  ayuda={!consultaActiva ? "La consulta de folio está apagada en Módulos: no se muestra." : undefined}
                  valor={b.consultar_folio}
                  disabled={!b.mostrar}
                  onChange={(v) => poner("barra", "consultar_folio", v)}
                />
                <Opcion etiqueta="Botón para ingresar al sistema" valor={b.ingresar} disabled={!b.mostrar} onChange={(v) => poner("barra", "ingresar", v)} />
              </div>
              <Texto
                etiqueta="Texto del botón para ingresar"
                valor={b.texto_ingresar}
                max={40}
                disabled={!b.mostrar || !b.ingresar}
                placeholder="Vacío: «Ingresar al sistema»"
                onChange={(v) => poner("barra", "texto_ingresar", v)}
              />
            </Section>

            <Section data-tour="portada" title="Portada" subtitle="El bloque guinda con el nombre del sistema.">
              <div className="divide-y divide-slate-100">
                <Opcion etiqueta="Etiqueta superior" ayuda="La píldora con el nombre del gobierno." valor={p.insignia} onChange={(v) => poner("portada", "insignia", v)} />
                <Opcion etiqueta="Iconos" ayuda="En la etiqueta y en los botones." valor={p.iconos} onChange={(v) => poner("portada", "iconos", v)} />
                <Opcion etiqueta="Logotipo de fondo (marca de agua)" valor={p.marca_agua} onChange={(v) => poner("portada", "marca_agua", v)} />
                <Opcion etiqueta="Botón para ingresar al sistema" valor={p.boton_ingresar} onChange={(v) => poner("portada", "boton_ingresar", v)} />
                <Opcion
                  etiqueta="Botón «Consultar folio»"
                  ayuda={!consultaActiva ? "La consulta de folio está apagada en Módulos: no se muestra." : undefined}
                  valor={p.boton_consultar}
                  onChange={(v) => poner("portada", "boton_consultar", v)}
                />
              </div>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                <div className="sm:col-span-2">
                  <Texto etiqueta="Texto de la etiqueta superior" valor={p.texto_insignia} max={120} disabled={!p.insignia} onChange={(v) => poner("portada", "texto_insignia", v)} />
                  <Texto etiqueta="Título" valor={p.titulo} max={150} onChange={(v) => poner("portada", "titulo", v)} />
                  <Texto etiqueta="Subtítulo" valor={p.subtitulo} max={400} multilinea onChange={(v) => poner("portada", "subtitulo", v)} />
                  <Texto etiqueta="Nota de acceso" valor={p.nota} max={300} onChange={(v) => poner("portada", "nota", v)} />
                </div>
                <Texto
                  etiqueta="Texto del botón para ingresar"
                  valor={p.texto_ingresar}
                  max={40}
                  disabled={!p.boton_ingresar}
                  placeholder="Vacío: «Ingresar al sistema»"
                  onChange={(v) => poner("portada", "texto_ingresar", v)}
                />
                <Texto
                  etiqueta="Texto del botón «Consultar folio»"
                  valor={p.texto_consultar}
                  max={40}
                  disabled={!p.boton_consultar}
                  placeholder="Vacío: «Consultar folio»"
                  onChange={(v) => poner("portada", "texto_consultar", v)}
                />
              </div>
            </Section>

            <Section data-tour="como-funciona" title="Cómo funciona" subtitle="La sección de pasos debajo de la portada.">
              <div className="divide-y divide-slate-100">
                <Opcion etiqueta="Mostrar la sección" valor={cf.mostrar} onChange={(v) => poner("como_funciona", "mostrar", v)} />
                <Opcion etiqueta="Iconos de los pasos" valor={cf.iconos} disabled={!cf.mostrar} onChange={(v) => poner("como_funciona", "iconos", v)} />
                <Opcion etiqueta="Número de paso" ayuda="«Paso 1», «Paso 2»…" valor={cf.numeros} disabled={!cf.mostrar} onChange={(v) => poner("como_funciona", "numeros", v)} />
                <Opcion etiqueta="Nota final" valor={cf.nota} disabled={!cf.mostrar} onChange={(v) => poner("como_funciona", "nota", v)} />
                <Opcion etiqueta="Icono de la nota final" valor={cf.icono_nota} disabled={!cf.mostrar || !cf.nota} onChange={(v) => poner("como_funciona", "icono_nota", v)} />
              </div>
              <Texto etiqueta="Título" valor={cf.titulo} max={150} disabled={!cf.mostrar} onChange={(v) => poner("como_funciona", "titulo", v)} />
              <Texto etiqueta="Subtítulo" valor={cf.subtitulo} max={400} disabled={!cf.mostrar} onChange={(v) => poner("como_funciona", "subtitulo", v)} />
              <Texto etiqueta="Texto de la nota final" valor={cf.texto_nota} max={300} disabled={!cf.mostrar || !cf.nota} onChange={(v) => poner("como_funciona", "texto_nota", v)} />

              <h3 className="mt-5 mb-3 text-sm font-semibold text-slate-800">Pasos</h3>
              <ol className={`space-y-4 ${!cf.mostrar ? "opacity-50 pointer-events-none" : ""}`}>
                {pasos.map((paso, i) => {
                  const { Icono } = ICONOS[paso.icono] || ICONOS.info;
                  return (
                    <li key={i} className="rounded-xl border border-slate-200 p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-10 h-10 shrink-0 rounded-lg flex items-center justify-center bg-institucional/10 text-institucional">
                          <Icono size={20} />
                        </span>
                        <select
                          value={paso.icono}
                          aria-label={`Icono del paso ${i + 1}`}
                          onChange={(e) => ponerPaso(i, { icono: e.target.value })}
                          className={`${inputClass} cursor-pointer`}
                        >
                          {Object.entries(ICONOS).map(([k, ic]) => (
                            <option key={k} value={k}>
                              {ic.label}
                            </option>
                          ))}
                        </select>
                        <div className="flex shrink-0">
                          <button type="button" onClick={() => moverPaso(i, -1)} disabled={i === 0} aria-label={`Subir el paso ${i + 1}`} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30">
                            <ArrowUp size={15} />
                          </button>
                          <button type="button" onClick={() => moverPaso(i, 1)} disabled={i === pasos.length - 1} aria-label={`Bajar el paso ${i + 1}`} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30">
                            <ArrowDown size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => ponerPasos(pasos.filter((_, j) => j !== i))}
                            disabled={pasos.length === 1}
                            aria-label={`Quitar el paso ${i + 1}`}
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <div data-error={errores[`paso.${i}`] ? "" : undefined}>
                        <input
                          value={paso.titulo}
                          maxLength={100}
                          aria-label={`Título del paso ${i + 1}`}
                          onChange={(e) => ponerPaso(i, { titulo: e.target.value })}
                          placeholder="Título del paso"
                          className={`${inputClass} font-semibold`}
                        />
                        {errores[`paso.${i}`] && <AvisoCampo>{errores[`paso.${i}`]}</AvisoCampo>}
                      </div>
                      <textarea
                        value={paso.texto}
                        maxLength={300}
                        rows={2}
                        aria-label={`Texto del paso ${i + 1}`}
                        onChange={(e) => ponerPaso(i, { texto: e.target.value })}
                        placeholder="Texto del paso (vacío: solo el título)"
                        className={inputClass}
                      />
                    </li>
                  );
                })}
              </ol>
              <Boton
                variante="secundario"
                icono={<Plus size={15} />}
                className="mt-4"
                disabled={!cf.mostrar || pasos.length >= MAX_PASOS}
                onClick={() => ponerPasos([...pasos, { icono: "info", titulo: "", texto: "" }])}
              >
                Agregar paso
              </Boton>
              {pasos.length >= MAX_PASOS && <p className="mt-2 text-xs text-slate-500">Máximo {MAX_PASOS} pasos.</p>}
            </Section>

            <Section data-tour="pie" title="Pie de página" subtitle="Los textos del pie se editan en Textos institucionales.">
              <div className="divide-y divide-slate-100">
                <Opcion etiqueta="Logotipos" valor={pie.logos} onChange={(v) => poner("pie", "logos", v)} />
                <Opcion etiqueta="Enlace «Aviso de privacidad»" valor={pie.aviso} onChange={(v) => poner("pie", "aviso", v)} />
                <Opcion etiqueta="Leyenda de derechos (© año)" valor={pie.derechos} onChange={(v) => poner("pie", "derechos", v)} />
              </div>
            </Section>

            <div
              data-tour="guardar"
              className="sticky bottom-4 tarjeta px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-sm text-slate-500">
                {hayCambios
                  ? "Hay cambios sin guardar"
                  : ultimoCambio
                    ? `Último cambio: ${ultimoCambio.por || "—"} · ${fechaHora(ultimoCambio.at)}`
                    : "Se usa la página original"}
              </p>
              <div className="flex flex-wrap gap-2">
                <Boton variante="fantasma" icono={<RotateCcw size={14} />} disabled={guardando || esOriginal} onClick={() => setConfirmarOriginal(true)}>
                  Usar la original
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
          </>
        )}
      </div>

      <ConfirmModal
        open={confirmarOriginal}
        onClose={() => setConfirmarOriginal(false)}
        onConfirm={volverAlOriginal}
        loading={guardando}
        tono="confirmar"
        title="¿Usar la página original?"
        confirmLabel="Usar la original"
        loadingLabel="Regresando..."
      >
        Todo lo que se muestra y sus textos regresan a como venían. Lo que cambiaste se pierde.
      </ConfirmModal>
    </DashboardLayout>
  );
}
