// src/components/ui/BotonProgreso.jsx
// Botón primario que muestra el avance de una acción larga (ej. subir una foto).
// Mientras trabaja se llena de izquierda a derecha y dice en qué va.
//
//   progreso = null          → botón normal (muestra children)
//   progreso = "preparando"  → "Preparando…" (paso previo sin porcentaje, ej. comprimir)
//   progreso = 0 … 99        → "Subiendo 45 %" con la barra en ese punto
//   progreso = 100 | "guardando" → "Guardando…" (ya se envió; el servidor está respondiendo)
//
//   <BotonProgreso progreso={progreso} icono={<Camera size={13} />} onClick={…}>Tomar foto</BotonProgreso>
import { Loader2 } from "lucide-react";

const TAMANOS = {
  sm: "gap-1.5 px-3 py-1.5 text-xs rounded-lg",
  md: "gap-1.5 px-4 py-2 text-sm rounded-lg",
};

function describir(progreso) {
  if (progreso === "preparando") return { texto: "Preparando…", ancho: 0, indeterminado: true };
  if (progreso === "guardando" || progreso >= 100) return { texto: "Guardando…", ancho: 100, indeterminado: true };
  const n = Math.max(0, Math.round(Number(progreso) || 0));
  return { texto: `Subiendo ${n} %`, ancho: n, indeterminado: false };
}

export default function BotonProgreso({
  progreso = null,
  tamano = "sm",
  icono = null,
  className = "",
  disabled = false,
  children,
  ...props
}) {
  const trabajando = progreso !== null && progreso !== undefined;
  const estado = trabajando ? describir(progreso) : null;

  return (
    <button
      type="button"
      disabled={disabled || trabajando}
      aria-busy={trabajando || undefined}
      className={`relative overflow-hidden inline-flex items-center justify-center font-semibold transition
        disabled:cursor-not-allowed text-white
        ${trabajando
          ? "bg-institucional"
          : "bg-institucional hover:bg-institucional-dark disabled:bg-slate-300"}
        ${TAMANOS[tamano] || TAMANOS.sm} ${className}`}
      {...props}
    >
      {trabajando && (
        <span
          aria-hidden
          className={`absolute inset-y-0 left-0 bg-white/25
            transition-[width] duration-200 ease-out motion-reduce:transition-none
            ${estado.indeterminado ? "animate-pulse" : ""}`}
          style={{ width: `${estado.indeterminado ? 100 : estado.ancho}%` }}
        />
      )}
      <span className="relative inline-flex items-center gap-1.5 tabular-nums">
        {trabajando ? <Loader2 size={13} className="animate-spin" aria-hidden /> : icono}
        {trabajando ? estado.texto : children}
      </span>
    </button>
  );
}
