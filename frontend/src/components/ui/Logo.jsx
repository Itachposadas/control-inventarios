// src/components/ui/Logo.jsx
// Imagen de un logotipo institucional: la que subió el administrador en
// Logotipos o, si no hay, la original. Acepta los mismos atributos que <img>.
//   <Logo clave="ayuntamiento" alt="H. Ayuntamiento de Atlacomulco" className="h-11 w-auto" />
// En modo oscuro: si el logo original tiene versión oscura (letras claras), se
// usa esa; si no (o si el administrador subió otro), se muestra sobre una placa
// clara (data-logo, ver index.css) para que se lea.
import { esPersonalizado, useLogo } from "../../utils/logos";
import { ORIGINAL_OSCURO } from "../../config/logos";
import { useModoOscuro } from "../../config/tema";

export default function Logo({ clave, alt = "", ...props }) {
  const src = useLogo(clave);
  const oscuro = useModoOscuro();
  const versionOscura = oscuro && !esPersonalizado(clave) ? ORIGINAL_OSCURO[clave] : null;
  if (versionOscura) return <img src={versionOscura} alt={alt} {...props} />;
  return <img src={src} alt={alt} data-logo {...props} />;
}
