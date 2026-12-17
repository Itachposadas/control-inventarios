// src/config/aviso.js
// Opciones de presentación del aviso de privacidad (las mismas que valida
// backend/aviso.py). Solo letras que ya traen las computadoras o el propio
// sistema (Inter): no se descargan fuentes de internet. En un celular que no
// tenga alguna, se usa una parecida.
export const FUENTES = [
  { value: "inter", label: "Inter (la del sistema)", css: '"Inter", system-ui, sans-serif' },
  { value: "arial", label: "Arial", css: "Arial, Helvetica, sans-serif" },
  { value: "verdana", label: "Verdana", css: "Verdana, Geneva, sans-serif" },
  { value: "tahoma", label: "Tahoma", css: "Tahoma, Geneva, sans-serif" },
  { value: "trebuchet", label: "Trebuchet MS", css: '"Trebuchet MS", Helvetica, sans-serif' },
  { value: "georgia", label: "Georgia", css: 'Georgia, "Times New Roman", serif' },
  { value: "times", label: "Times New Roman", css: '"Times New Roman", Times, serif' },
];

export const TAMANOS_TEXTO = [14, 15, 16, 17, 18, 20];
export const TAMANOS_TITULO = [16, 18, 20, 22, 24];
export const ALINEACIONES = [
  { value: "izquierda", label: "A la izquierda" },
  { value: "justificado", label: "Justificado" },
];

export const cssFuente = (valor) => (FUENTES.find((f) => f.value === valor) || FUENTES[0]).css;
