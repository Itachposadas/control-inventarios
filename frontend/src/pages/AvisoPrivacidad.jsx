// src/pages/AvisoPrivacidad.jsx
// AVISO DE PRIVACIDAD (público). El texto y su presentación los edita el
// superusuario (Configuración del sistema › Aviso de privacidad); el original está
// en backend/aviso.py. Se guarda en este navegador para mostrarlo al instante.
import { useEffect, useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import EncabezadoPublico from "../components/publico/EncabezadoPublico";
import PiePublico from "../components/publico/PiePublico";
import AvisoContenido from "../components/publico/AvisoContenido";
import { useTextos } from "../utils/textos";
import { avisoApi } from "../api/aviso";

const CACHE = "aviso_privacidad";

function leerCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE));
  } catch {
    return null;
  }
}

export default function AvisoPrivacidad() {
  const tx = useTextos();
  const [aviso, setAviso] = useState(leerCache);
  const [error, setError] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    avisoApi
      .obtener()
      .then((d) => {
        setAviso(d.aviso);
        try {
          localStorage.setItem(CACHE, JSON.stringify(d.aviso));
        } catch {
          // sin localStorage solo no se guarda
        }
      })
      .catch(() => setError(true));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-fondo font-sans text-slate-800">
      <EncabezadoPublico />

      <main className="flex-1 pt-28 pb-12 sm:pt-32 sm:pb-16">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          {aviso?.borrador && (
            <div className="mb-8 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <TriangleAlert size={18} className="shrink-0 mt-0.5" />
              <p>
                <b>Borrador.</b> Este aviso está pendiente de revisión y aprobación por la Unidad de
                Transparencia del {tx.ayuntamiento}. Los datos entre corchetes están por confirmar.
              </p>
            </div>
          )}

          <div className="bg-white rounded-lg border border-slate-200 p-6 sm:p-10">
            {aviso ? (
              <AvisoContenido aviso={aviso} tx={tx} />
            ) : error ? (
              <p className="text-sm text-slate-600">
                No se pudo cargar el aviso de privacidad. Revisa tu conexión e intenta de nuevo.
              </p>
            ) : (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 size={16} className="animate-spin" /> Cargando...
              </div>
            )}
          </div>
        </article>
      </main>

      <PiePublico />
    </div>
  );
}
