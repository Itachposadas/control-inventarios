// src/components/solicitudes/Badges.jsx
import { ESTADO_STYLES, PRIORIDAD_STYLES } from "../../config/colors";
import { ESTADO_LABEL, ESTADO_DIRECTO_LABEL } from "../../config/solicitudes";
import { prioridadLabel } from "../../utils/catalogos";
import { Insignia } from "../ui";

// modalidad "directa": el registro directo nombra el estado de la unidad
export function EstadoBadge({ estado, modalidad }) {
  const label = (modalidad === "directa" && ESTADO_DIRECTO_LABEL[estado]) || ESTADO_LABEL[estado] || estado;
  return <Insignia tono={ESTADO_STYLES[estado] || "gris"}>{label}</Insignia>;
}

export function PrioridadBadge({ prioridad }) {
  const cfg = PRIORIDAD_STYLES[prioridad] || PRIORIDAD_STYLES.media;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.text}`}>
      <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
      {prioridadLabel(prioridad)}
    </span>
  );
}
