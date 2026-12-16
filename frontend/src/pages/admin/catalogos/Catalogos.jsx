// src/pages/admin/catalogos/Catalogos.jsx
// CATÁLOGOS (solo el superusuario):
//   · Checklist de accesorios y herramientas del formato de ingreso: renombrar,
//     agregar, ordenar y desactivar conceptos (nunca se borran: los servicios
//     anteriores conservan lo que se marcó).
//   · Talleres foráneos, tipos de servicio y prioridades: solo el nombre.
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle, ArrowDown, ArrowUp, CheckCircle2, Loader2, Plus, RotateCcw, Save,
} from "lucide-react";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { Alerta, AvisoCampo, Boton, Section, inputClass } from "../../../components/ui";
import { SISTEMA_MENU, SISTEMA_SECONDARY_MENU } from "../../../config/menus";
import { catalogosApi } from "../../../api/catalogos";
import { actualizarCatalogos, CATALOGOS_ORIGINALES } from "../../../utils/catalogos";
import { fechaHora } from "../../../utils/formato";

// Conceptos que no se pueden desactivar (llevan un dato aparte en el formato)
const FIJOS = new Set(["birlos"]);
const ORIGINALES_CHECKLIST = new Set(CATALOGOS_ORIGINALES.checklist.map((i) => i.key));

const LISTAS = [
  {
    clave: "talleres_foraneos",
    titulo: "Talleres foráneos",
    subtitulo: "Columnas de la orden de reparación en taller foráneo. Solo se cambia el nombre.",
  },
  {
    clave: "tipos_servicio",
    titulo: "Tipos de servicio",
    subtitulo: "Cómo se muestran en los servicios, reportes y PDF. Solo se cambia el nombre.",
  },
  {
    clave: "prioridades",
    titulo: "Prioridades",
    subtitulo: "Cómo se muestran en los servicios. Solo se cambia el nombre.",
  },
];

// Compara sin importar el orden de las claves (el servidor puede devolverlas en otro orden)
const ordenar = (x) =>
  Array.isArray(x)
    ? x.map(ordenar)
    : x && typeof x === "object"
      ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, ordenar(x[k])]))
      : x;
const iguales = (a, b) => JSON.stringify(ordenar(a)) === JSON.stringify(ordenar(b));

