// src/components/reportes/BarrasPorMes.jsx
// Barras de una sola serie (sin leyenda: el título la nombra).
// Se expone el chart por ref (el PDF del reporte dibuja sus propias gráficas).
import { forwardRef } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { INSTITUCIONAL } from "../../config/colors";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const GUINDA = INSTITUCIONAL.DEFAULT;

// formato: texto del valor en el globo; formatoEje: en las marcas del eje (por omisión, el mismo)
const BarrasPorMes = forwardRef(function BarrasPorMes({ labels, values, formato = (v) => v, formatoEje }, ref) {
  const data = {
    labels,
    datasets: [{
      data: values,
      backgroundColor: GUINDA,
      hoverBackgroundColor: INSTITUCIONAL.dark,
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
        border: { color: "#e2e8f0" },
        ticks: { color: "#64748b", font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: "#f1f5f9" },
        border: { display: false },
        ticks: { color: "#64748b", font: { size: 11 }, callback: (v) => (formatoEje || formato)(v), maxTicksLimit: 5, precision: 0 },
      },
    },
  };

  // Texto alternativo: los mismos datos en palabras, para lectores de pantalla
  const resumen = `Gráfica de barras. ${labels.map((l, i) => `${l}: ${formato(values[i])}`).join("; ")}.`;
  return <Bar ref={ref} data={data} options={options} aria-label={resumen} />;
});

export default BarrasPorMes;
