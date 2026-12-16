// src/components/ui/Logo.jsx
// Imagen de un logotipo institucional: la que subió el administrador en
// Logotipos o, si no hay, la original. Acepta los mismos atributos que <img>.
//   <Logo clave="ayuntamiento" alt="H. Ayuntamiento de Atlacomulco" className="h-11 w-auto" />
// En modo oscuro, si el logotipo tiene versión oscura (letras claras):
//  - si el administrador subió una versión oscura, se usa esa;
//  - si subió solo un logo normal nuevo, se muestra ese sobre una placa clara
//    (no se mezcla el logo nuevo con la versión oscura del anterior);
//  - si no ha cambiado nada, se usa la versión oscura original.
// Sin versión oscura, va sobre la placa clara (data-logo, ver index.css).
import { esPersonalizado, useLogo } from "../../utils/logos";
import { VERSION_OSCURA } from "../../config/logos";
import { useModoOscuro } from "../../config/tema";

export default function Logo({ clave, alt = "", ...props }) {
  const claveOscura = VERSION_OSCURA[clave];
  const src = useLogo(clave);
  const srcOscuro = useLogo(claveOscura || clave);
  const oscuro = useModoOscuro();
  const usarOscura = oscuro && claveOscura && (esPersonalizado(claveOscura) || !esPersonalizado(clave));
  if (usarOscura) return <img src={srcOscuro} alt={alt} {...props} />;
  return <img src={src} alt={alt} data-logo {...props} />;
}