export default function Catalogos() {
  const [guardados, setGuardados] = useState(null);
  const [form, setForm] = useState(null);
  const [ultimoCambio, setUltimoCambio] = useState(null);
  const [nuevo, setNuevo] = useState("");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(false);

  const aplicar = (d) => {
    setGuardados(d.catalogos);
    setForm(d.catalogos);
    setUltimoCambio(d.actualizado_at ? { por: d.actualizado_por, at: d.actualizado_at } : null);
  };

  useEffect(() => {
    catalogosApi
      .detalle()
      .then(aplicar)
      .catch((e) => setError(e.message || "No se pudieron cargar los catálogos"));
  }, []);

  const cambiados = useMemo(
    () => (form && guardados ? Object.keys(form).filter((k) => !iguales(form[k], guardados[k])) : []),
    [form, guardados]
  );

  const poner = (clave, valor) => {
    setForm((f) => ({ ...f, [clave]: valor }));
    setErrores({});
    setAviso("");
  };

  // ─── Checklist ───
  const lista = form?.checklist || [];
  const cambiarConcepto = (i, cambios) => poner("checklist", lista.map((c, j) => (j === i ? { ...c, ...cambios } : c)));
  const mover = (i, d) => {
    const copia = [...lista];
    [copia[i], copia[i + d]] = [copia[i + d], copia[i]];
    poner("checklist", copia);
  };
  const agregar = () => {
    const label = nuevo.trim();
    if (!label) return setErrores({ nuevo: "Escribe el nombre del concepto nuevo" });
    if (lista.length >= 100) return setErrores({ nuevo: "Máximo 100 conceptos" });
    poner("checklist", [...lista, { key: `c_${Date.now().toString(36)}`, label, activo: true }]);
    setNuevo("");
  };
  const quitarNuevo = (i) => poner("checklist", lista.filter((_, j) => j !== i));

  const guardar = async () => {
    setError("");
    setAviso("");
    // Nombres vacíos: aviso bajo el campo
    const faltan = {};
    lista.forEach((c, i) => !c.label.trim() && (faltan[`checklist.${i}`] = "Escribe el nombre del concepto"));
    LISTAS.forEach(({ clave }) =>
      Object.entries(form[clave]).forEach(([k, v]) => !v.trim() && (faltan[`${clave}.${k}`] = "Escribe el nombre"))
    );
    if (!lista.some((c) => c.activo)) faltan.nuevo = "Deja al menos un concepto activo";
    if (Object.keys(faltan).length) {
      setErrores(faltan);
      requestAnimationFrame(() => document.querySelector("[data-error] input")?.focus());
      return;
    }
    setGuardando(true);
    try {
      const d = await catalogosApi.guardar(Object.fromEntries(cambiados.map((k) => [k, form[k]])));
      aplicar(d);
      actualizarCatalogos(d.catalogos);
      setAviso("Catálogos guardados. Ya se usan en los formularios y en los PDF que se generen desde ahora.");
    } catch (e) {
      setError(e.message || "No se pudieron guardar los catálogos");
    } finally {
      setGuardando(false);
    }
  };

  // Originales; en el checklist se conservan (desactivados) los conceptos agregados
  // que ya estaban guardados, para que los servicios que los marcaron no los pierdan
  const originalesDe = (clave) =>
    clave !== "checklist"
      ? CATALOGOS_ORIGINALES[clave]
      : [
          ...CATALOGOS_ORIGINALES.checklist,
          ...guardados.checklist.filter((c) => !ORIGINALES_CHECKLIST.has(c.key)).map((c) => ({ ...c, activo: false })),
        ];

  const restaurar = (clave) => (
    <Boton
      tamano="sm"
      variante="fantasma"
      icono={<RotateCcw size={13} />}
      disabled={iguales(form[clave], originalesDe(clave))}
      onClick={() => poner(clave, originalesDe(clave))}
      className="shrink-0"
    >
      Usar los originales
    </Boton>
  );

  return (
    <DashboardLayout
      menu={SISTEMA_MENU}
      secondaryMenu={SISTEMA_SECONDARY_MENU}
      title="Catálogos"
      subtitle="Listas de opciones de los formularios"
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
            <Section
              data-tour="checklist"
              title="Accesorios y herramientas"
              subtitle="Conceptos del formato de ingreso a taller. Los desactivados ya no se piden, pero los servicios anteriores los conservan."
              actions={restaurar("checklist")}
            >
              <ol className="space-y-2">
                {lista.map((c, i) => {
                  const err = errores[`checklist.${i}`];
                  const esNuevo = !ORIGINALES_CHECKLIST.has(c.key) && !guardados.checklist.some((g) => g.key === c.key);
                  return (
                    <li key={c.key} className="flex items-start gap-2" data-error={err ? "" : undefined}>
                      <span className="w-7 pt-2 text-xs font-semibold text-slate-500 tabular-nums text-right shrink-0">
                        {i + 1}.
                      </span>
                      <div className="flex-1 min-w-0">
                        <input
                          value={c.label}
                          onChange={(e) => cambiarConcepto(i, { label: e.target.value })}
                          maxLength={60}
                          aria-label={`Concepto ${i + 1}`}
                          placeholder="Nombre del concepto"
                          className={`${inputClass} ${c.activo ? "" : "text-slate-400 line-through"}`}
                        />
                        {err && <AvisoCampo>{err}</AvisoCampo>}
                      </div>
                      <label
                        className={`pt-2 flex items-center gap-1.5 text-xs shrink-0
                          ${FIJOS.has(c.key) ? "text-slate-400" : "text-slate-600 cursor-pointer"}`}
                        title={FIJOS.has(c.key) ? "Lleva el total de birlos: no se puede desactivar" : undefined}
                      >
                        <input
                          type="checkbox"
                          checked={c.activo}
                          disabled={FIJOS.has(c.key)}
                          onChange={(e) => cambiarConcepto(i, { activo: e.target.checked })}
                          className="accent-institucional"
                        />
                        Activo
                      </label>
                      <div className="flex shrink-0">
                        <button
                          type="button"
                          onClick={() => mover(i, -1)}
                          disabled={i === 0}
                          aria-label={`Subir ${c.label}`}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => mover(i, 1)}
                          disabled={i === lista.length - 1}
                          aria-label={`Bajar ${c.label}`}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <ArrowDown size={15} />
                        </button>
                      </div>
                      {esNuevo && (
                        <button
                          type="button"
                          onClick={() => quitarNuevo(i)}
                          className="pt-2 text-xs font-medium text-red-700 hover:underline shrink-0"
                        >
                          Quitar
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>

              <div className="mt-4 pt-4 border-t border-slate-100" data-error={errores.nuevo ? "" : undefined}>
                <div className="flex gap-2">
                  <input
                    value={nuevo}
                    onChange={(e) => {
                      setNuevo(e.target.value);
                      setErrores({});
                    }}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), agregar())}
                    maxLength={60}
                    aria-label="Concepto nuevo"
                    placeholder="Nombre del concepto nuevo"
                    className={inputClass}
                  />
                  <Boton variante="secundario" icono={<Plus size={15} />} onClick={agregar} className="shrink-0">
                    Agregar
                  </Boton>
                </div>
                {errores.nuevo && <AvisoCampo>{errores.nuevo}</AvisoCampo>}
                <p className="mt-2 text-xs text-slate-500">
                  En el formato se reparten en dos columnas. Los conceptos ya guardados no se borran: desactívalos.
                </p>
              </div>
            </Section>

            {LISTAS.map((l, idx) => (
              <Section
                key={l.clave}
                data-tour={idx === 0 ? "listas" : undefined}
                title={l.titulo}
                subtitle={l.subtitulo}
                actions={restaurar(l.clave)}
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {Object.keys(CATALOGOS_ORIGINALES[l.clave]).map((k) => {
                    const v = form[l.clave][k] ?? "";
                    const err = errores[`${l.clave}.${k}`];
                    return (
                      <div key={k} data-error={err ? "" : undefined}>
                        <input
                          value={v}
                          onChange={(e) => poner(l.clave, { ...form[l.clave], [k]: e.target.value })}
                          maxLength={40}
                          aria-label={`${l.titulo}: ${CATALOGOS_ORIGINALES[l.clave][k]}`}
                          placeholder={CATALOGOS_ORIGINALES[l.clave][k]}
                          className={inputClass}
                        />
                        {err && <AvisoCampo>{err}</AvisoCampo>}
                        {v !== CATALOGOS_ORIGINALES[l.clave][k] && (
                          <p className="mt-1 text-xs text-slate-500">Original: {CATALOGOS_ORIGINALES[l.clave][k]}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Section>
            ))}

            <div
              data-tour="guardar"
              className="sticky bottom-4 tarjeta px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-sm text-slate-500">
                {cambiados.length
                  ? `${cambiados.length} ${cambiados.length === 1 ? "lista con cambios" : "listas con cambios"} sin guardar`
                  : ultimoCambio
                    ? `Último cambio: ${ultimoCambio.por || "—"} · ${fechaHora(ultimoCambio.at)}`
                    : "Se usan los catálogos originales"}
              </p>
              <div className="flex gap-2">
                {cambiados.length > 0 && (
                  <Boton
                    variante="fantasma"
                    onClick={() => { setForm(guardados); setErrores({}); setAviso(""); }}
                    disabled={guardando}
                  >
                    Descartar
                  </Boton>
                )}
                <Boton
                  icono={guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  onClick={guardar}
                  disabled={guardando || !cambiados.length}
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
