// src/components/ui/Acciones.jsx
// Acciones de una fila de tabla. Desde tablet: ícono + nombre corto ("Entrada",
// "Ajustar", "Editar"), porque un ícono solo no siempre se entiende. En celular,
// donde no caben, se agrupan en un menú "⋯".
//   <Acciones de="Aceite 15W-40" acciones={[
//     { texto: "Entrada", icono: <ArrowDownToLine size={16} />, onClick: ... },
//     { texto: "Eliminar", icono: <Trash2 size={16} />, onClick: ..., peligro: true },
//   ]} />
// "de" completa el nombre para lectores de pantalla: "Entrada de Aceite 15W-40".
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";

const tono = (peligro) =>
  peligro ? "text-slate-600 hover:bg-red-50 hover:text-red-700" : "text-slate-600 hover:bg-slate-100 hover:text-institucional";

export default function Acciones({ de, acciones }) {
  return (
    <>
      <div className="hidden md:flex items-center justify-end gap-1">
        {acciones.map((a) => (
          <button
            key={a.texto}
            type="button"
            onClick={a.onClick}
            className={`tactil inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${tono(a.peligro)}`}
          >
            <span aria-hidden="true">{a.icono}</span>
            {a.texto}
            {de && <span className="sr-only"> {de}</span>}
          </button>
        ))}
      </div>
      <div className="md:hidden flex justify-end">
        <MenuAcciones de={de} acciones={acciones} />
      </div>
    </>
  );
}

function MenuAcciones({ de, acciones }) {
  const [abierto, setAbierto] = useState(false);
  const [pos, setPos] = useState(null);
  const boton = useRef(null);
  const lista = useRef(null);

  // La lista va en posición fija (las tablas recortan lo que sobresale) y se
  // abre hacia arriba si no cabe abajo.
  useLayoutEffect(() => {
    if (!abierto) return;
    const r = boton.current.getBoundingClientRect();
    const alto = lista.current?.offsetHeight || 0;
    const abajo = r.bottom + 4 + alto <= window.innerHeight;
    setPos({ top: abajo ? r.bottom + 4 : r.top - 4 - alto, right: window.innerWidth - r.right });
  }, [abierto]);

  // Ya colocada (antes está oculta y no acepta el foco): foco en la primera acción
  useEffect(() => {
    if (abierto && pos) lista.current?.querySelector("button")?.focus();
  }, [abierto, pos]);

  useEffect(() => {
    if (!abierto) return undefined;
    const cerrar = () => setAbierto(false);
    const fuera = (e) => {
      if (!lista.current?.contains(e.target) && !boton.current?.contains(e.target)) cerrar();
    };
    const tecla = (e) => {
      if (e.key === "Escape") {
        cerrar();
        boton.current?.focus();
      }
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    window.addEventListener("scroll", cerrar, true);
    window.addEventListener("resize", cerrar);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("scroll", cerrar, true);
      window.removeEventListener("resize", cerrar);
    };
  }, [abierto]);

  return (
    <>
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-expanded={abierto}
        aria-label={de ? `Acciones de ${de}` : "Acciones"}
        className="tactil p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-institucional transition"
      >
        <MoreHorizontal size={18} />
      </button>
      {abierto && (
        <ul
          ref={lista}
          style={pos ? { position: "fixed", top: pos.top, right: pos.right } : { position: "fixed", visibility: "hidden" }}
          className="z-40 min-w-[11rem] py-1 bg-white rounded-xl border border-slate-200 shadow-lg animate-fade-in"
        >
          {acciones.map((a) => (
            <li key={a.texto}>
              <button
                type="button"
                onClick={() => {
                  setAbierto(false);
                  a.onClick();
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left transition ${tono(a.peligro)}`}
              >
                <span aria-hidden="true">{a.icono}</span>
                {a.texto}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
