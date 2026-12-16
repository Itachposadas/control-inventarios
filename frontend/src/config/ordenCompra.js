// src/config/ordenCompra.js
// "Datos del cliente" de toda orden de compra (se muestran al atenderla y en el
// PDF). Salen de los textos institucionales que cambia el superusuario.
export const datosCliente = (t) => ({
  nombre: t.municipio,
  direccion: t.direccion,
  municipio: `${t.localidad} C.P. ${t.codigo_postal}`,
  telefono: t.telefono,
});

// Titular original: solo se usa si no se pudo consultar al servidor.
// El vigente lo registra administración en "Coordinación" (ver utils/titular.js).
export const AUTORIZA = {
  nombre: "C. Tiburcio Monroy Yáñez",
  cargo: "Coordinador de Parque Vehicular",
};
