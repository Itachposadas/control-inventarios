// src/utils/cuentasPdf.js
// PDF con las cuentas y sus contraseñas temporales (Usuarios › Restablecer
// contraseñas, solo superusuario). Las contraseñas no se guardan en ningún otro
// lado: este documento es la única copia y es confidencial.
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { MARGEN, GRIS, logos, pie } from "./pdfComun";
import { textos } from "./textos";

const NEGRO = [0, 0, 0];
const FUENTE = "helvetica";
const ROL = { admin: "Administración", mecanico: "Coordinación", area: "Área" };
const ORDEN = ["admin", "mecanico", "area"];

/** @param {Array} cuentas  [{username, nombre_completo, role, area, password}] */
export async function descargarCuentasPdf(cuentas, { misma = false } = {}) {
  const doc = new jsPDF({ unit: "mm", format: "letter" });
  const ancho = doc.internal.pageSize.getWidth();
  const util = ancho - MARGEN * 2;
  const texto = (t, x, y, { negrita = false, tam = 9.5, color = NEGRO, alinear = "left" } = {}) => {
    doc.setFont(FUENTE, negrita ? "bold" : "normal");
    doc.setFontSize(tam);
    doc.setTextColor(...color);
    doc.text(t ?? "", x, y, { align: alinear });
  };

  await logos(doc);
  texto(textos().municipio.toUpperCase(), ancho / 2, 37.5, { negrita: true, tam: 10, alinear: "center" });
  texto(textos().nombre_sistema.toUpperCase(), ancho / 2, 42.5, { tam: 9, color: GRIS, alinear: "center" });
  texto("CUENTAS Y CONTRASEÑAS TEMPORALES", ancho / 2, 50, { negrita: true, tam: 14, alinear: "center" });
  texto("DOCUMENTO CONFIDENCIAL", ancho / 2, 55.5, { negrita: true, tam: 9, alinear: "center" });

  const indicaciones = [
    `Dirección del sistema: ${window.location.origin}`,
    "Cada contraseña es temporal: al iniciar sesión por primera vez, el sistema pide cambiarla por una propia.",
    "Entregue a cada área solo su renglón. Las contraseñas anteriores ya no funcionan.",
  ];
  if (misma) indicaciones.push("Todas las cuentas tienen la misma contraseña temporal: pida que la cambien lo antes posible.");
  doc.setFont(FUENTE, "normal");
  doc.setFontSize(9);
  let y = 63;
  indicaciones.forEach((l) => {
    const renglones = doc.splitTextToSize(`• ${l}`, util);
    doc.text(renglones, MARGEN, y);
    y += renglones.length * 4.4;
  });

  const filas = [...cuentas]
    .sort((a, b) => ORDEN.indexOf(a.role) - ORDEN.indexOf(b.role) || (a.area || "").localeCompare(b.area || "", "es") || a.username.localeCompare(b.username))
    .map((c, i) => [i + 1, ROL[c.role] || c.role, c.area || c.nombre_completo || "—", c.username, c.password]);

  autoTable(doc, {
    startY: y + 2,
    theme: "grid",
    margin: { left: MARGEN, right: MARGEN, bottom: 20 },
    head: [["#", "ROL", "ÁREA / NOMBRE", "USUARIO", "CONTRASEÑA TEMPORAL"]],
    body: filas,
    styles: { font: FUENTE, fontSize: 9, textColor: NEGRO, lineColor: NEGRO, lineWidth: 0.2, cellPadding: 1.8, valign: "middle" },
    headStyles: { fillColor: [255, 255, 255], textColor: NEGRO, fontStyle: "bold", halign: "center" },
    columnStyles: {
      0: { halign: "right", cellWidth: 9 },
      1: { cellWidth: 30 },
      3: { cellWidth: 42 },
      4: { font: "courier", fontStyle: "bold", fontSize: 10.5, cellWidth: 44 },
    },
  });

  pie(doc);
  const fecha = new Date().toISOString().slice(0, 10);
  doc.save(`cuentas-contrasenas-temporales-${fecha}.pdf`);
}
