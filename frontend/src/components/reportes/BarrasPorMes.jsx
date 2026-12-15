// src/components/reportes/BarrasPorMes.jsx
// Barras de una sola serie (sin leyenda: el título la nombra).
// Se expone el chart por ref (el PDF del reporte dibuja sus propias gráficas).
import { forwardRef } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { INSTITUCIONAL } from "../../config/colors";
import { colorTema, useTema } from "../../config/tema";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const GUINDA = INSTITUCIONAL.DEFAULT;
// En modo oscuro el guinda se aclara un poco para destacar sobre la tarjeta (≥ 3:1)
const GUINDA_OSCURO = "#D3567A";

// formato: texto del valor en el globo; formatoEje: en las marcas del eje (por omisión, el mismo)
const BarrasPorMes = forwardRef(function BarrasPorMes({ labels, values, formato = (v) => v, formatoEje }, ref) {
  const { activo } = useTema();
  const oscuro = activo === "oscuro";
  const ejes = colorTema("t-slate-500");
  const data = {
    labels,
    datasets: [{
      data: values,
      backgroundColor: oscuro ? GUINDA_OSCURO : GUINDA,
      hoverBackgroundColor: oscuro ? "#E07090" : INSTITUCIONAL.dark,
      borderRadius: { topLeft: 4, topRight: 4 },
      borderSkipped: "bottom",
      maxBarThickness: 32,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#1e293b",
        padding: 10,
        displayColors: false,
        callbacks: { label: (ctx) => formato(ctx.parsed.y) },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { color: colorTema("f-slate-200") },
        ticks: { color: ejes, font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: colorTema("f-slate-100") },
        border: { display: false },
        ticks: { color: ejes, font: { size: 11 }, callback: (v) => (formatoEje || formato)(v), maxTicksLimit: 5, precision: 0 },
      },
    },
  };

  // Texto alternativo: los mismos datos en palabras, para lectores de pantalla
  const resumen = `Gráfica de barras. ${labels.map((l, i) => `${l}: ${formato(values[i])}`).join("; ")}.`;
  return <Bar ref={ref} data={data} options={options} aria-label={resumen} />;
});

export default BarrasPorMes;
