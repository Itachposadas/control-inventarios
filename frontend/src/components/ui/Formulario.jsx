// src/components/ui/Formulario.jsx
// Piezas de formulario: estilo de los campos, campo con etiqueta, área de texto
// y sección (tarjeta con título).
import { Children, cloneElement, isValidElement, useId, useState } from "react";
import { AlertCircle, ChevronDown } from "lucide-react";

// Estilo único de inputs, selects y textareas de todo el sistema
export const inputClass = `
  w-full px-3 py-2 rounded-lg border border-slate-200 bg-white
  text-sm text-slate-800 placeholder-slate-400
  focus:outline-none focus:border-institucional
  focus:ring-2 focus:ring-institucional/15 transition
  disabled:bg-slate-50 disabled:text-slate-600
`;

// plegable: el título se vuelve un botón que abre y cierra el contenido; cerrada
// muestra "resumen" (una línea). Sirve para los pasos ya terminados de un servicio.
// "abiertoInicial" manda cada vez que cambia (p. ej. cuando el paso se termina).
export function Section({
  title, subtitle, children, actions, "data-tour": tour,
  plegable = false, abiertoInicial = true, resumen = null,
}) {
  const idCuerpo = useId();
  const [abierto, setAbierto] = useState(abiertoInicial);
  const [inicialPrevio, setInicialPrevio] = useState(abiertoInicial);
  if (inicialPrevio !== abiertoInicial) {
    setInicialPrevio(abiertoInicial);
    setAbierto(abiertoInicial);
  }
  const visible = !plegable || abierto;

  const textos = (
    <>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {subtitle && visible && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      {resumen && !visible && <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">{resumen}</p>}
    </>
  );

  return (
    <section data-tour={tour} className="bg-white rounded-2xl border border-slate-200
                        shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className={`px-5 py-4 flex items-start justify-between gap-3 ${visible ? "border-b border-slate-100" : ""}`}>
        {plegable ? (
          <button
            type="button"
            onClick={() => setAbierto((a) => !a)}
            aria-expanded={abierto}
            aria-controls={idCuerpo}
            className="group min-w-0 flex-1 flex items-start gap-2 text-left rounded-lg"
          >
            <ChevronDown
              size={18}
              aria-hidden="true"
              className={`mt-0.5 shrink-0 text-slate-400 group-hover:text-institucional transition-transform duration-200
                ${abierto ? "" : "-rotate-90"}`}
            />
            <span className="min-w-0">{textos}</span>
          </button>
        ) : (
          <div>{textos}</div>
        )}
        {actions}
      </div>
      <div id={idCuerpo} hidden={!visible} className="p-5">{children}</div>
    </section>
  );
}

// Etiqueta + campo. "required" agrega el asterisco rojo.
// "error": aviso debajo del campo (ej. cuando se quiso guardar sin llenarlo);
// el borde del campo se pone rojo mientras exista (ver index.css).
// La etiqueta queda ligada al campo (htmlFor/id) aunque el campo esté dentro de
// un envoltorio con ícono: así el lector de pantalla la anuncia y al tocar la
// etiqueta se enfoca el campo. El aviso de error se enlaza con aria-describedby.
export function Field({ label, required = false, error = "", children, className = "" }) {
  const id = useId();
  const idError = `${id}-error`;
  const ligado = { id: null };
  const contenido = ligarCampo(children, { id, error: error ? idError : null }, ligado);
  return (
    <div className={className} data-error={error ? "" : undefined}>
      <label htmlFor={ligado.id || undefined} className="block text-sm font-medium text-slate-700 mb-1">
        {label} {required && <span className="text-red-600" aria-hidden="true">*</span>}
        {required && <span className="sr-only"> (obligatorio)</span>}
      </label>
      {contenido}
      {error && <AvisoCampo id={idError}>{error}</AvisoCampo>}
    </div>
  );
}

// Campos que pueden recibir la etiqueta: los nativos y TextArea
const CAMPOS = new Set(["input", "select", "textarea"]);
const esCampo = (el) => CAMPOS.has(el.type) || el.type === TextArea;

// Busca el primer campo entre los hijos (también dentro de <div>/<span>) y le pone
// el id y los atributos de accesibilidad. Respeta un id que ya traiga.
function ligarCampo(children, { id, error }, ligado) {
  return Children.map(children, (el) => {
    if (ligado.id || !isValidElement(el)) return el;
    if (esCampo(el)) {
      ligado.id = el.props.id || id;
      return cloneElement(el, {
        id: el.props.id || id,
        "aria-invalid": error ? true : el.props["aria-invalid"],
        "aria-describedby": [el.props["aria-describedby"], error].filter(Boolean).join(" ") || undefined,
      });
    }
    if (typeof el.type === "string" && el.props.children) {
      return cloneElement(el, {}, ligarCampo(el.props.children, { id, error }, ligado));
    }
    return el;
  });
}

// Mensaje rojo bajo un campo vacío o inválido
export function AvisoCampo({ children, id }) {
  return (
    <p id={id} role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700 animate-fade-in">
      <AlertCircle size={14} className="shrink-0 mt-px" />
      <span>{children}</span>
    </p>
  );
}

// maxLength: tope de lo que cabe en la columna TEXT de MySQL, con margen para acentos
export function TextArea({ value, onChange, disabled, placeholder, rows = 4, maxLength = 10000, ...accesibilidad }) {
  return (
    <textarea
      {...accesibilidad}
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      placeholder={disabled ? "" : placeholder}
      rows={rows}
      maxLength={maxLength}
      className={`${inputClass} resize-y`}
    />
  );
}
