// src/pages/admin/colores/Colores.jsx
// COLORES DEL SISTEMA (solo el superusuario): color principal (botones, menú,
// portada), sus tonos oscuro y claro, y el fondo de las pantallas. La vista
// previa usa los componentes reales con los colores elegidos antes de guardar.
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle, Bell, Car, CheckCircle2, ClipboardList, Home, Loader2, RotateCcw, Save, Settings, XCircle,
} from "lucide-react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { Alerta, Boton, Section, inputClass } from "../../../components/ui";
import ConfirmModal from "../../../components/ConfirmModal";
import { SISTEMA_MENU, SISTEMA_SECONDARY_MENU } from "../../../config/menus";
import { coloresApi } from "../../../api/colores";
import {
  COLORES_ORIGINALES, actualizarColores, contraste, derivar, esFondoClaro, esHex, variablesCss,
} from "../../../utils/colores";
import { useTema } from "../../../config/tema";
import { useTextos } from "../../../utils/textos";
import { fechaHora } from "../../../utils/formato";

// Combinaciones listas (todas con texto blanco legible encima)
const PRINCIPALES = [
  { nombre: "Guinda (original)", hex: COLORES_ORIGINALES.principal },
  { nombre: "Rojo", hex: "#B91C1C" },
  { nombre: "Café", hex: "#92400E" },
  { nombre: "Verde", hex: "#15803D" },
  { nombre: "Verde azulado", hex: "#0F766E" },
  { nombre: "Azul", hex: "#1D4ED8" },
  { nombre: "Azul marino", hex: "#1E3A8A" },
  { nombre: "Morado", hex: "#6D28D9" },
  { nombre: "Gris oscuro", hex: "#334155" },
];
const FONDOS = [
  { nombre: "Gris claro (original)", hex: COLORES_ORIGINALES.fondo },
  { nombre: "Blanco", hex: "#FFFFFF" },
  { nombre: "Gris azulado", hex: "#F1F5F9" },
  { nombre: "Crema", hex: "#FAF7F2" },
];

const mismo = (a, b) => a.toUpperCase() === b.toUpperCase();

// Selector de color: muestra + campo #RRGGBB (se aplica al escribir uno válido)
function SelectorColor({ etiqueta, valor, onChange, ayuda }) {
  const [texto, setTexto] = useState(valor);
  const [previo, setPrevio] = useState(valor);
  if (previo !== valor) {
    setPrevio(valor);
    setTexto(valor);
  }
  return (
    <div>
      <span className="block text-sm font-medium text-slate-700 mb-1">{etiqueta}</span>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={valor}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label={`${etiqueta}: elegir`}
          className="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
        />
        <input
          value={texto}
          maxLength={7}
          aria-label={`${etiqueta}: código`}
          spellCheck={false}
          onChange={(e) => {
            const v = e.target.value.trim().startsWith("#") ? e.target.value.trim() : `#${e.target.value.trim()}`;
            setTexto(v.toUpperCase());
            if (esHex(v)) onChange(v.toUpperCase());
          }}
          className={`${inputClass} font-mono uppercase max-w-[9rem]`}
        />
      </div>
      {ayuda && <p className="mt-1 text-xs text-slate-500">{ayuda}</p>}
    </div>
  );
}

