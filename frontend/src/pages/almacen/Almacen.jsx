// src/pages/almacen/Almacen.jsx
// Almacén (control de refacciones): el cuarto donde Coordinación de Parque
// Vehicular guarda lo que llega en cantidad (aceites, barriles, etc.).
// Parque vehicular captura entradas y ajustes; las salidas se registran desde
// cada servicio ("Material del almacén"). Administración no tiene este apartado.
// Las piezas que se compran para un servicio siguen por la orden de compra.
import { useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { menusForRole } from "../../config/menus";
import { ROLES } from "../../config/roles";
import { SOLICITUDES_BASE } from "../../config/solicitudes";
import Movimientos from "./Movimientos";
import Existencias from "./Existencias";

const PESTANAS = [
  { key: "existencias", label: "Existencias" },
  { key: "movimientos", label: "Movimientos" },
];

export default function Almacen() {
  const { role } = useAuth();
  const { menu, secondaryMenu } = menusForRole(role);
  const puedeCapturar = role === ROLES.MECANICO;
  const [pestana, setPestana] = useState("existencias");

  return (
    <DashboardLayout
      menu={menu}
      secondaryMenu={secondaryMenu}
      title="Almacén"
      subtitle={puedeCapturar ? "Existencias y movimientos del almacén del taller" : "Consulta de existencias y movimientos"}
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

      {pestana === "existencias"
        ? <Existencias puedeCapturar={puedeCapturar} />
        : <Movimientos base={SOLICITUDES_BASE[role]} />}
    </DashboardLayout>
  );
}
