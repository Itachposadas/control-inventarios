// src/components/ui/BotonVer.jsx
// "Ver" un formato en PDF: lo abre en otra pestaña sin descargarlo.
// La pestaña se abre en el mismo clic (si se abriera después de generar el PDF,
// el navegador la bloquearía como ventana emergente); generar(ventana) dibuja
// el PDF ahí. Si algo falla, la pestaña se cierra para no dejarla en blanco.
//   <BotonVer generar={(v) => descargarEntregaPdf(s, v)} />
import { useState } from "react";
import { Eye, Loader2 } from "lucide-react";
import Boton from "./Boton";

export default function BotonVer({
  generar,
  texto = "Ver",
  variante = "contorno",
  tamano = "sm",
  title = "Abre el formato en otra pestaña, sin descargarlo",
  className = "",
  disabled = false,
}) {
  const [abriendo, setAbriendo] = useState(false);
  const ver = async () => {
    const ventana = window.open("", "_blank");
    setAbriendo(true);
    try {
      await generar(ventana);
    } catch {
      ventana?.close();
    } finally {
      setAbriendo(false);
    }
  };
  const tam = tamano === "sm" ? 14 : 16;
  return (
    <Boton
      variante={variante}
      tamano={tamano}
      icono={abriendo ? <Loader2 size={tam} className="animate-spin" /> : <Eye size={tam} />}
      onClick={ver}
      disabled={abriendo || disabled}
      title={title}
      className={`shrink-0 ${className}`}
    >
      {texto}
    </Boton>
  );
}
