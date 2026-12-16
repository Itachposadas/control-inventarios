// src/components/servicio/PasoIngreso.jsx
// Paso 2 del servicio en la pantalla del servicio: el formato de ingreso a taller
// ya capturado (se llena en su propia pantalla). En lugar de los 40 conceptos
// con SI/NO se muestra un resumen ("Llegó con 34 de 40 · Faltaron: …") y el
// botón "Ver los 40 conceptos". Ya terminado, el paso queda plegado.
import { useState } from "react";
import { Section, Boton } from "../ui";
import Checklist from "../solicitudes/Checklist";
import { BotonFormato } from "./PasoDiagnostico";
import { descargarIngresoPdf } from "../../utils/pdfs";
import { formatFecha } from "../../config/solicitudes";
import { checklistDe } from "../../utils/catalogos";
import { ChevronDown, ClipboardList } from "lucide-react";

function resumenChecklist(checklist = {}) {
  const conceptos = checklistDe(checklist);
  const total = conceptos.length;
  const llego = conceptos.filter((i) => checklist[i.key] === true).length;
  const faltaron = conceptos.filter((i) => checklist[i.key] === false).map((i) => i.label);
  return { total, llego, faltaron };
}

export default function PasoIngreso({ s, puedeLlenar, onLlenar }) {
  const [verTodos, setVerTodos] = useState(false);
  const capturado = !!s.ingreso_at;
  const terminado = capturado && s.estado !== "ingreso";
  const { total, llego, faltaron } = resumenChecklist(s.checklist);
  const lineaResumen =
    `Llegó con ${llego} de ${total}` +
    (faltaron.length ? ` · Faltaron: ${faltaron.join(", ").toLowerCase()}` : llego === total ? " · Completo" : "");

  return (
    <Section
      title="2. Formato de ingreso a taller"
      subtitle="Accesorios y herramientas con los que llegó la unidad"
      plegable={terminado}
      abiertoInicial={!terminado}
      resumen={terminado && lineaResumen}
      actions={
        capturado ? (
          <BotonFormato listo onClick={() => descargarIngresoPdf(s)} onVer={(v) => descargarIngresoPdf(s, v)} />
        ) : puedeLlenar && s.estado === "ingreso" && (
          <Boton tamano="sm" icono={<ClipboardList size={14} />} onClick={onLlenar}>
            Llenar formato
          </Boton>
        )
      }
    >
      {capturado ? (
        <>
          <p className="text-xs text-slate-500">
            Registrado {formatFecha(s.ingreso_at, true)}
            {s.hoja_no ? ` · Hoja ${s.hoja_no} de ${s.hoja_total}` : ""}
          </p>
          <p className="mt-3 text-sm text-slate-800">
            Llegó con <span className="font-semibold">{llego} de {total}</span> accesorios y herramientas.
          </p>
          {faltaron.length > 0 && (
            <p className="mt-1 text-sm text-slate-600">
              <span className="font-medium text-red-700">Faltaron:</span> {faltaron.join(", ")}.
            </p>
          )}
          <button
            type="button"
            onClick={() => setVerTodos((v) => !v)}
            aria-expanded={verTodos}
            className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-institucional hover:underline rounded"
          >
            <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${verTodos ? "rotate-180" : ""}`} />
            {verTodos ? "Ocultar los conceptos" : `Ver los ${total} conceptos`}
          </button>
          {verTodos && (
            <div className="mt-4">
              <Checklist value={s.checklist} onChange={() => {}} disabled />
            </div>
          )}
          <div className="mt-5">
            <p className="text-xs font-medium text-slate-500">Observaciones</p>
            <p className="mt-1 text-sm text-slate-800 whitespace-pre-line">{s.observaciones_ingreso || "—"}</p>
          </div>
        </>
      ) : (
        <p className="text-sm text-slate-500">
          {s.estado === "diagnostico" ? "Se llena después del diagnóstico." : "Pendiente de llenar."}
        </p>
      )}
    </Section>
  );
}