// Indicador de contraste (WCAG AA)
function Contraste({ texto, razon, minimo }) {
  const ok = razon >= minimo;
  return (
    <p className={`flex items-center gap-1.5 text-xs ${ok ? "text-emerald-700" : "text-red-700"}`}>
      {ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
      {texto}: {razon.toFixed(1)}:1 {ok ? "· se lee bien" : `· muy bajo (mínimo ${minimo}:1)`}
    </p>
  );
}

// Muestra del sistema con los colores elegidos (variables CSS solo dentro del recuadro)
function VistaPrevia({ c }) {
  const { activo } = useTema();
  const tx = useTextos();
  const vars = variablesCss(c, activo === "oscuro");
  const menu = [
    { icono: <Home size={15} />, texto: "Inicio", activo: true },
    { icono: <ClipboardList size={15} />, texto: "Servicios" },
    { icono: <Car size={15} />, texto: "Vehículos" },
    { icono: <Settings size={15} />, texto: "Configuración" },
  ];
  return (
    <div style={vars} className="rounded-xl border border-slate-200 bg-fondo p-3 sm:p-4 space-y-4">
      {/* Portada pública */}
      <div
        className="rounded-lg px-5 py-6 text-center text-white"
        style={{
          backgroundColor: c.principal,
          backgroundImage: "radial-gradient(120% 100% at 50% 0%, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.42) 100%)",
        }}
      >
        <p className="text-[11px] font-semibold uppercase tracking-wide text-white/80">Página de inicio</p>
        <p className="mt-1 text-lg font-bold leading-tight">{tx.nombre_sistema}</p>
        <span className="mt-3 inline-flex rounded-md bg-white px-3 py-1.5 text-xs font-bold text-institucional">
          Ingresar al sistema
        </span>
      </div>

      {/* Pantalla del sistema */}
      <div className="grid grid-cols-[9.5rem_1fr] gap-3">
        <nav className="rounded-lg border border-slate-200 bg-white p-2 space-y-0.5">
          {menu.map((m) => (
            <span
              key={m.texto}
              className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs
                ${m.activo ? "bg-institucional/10 text-institucional font-semibold" : "text-slate-600"}`}
            >
              {m.icono}
              {m.texto}
            </span>
          ))}
        </nav>
        <div className="min-w-0 space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2">
            <span className="text-sm font-semibold text-slate-900">Servicios</span>
            <span className="relative text-slate-500">
              <Bell size={16} />
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-institucional" />
            </span>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-3">
            <p className="text-xs text-slate-600">
              Servicio <span className="font-semibold text-institucional">#2026-014</span> ·{" "}
              <span className="underline text-institucional">Ver detalle</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Boton tamano="sm">Guardar</Boton>
              <Boton tamano="sm" variante="contorno">Descargar PDF</Boton>
              <span className="inline-flex items-center rounded-lg bg-institucional-dark px-3 text-xs font-semibold text-white">
                Al pasar el mouse
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
              <span className="rounded-full bg-institucional/10 px-2 py-0.5 font-semibold text-institucional">En taller</span>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" defaultChecked className="accent-institucional" /> Casilla
              </label>
              <span className="h-1.5 w-20 rounded-full bg-slate-200 overflow-hidden">
                <span className="block h-full w-3/5 rounded-full bg-institucional-light" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Colores() {
  const [guardados, setGuardados] = useState(null);
  const [form, setForm] = useState(null);
  const [automatico, setAutomatico] = useState(true);
  const [ultimoCambio, setUltimoCambio] = useState(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [confirmarOriginal, setConfirmarOriginal] = useState(false);

  const aplicar = (d) => {
    setGuardados(d.colores);
    setForm(d.colores);
    const tonos = derivar(d.colores.principal);
    setAutomatico(mismo(tonos.principal_oscuro, d.colores.principal_oscuro) && mismo(tonos.principal_claro, d.colores.principal_claro));
    setUltimoCambio(d.actualizado_at ? { por: d.actualizado_por, at: d.actualizado_at } : null);
    actualizarColores(d.colores);
  };

  useEffect(() => {
    coloresApi
      .detalle()
      .then(aplicar)
      .catch((e) => setError(e.message || "No se pudieron cargar los colores"));
  }, []);

  const hayCambios = useMemo(
    () => form && guardados && Object.keys(form).some((k) => !mismo(form[k], guardados[k])),
    [form, guardados]
  );
  const esOriginal = guardados && Object.keys(COLORES_ORIGINALES).every((k) => mismo(guardados[k], COLORES_ORIGINALES[k]));

  const poner = (cambios) => {
    setForm((f) => {
      const n = { ...f, ...cambios };
      return cambios.principal && automatico ? { ...n, ...derivar(cambios.principal) } : n;
    });
    setAviso("");
    setError("");
  };

  const cPrincipal = form ? contraste(form.principal, "#FFFFFF") : 0;
  const cOscuro = form ? contraste(form.principal_oscuro, "#FFFFFF") : 0;
  const fondoOk = form ? esFondoClaro(form.fondo) : true;
  const valido = cPrincipal >= 4.5 && cOscuro >= 4.5 && fondoOk;

  const guardar = async () => {
    setError("");
    setAviso("");
    setGuardando(true);
    try {
      aplicar(await coloresApi.guardar(form));
      setAviso("Colores guardados. Ya se ven en todo el sistema y en la página de inicio.");
    } catch (e) {
      setError(e.message || "No se pudieron guardar los colores");
    } finally {
      setGuardando(false);
    }
  };

  const volverAlOriginal = async () => {
    setGuardando(true);
    try {
      aplicar(await coloresApi.original());
      setAviso("Se regresaron los colores originales.");
    } catch (e) {
      setError(e.message || "No se pudieron regresar los colores originales");
    } finally {
      setGuardando(false);
      setConfirmarOriginal(false);
    }
  };

  return (
    <DashboardLayout
      menu={SISTEMA_MENU}
      secondaryMenu={SISTEMA_SECONDARY_MENU}
      title="Colores"
      subtitle="Color principal y fondo de todo el sistema"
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
            <div className="space-y-5 min-w-0">
              <Section
                data-tour="principal"
                title="Color principal"
                subtitle="Botones, menú, enlaces, portada del inicio y pantalla de bienvenida."
              >
                <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Colores listos">
                  {PRINCIPALES.map((p) => (
                    <button
                      key={p.hex}
                      type="button"
                      onClick={() => poner({ principal: p.hex })}
                      title={p.nombre}
                      aria-label={p.nombre}
                      aria-pressed={mismo(form.principal, p.hex)}
                      className={`h-9 w-9 rounded-full border-2 transition active:scale-[0.94]
                        ${mismo(form.principal, p.hex) ? "border-slate-900 ring-2 ring-offset-2 ring-slate-400" : "border-white shadow"}`}
                      style={{ backgroundColor: p.hex }}
                    />
                  ))}
                </div>
                <SelectorColor etiqueta="Color principal" valor={form.principal} onChange={(v) => poner({ principal: v })} />
                <div className="mt-2">
                  <Contraste texto="Texto blanco sobre el color principal" razon={cPrincipal} minimo={4.5} />
                </div>

                <label className="mt-5 flex items-start gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={automatico}
                    onChange={(e) => {
                      setAutomatico(e.target.checked);
                      if (e.target.checked) setForm((f) => ({ ...f, ...derivar(f.principal) }));
                    }}
                    className="mt-0.5 accent-institucional"
                  />
                  <span>
                    Calcular solos el tono oscuro y el claro
                    <span className="block text-xs text-slate-500">
                      El oscuro se usa al pasar el mouse sobre los botones; el claro, en barras y degradados.
                    </span>
                  </span>
                </label>
                {!automatico && (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <SelectorColor etiqueta="Tono oscuro" valor={form.principal_oscuro} onChange={(v) => poner({ principal_oscuro: v })} />
                      <div className="mt-2">
                        <Contraste texto="Texto blanco encima" razon={cOscuro} minimo={4.5} />
                      </div>
                    </div>
                    <SelectorColor etiqueta="Tono claro" valor={form.principal_claro} onChange={(v) => poner({ principal_claro: v })} />
                  </div>
                )}
              </Section>

              <Section data-tour="fondo" title="Fondo de las pantallas" subtitle="El color detrás de las tarjetas. Debe ser claro.">
                <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Fondos listos">
                  {FONDOS.map((f) => (
                    <button
                      key={f.hex}
                      type="button"
                      onClick={() => poner({ fondo: f.hex })}
                      title={f.nombre}
                      aria-label={f.nombre}
                      aria-pressed={mismo(form.fondo, f.hex)}
                      className={`h-9 w-9 rounded-full border-2 transition active:scale-[0.94]
                        ${mismo(form.fondo, f.hex) ? "border-slate-900 ring-2 ring-offset-2 ring-slate-400" : "border-slate-200"}`}
                      style={{ backgroundColor: f.hex }}
                    />
                  ))}
                </div>
                <SelectorColor etiqueta="Fondo" valor={form.fondo} onChange={(v) => poner({ fondo: v })} />
                {!fondoOk && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-red-700">
                    <XCircle size={14} /> Muy oscuro: los textos del sistema no se leerían. Elige uno más claro.
                  </p>
                )}
                <p className="mt-3 text-xs text-slate-500">
                  En modo oscuro el sistema usa su propio fondo oscuro; el color principal se aclara solo para que se lea.
                </p>
              </Section>
            </div>

            <div data-tour="vista-previa" className="xl:sticky xl:top-4 min-w-0">
              <h2 className="mb-2 text-sm font-semibold text-slate-700">Vista previa</h2>
              <VistaPrevia c={form} />
              <p className="mt-2 text-xs text-slate-500">
                Así se verán el inicio y las pantallas del sistema. Nada cambia para los demás hasta que guardes.
              </p>
            </div>
          </div>
        )}

        {form && (
          <div
            data-tour="guardar"
            className="sticky bottom-4 tarjeta px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <p className="text-sm text-slate-500">
              {!valido
                ? "Corrige los colores marcados en rojo para poder guardar"
                : hayCambios
                  ? "Hay cambios sin guardar"
                  : ultimoCambio
                    ? `Último cambio: ${ultimoCambio.por || "—"} · ${fechaHora(ultimoCambio.at)}`
                    : "Se usan los colores originales"}
            </p>
            <div className="flex flex-wrap gap-2">
              <Boton variante="fantasma" icono={<RotateCcw size={14} />} disabled={guardando || esOriginal} onClick={() => setConfirmarOriginal(true)}>
                Usar los originales
              </Boton>
              {hayCambios && (
                <Boton
                  variante="fantasma"
                  disabled={guardando}
                  onClick={() => aplicar({ colores: guardados, actualizado_at: ultimoCambio?.at, actualizado_por: ultimoCambio?.por })}
                >
                  Descartar
                </Boton>
              )}
              <Boton
                icono={guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                onClick={guardar}
                disabled={guardando || !hayCambios || !valido}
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
        title="¿Usar los colores originales?"
        confirmLabel="Usar los originales"
        loadingLabel="Regresando..."
      >
        El sistema regresa al guinda institucional y al fondo gris claro.
      </ConfirmModal>
    </DashboardLayout>
  );
}
