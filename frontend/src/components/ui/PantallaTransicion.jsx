// src/components/ui/PantallaTransicion.jsx
// Pantalla completa que se muestra al entrar al sistema y al cerrar sesión:
// el logotipo municipal dentro de un círculo blanco, con dos anillos que giran
// alrededor y el texto de lo que está pasando ("Ingresando", "Cerrando sesión").
//   <PantallaTransicion texto="Ingresando" detalle="Preparando tu espacio de trabajo" />
// Los colores van fijos (no con las clases del tema) para que se vea igual en
// modo claro y oscuro. Se monta en <body> para quedar encima de todo.
import { createPortal } from "react-dom";
import { INSTITUCIONAL } from "../../config/colors";
import { useLogo } from "../../utils/logos";
import { useTextos } from "../../utils/textos";

export default function PantallaTransicion({ texto, detalle }) {
  const tx = useTextos();
  const trazo = useLogo("marca_agua");
  const mascara = {
    maskImage: `url("${trazo}")`,
    WebkitMaskImage: `url("${trazo}")`,
    maskSize: "contain",
    WebkitMaskSize: "contain",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskPosition: "center",
  };

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="transicion fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 text-center"
      style={{
        backgroundColor: INSTITUCIONAL.DEFAULT,
        backgroundImage:
          "radial-gradient(120% 120% at 50% 40%, rgba(255,255,255,0.10) 0%, rgba(0,0,0,0.45) 100%)",
        color: "#fff",
      }}
    >
      <div className="transicion-centro relative h-44 w-44 sm:h-52 sm:w-52">
        {/* Halo que respira detrás del círculo */}
        <span aria-hidden className="transicion-halo absolute inset-6 rounded-full" />

        {/* Anillo exterior: pista tenue + arco que gira */}
        <svg aria-hidden viewBox="0 0 100 100" className="transicion-giro absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="transicion-arco" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity="0" />
              <stop offset="100%" stopColor="#fff" stopOpacity="1" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="2.5" />
          <circle
            cx="50" cy="50" r="46" fill="none"
            stroke="url(#transicion-arco)" strokeWidth="3" strokeLinecap="round"
            strokeDasharray="110 179"
          />
        </svg>

        {/* Anillo interior: arco corto que gira al revés */}
        <svg aria-hidden viewBox="0 0 100 100" className="transicion-giro-inverso absolute inset-[9%] h-[82%] w-[82%]">
          <circle
            cx="50" cy="50" r="47" fill="none"
            stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" strokeLinecap="round"
            strokeDasharray="40 255"
          />
        </svg>

        {/* Círculo blanco con el logotipo municipal */}
        <div
          className="transicion-logo absolute inset-[19%] rounded-full bg-[#fff] flex items-center justify-center
                     shadow-[0_12px_40px_-8px_rgba(0,0,0,0.45)]"
        >
          <div
            aria-hidden
            className="h-[68%] aspect-[416/650]"
            style={{ ...mascara, backgroundColor: INSTITUCIONAL.DEFAULT }}
          />
        </div>
      </div>

      <p className="transicion-texto mt-8 text-xl sm:text-2xl font-semibold tracking-wide">
        {texto}
        <span aria-hidden className="transicion-puntos inline-flex w-6 justify-start">
          <span>.</span><span>.</span><span>.</span>
        </span>
      </p>
      {detalle && (
        <p className="transicion-texto mt-1.5 text-sm" style={{ color: "rgba(255,255,255,0.8)" }}>
          {detalle}
        </p>
      )}
      <p className="absolute bottom-6 text-xs" style={{ color: "rgba(255,255,255,0.6)" }}>
        {tx.coordinacion} · {tx.municipio_corto}
      </p>
    </div>,
    document.body
  );
}
