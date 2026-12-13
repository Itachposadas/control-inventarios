// src/components/ui/Esqueleto.jsx
// Silueta de un listado mientras carga: tiene la forma de lo que viene (filas de
// tabla o tarjetas), así la pantalla no "salta" al llegar los datos.
//   <Esqueleto tipo="tabla" filas={5} etiqueta="Cargando vehículos" />
// El lector de pantalla anuncia la etiqueta; el pulso se apaga si el sistema
// pide menos movimiento.
const barra = "rounded bg-slate-200/80";

function Fila() {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <div className="flex-1 space-y-2">
        <div className={`${barra} h-3.5 w-2/5`} />
        <div className={`${barra} h-3 w-3/5`} />
      </div>
      <div className={`${barra} hidden sm:block h-3 w-20`} />
      <div className={`${barra} h-3 w-12`} />
    </div>
  );
}

function Tarjeta() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-200/80 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className={`${barra} h-3.5 w-1/3`} />
          <div className={`${barra} h-3 w-1/2`} />
        </div>
      </div>
      <div className={`${barra} h-3 w-4/5`} />
    </div>
  );
}

export default function Esqueleto({ tipo = "tabla", filas = 4, etiqueta = "Cargando" }) {
  const lista = Array.from({ length: filas }, (_, i) => i);
  return (
    <div role="status" aria-live="polite" className="motion-safe:animate-pulse">
      <span className="sr-only">{etiqueta}…</span>
      {tipo === "tarjetas" ? (
        <div className="space-y-3" aria-hidden="true">
          {lista.map((i) => <Tarjeta key={i} />)}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden" aria-hidden="true">
          {lista.map((i) => <Fila key={i} />)}
        </div>
      )}
    </div>
  );
}
