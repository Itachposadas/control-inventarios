// src/components/publico/PiePublico.jsx
// Pie de las páginas públicas (inicio y aviso de privacidad). Los textos los
// cambia el superusuario en Textos institucionales; "textos" permite mostrar
// una vista previa con valores que aún no se guardan.
import { Link } from "react-router-dom";
import Logo from "../ui/Logo";
import { useTextos } from "../../utils/textos";
import { useInicio } from "../../utils/inicio";

export default function PiePublico({ textos: previa = null }) {
  const vigentes = useTextos();
  const t = previa || vigentes;
  const { pie } = useInicio(); // qué se muestra (Página de inicio)
  return (
    <footer className="mt-auto bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col md:flex-row
                      items-center justify-between gap-6 sm:gap-8">
        {pie.logos && (
        <div className="flex items-center gap-5 sm:gap-6">
          <Logo clave="gobierno_estado" alt="Gobierno del Estado de México" className="h-11 w-auto object-contain" />
          <span aria-hidden className="h-10 w-px bg-slate-200" />
          <Logo clave="ayuntamiento" alt={t.ayuntamiento} className="h-11 w-auto object-contain" />
        </div>
        )}
        <div className={`text-center text-sm text-slate-500 ${pie.logos ? "md:text-right" : "md:mx-auto"}`}>
          <p className="font-semibold text-slate-800">{t.coordinacion}</p>
          <p className="mt-0.5 text-pretty">
            {[t.ayuntamiento, t.administracion].filter(Boolean).join(" · ")}
          </p>
          {t.pie_texto && <p className="mt-0.5 text-pretty">{t.pie_texto}</p>}
          {(pie.aviso || pie.derechos) && (
          <p className={`mt-3 text-xs flex flex-wrap items-center justify-center gap-x-2 gap-y-1 ${pie.logos ? "md:justify-end" : ""}`}>
            {pie.aviso && (
              <Link to="/aviso-privacidad" className="font-medium text-institucional hover:underline">
                Aviso de privacidad
              </Link>
            )}
            {pie.aviso && pie.derechos && <span aria-hidden className="hidden sm:inline text-slate-300">|</span>}
            {pie.derechos && <>© {new Date().getFullYear()} {t.ayuntamiento}</>}
          </p>
          )}
        </div>
      </div>
    </footer>
  );
}
