// src/pages/herramientas/PrestamoHerramientas.jsx
// Apartado "Préstamo de herramientas" (mecánico). Reemplaza la hoja de papel:
// se anota a qué mecánico se le prestó qué, y al regresar las herramientas
// se marcan como devueltas (el préstamo pasa al historial).
import { useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { menusForRole } from "../../config/menus";
import Catalogo from "./Catalogo";
import Prestamos from "./Prestamos";

const PESTANAS = [
  { key: "activos", label: "Prestadas" },
  { key: "devueltos", label: "Devueltas" },
  { key: "catalogo", label: "Catálogo" },
];

export default function PrestamoHerramientas() {
  const { role } = useAuth();
  const { menu, secondaryMenu } = menusForRole(role);
  const [pestana, setPestana] = useState("activos");

  return (
    <DashboardLayout
      menu={menu}
      secondaryMenu={secondaryMenu}
      title="Préstamo de herramientas"
      subtitle="Quién tiene qué herramienta del taller"
    >
      <div data-tour="pestanas" className="mb-5 inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
        {PESTANAS.map((p) => (
          <button
            key={p.key}
            onClick={() => setPestana(p.key)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
              pestana === p.key ? "bg-white text-institucional shadow-sm" : "text-slate-600 hover:text-slate-800"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {pestana === "catalogo" ? <Catalogo /> : <Prestamos key={pestana} estado={pestana} />}
    </DashboardLayout>
  );
}
