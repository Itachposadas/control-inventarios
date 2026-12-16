// src/utils/ingresoPdf.js
// "FORMATO DE INGRESO A TALLER" tal cual el formato del municipio (en blanco y
// negro, letra tipo Times, como la orden de compra): fecha de ingreso y hoja;
// datos del vehículo/maquinaria; accesorios y herramientas (SI/NO en dos
// columnas); observaciones; quién solicitó y quién autoriza (sin firmas).
// Lleva el dibujo del carro del papel.
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { MARGEN, aFecha, logos, pie, cargarImagen } from "./pdfComun";
import { autorizaEn } from "./titular";
import { checklistDe, columnasChecklist } from "./catalogos";

const NEGRO = [0, 0, 0];
const GRIS = [120, 120, 120];
const FUENTE = "times";

/** @param {object} s  servicio tal como lo regresa /api/solicitudes/<id> */
// ventana: pestaña ya abierta donde mostrarlo (Ver); sin ella, se descarga
export async function descargarIngresoPdf(s, ventana) {
  // Titular de la coordinación vigente en la fecha del documento
  const autoriza = await autorizaEn(s.fecha_ingreso);
  const doc = new jsPDF({ unit: "mm", format: "letter" });
  const ancho = doc.internal.pageSize.getWidth();
  const limite = doc.internal.pageSize.getHeight() - 18; // arriba del pie
  const der = ancho - MARGEN;
  const util = ancho - MARGEN * 2;
  const ing = s.ingreso || {};
  const p = s.peticion || {};
  const checklist = s.checklist || {};

  const texto = (t, x, y, { negrita = true, tam = 10.5, alinear = "left" } = {}) => {
    doc.setFont(FUENTE, negrita ? "bold" : "normal");
    doc.setFontSize(tam);
    doc.setTextColor(...NEGRO);
    doc.text(t ?? "", x, y, { align: alinear });
  };
  const linea = (x1, y1, x2, y2, grosor = 0.3) => {
    doc.setDrawColor(...NEGRO);
    doc.setLineWidth(grosor);
    doc.line(x1, y1, x2, y2);
  };
  // Etiqueta y su valor enseguida, en letra normal
  const campo = (etiqueta, valor, x, y, maxAncho) => {
    texto(etiqueta, x, y, { negrita: false });
    const w = doc.getTextWidth(etiqueta) + 1.5;
    doc.setFont(FUENTE, "normal");
    texto(doc.splitTextToSize(String(valor || ""), Math.max(10, maxAncho - w))[0] || "", x + w, y, { negrita: false });
  };
  // Valor sobre una línea para llenar ("__/__/____", "Hoja no. __ de __")
  const hueco = (valor, x, y, largo) => {
    linea(x, y + 0.8, x + largo, y + 0.8, 0.25);
    texto(String(valor ?? ""), x + largo / 2, y - 0.3, { negrita: false, alinear: "center" });
    return x + largo;
  };

  // ─── Encabezado ───
  await logos(doc); // incluye la línea amarilla bajo los logotipos
  const carro = await cargarImagen("/formato-ingreso-carro.png");
  if (carro) {
    const anchoCarro = 42;
    doc.addImage(carro.dataUrl, "PNG", MARGEN + 2, 33, anchoCarro, anchoCarro / carro.ratio);
  }
  texto("FORMATO DE INGRESO A TALLER", ancho / 2, 38, { tam: 13, alinear: "center" });
  doc.setFont(FUENTE, "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...GRIS);
  doc.text(s.folio || "", der, 38, { align: "right" });

  // Fecha de ingreso y hoja, alineadas a la derecha
  const f = s.fecha_ingreso ? aFecha(s.fecha_ingreso) : null;
  const dd = f ? String(f.getDate()).padStart(2, "0") : "";
  const mm = f ? String(f.getMonth() + 1).padStart(2, "0") : "";
  const aa = f ? String(f.getFullYear()) : "";
  let y = 45;
  texto("FECHA DE INGRESO:", der - 54, y, { alinear: "right" });
  let x = hueco(dd, der - 52, y, 10);
  texto("/", x + 1, y);
  x = hueco(mm, x + 3, y, 12);
  texto("/", x + 1, y);
  hueco(aa, x + 3, y, der - x - 3);
  y = 50.5;
  texto("Hoja no.", der - 31, y, { alinear: "right" });
  x = hueco(s.hoja_no, der - 29.5, y, 11);
  texto("de", x + 1.5, y);
  hueco(s.hoja_total, x + 6.5, y, der - x - 6.5);

  // ─── Datos del vehículo/maquinaria ───
  y = 55;
  const fila = 5.2;
  const mitad = MARGEN + util * 0.5;
  doc.setDrawColor(...NEGRO);
  doc.setLineWidth(0.35);
  doc.rect(MARGEN, y, util, 6 + fila * 4);
  texto("DATOS DEL VEHICULO/MAQUINARIA", ancho / 2, y + 4.4, { tam: 10, alinear: "center" });
  y += 6;
  for (let i = 0; i < 4; i++) linea(MARGEN, y + fila * i, der, y + fila * i, 0.25);
  linea(mitad, y + fila, mitad, y + fila * 4, 0.25);
  const yy = (i) => y + fila * i + 3.8;
  campo("Área Asignada:", ing.area || s.vehiculo?.area, MARGEN + 1.5, yy(0), util - 3);
  [["Marca:", ing.marca], ["Modelo:", ing.modelo], ["Color:", ing.color]].forEach(([e, v], i) =>
    campo(e, v, MARGEN + 1.5, yy(i + 1), mitad - MARGEN - 3)
  );
  [
    ["No. Inventario:", ing.no_inventario || s.vehiculo?.noInventario],
    ["No. De serie:", ing.serie],
    ["Placas:", ing.placas || s.vehiculo?.placas],
  ].forEach(([e, v], i) => campo(e, v, mitad + 1.5, yy(i + 1), der - mitad - 3));
  y += fila * 4;

  // ─── Accesorios y herramientas: SI / NO en dos columnas ───
  const marca = (key, si) => (checklist[key] === si ? "X" : "");
  const etiqueta = (item) =>
    item.key === "birlos"
      ? `TOTAL DE NUMERO DE BIRLOS${s.total_birlos != null ? `: ${s.total_birlos}` : ""}`
      : item.label.toUpperCase();
  const [izquierda, derecha] = columnasChecklist(checklistDe(checklist));
  const cuerpo = izquierda.map((a, i) => {
    const b = derecha[i];
    return [etiqueta(a), marca(a.key, true), marca(a.key, false), b ? etiqueta(b) : "", b ? marca(b.key, true) : "", b ? marca(b.key, false) : ""];
  });
  const marcaCol = 9;
  const descCol = util / 2 - marcaCol * 2;
  autoTable(doc, {
    startY: y,
    theme: "grid",
    margin: { left: MARGEN, right: MARGEN },
    head: [
      [{ content: "ACCESORIOS Y HERRAMIENTAS", colSpan: 6, styles: { fontSize: 10 } }],
      ["DESCRIPCIÓN", "SI", "NO", "DESCRIPCIÓN", "SI", "NO"],
    ],
    body: cuerpo,
    styles: {
      font: FUENTE, fontSize: 8.5, textColor: NEGRO, lineColor: NEGRO, lineWidth: 0.25,
      cellPadding: { top: 0.4, bottom: 0.4, left: 1.5, right: 1.5 }, minCellHeight: 4.6, valign: "middle",
    },
    headStyles: { fillColor: [255, 255, 255], textColor: NEGRO, fontStyle: "bold", fontSize: 9, halign: "center" },
    columnStyles: {
      0: { cellWidth: descCol }, 1: { cellWidth: marcaCol, halign: "center", fontStyle: "bold" },
      2: { cellWidth: marcaCol, halign: "center", fontStyle: "bold" },
      3: { cellWidth: descCol }, 4: { cellWidth: marcaCol, halign: "center", fontStyle: "bold" },
      5: { cellWidth: marcaCol, halign: "center", fontStyle: "bold" },
    },
  });
  y = doc.lastAutoTable.finalY;

  // ─── Observaciones (renglones) ───
  const alto = 5.5;
  doc.setFont(FUENTE, "normal");
  doc.setFontSize(10);
  const lineas = doc.splitTextToSize(s.observaciones_ingreso || "", util - 6);
  const n = Math.max(3, lineas.length);
  if (y + 6 + alto * n > limite) {
    doc.addPage();
    y = 20;
  }
  doc.setDrawColor(...NEGRO);
  doc.setLineWidth(0.35);
  doc.rect(MARGEN, y, util, 6 + alto * n);
  texto("OBSERVACIONES:", ancho / 2, y + 4.4, { tam: 10, alinear: "center" });
  lineas.forEach((l, i) => texto(l, MARGEN + 3, y + 6 + alto * i + 4, { negrita: false, tam: 10 }));
  y += 6 + alto * n;

  // ─── Área y autorización (sin firmas) ───
  if (y + 16 > limite) {
    doc.addPage();
    y = 20;
  }
  y += 7;
  texto("Área (solicitó):", MARGEN, y, { tam: 10 });
  texto([p.solicitante_nombre, s.ingreso?.area || s.vehiculo?.area].filter(Boolean).join(" — ") || "—",
    MARGEN + 30, y, { negrita: false, tam: 10 });
  texto("Autorizó:", MARGEN, y + 5.5, { tam: 10 });
  texto(`${autoriza.nombre}, ${autoriza.cargo}`, MARGEN + 30, y + 5.5, { negrita: false, tam: 10 });

  pie(doc);
  if (ventana) ventana.location.href = doc.output("bloburl");
  else doc.save(`ingreso_${s.folio || s.id}.pdf`);
}
