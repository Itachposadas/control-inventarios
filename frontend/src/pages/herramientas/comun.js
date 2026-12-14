// src/pages/herramientas/comun.js
// Piezas compartidas por las partes de "Préstamo de herramientas".

export const card = "tarjeta";

// "1 pieza", "3 piezas"
export const piezas = (n) => `${n} pieza${n === 1 ? "" : "s"}`;

// "Luis (2), Pepe (1)"
export const quienLaTiene = (h) => h.en_uso.map((e) => `${e.mecanico} (${e.cantidad})`).join(", ");
