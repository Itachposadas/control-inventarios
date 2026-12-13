// src/components/ui/Dato.jsx
// Etiqueta y valor en una cajita gris, dentro de un <dl>. El tamaño del valor lo
// pone el <dl> (text-xs o text-sm).
//   <Dato etiqueta="Folio del servicio" valor="SOL-2026-0005" mono />
//   <Dato etiqueta="Diagnóstico" valor={texto} largo />   (párrafo, hasta 4 líneas)
export default function Dato({ etiqueta, valor, mono = false, largo = false, vacio = "—" }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2 min-w-0">
      <dt className="text-xs text-slate-500">{etiqueta}</dt>
      <dd
        className={`mt-0.5 text-slate-800 break-words ${largo ? "whitespace-pre-line line-clamp-4" : "font-semibold"} ${
          mono ? "font-mono" : ""
        }`}
      >
        {valor || vacio}
      </dd>
    </div>
  );
}
